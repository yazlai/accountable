import io
import traceback

import psycopg
import pytest
from app import db as db_module
from app import sample_data, schema, seed
from app.db import Database, DatabaseUnavailable
from app.main import create_app
from conftest import NOW, TODAY, browser
from sqlalchemy import func, make_url, select
from sqlalchemy.exc import IntegrityError


@pytest.fixture
def start(settings, token):
    """Démarre l'application sur la même base, comme `npm run dev`."""
    return lambda: browser(create_app(settings), token())


def names(client):
    return [organization["name"] for organization in client.get("/api/organizations").json()]


@pytest.mark.parametrize(
    "values",
    [
        {"name": "  "},
        {"name": "x" * 201},
        {"stage": "vip"},
        {"value_cents": -1},
        {"value_cents": 100_000_000_000},
        {"probability": 101},
        {"position": -1},
        {"stage": "won", "probability": 50},
        {"stage": "won", "close_date": None},
        {"stage": "lost", "lost_from_stage": None},
        {"lost_from_stage": "new"},
        {"organization_id": 99},
        {"contact_id": 99},
    ],
)
def test_deal_constraints(insert, values):
    with pytest.raises(IntegrityError):
        insert.deal(**values)


def test_largest_value(insert):
    insert.deal(value_cents=99_999_999_999)


@pytest.mark.parametrize(
    "values",
    [
        {},
        {"contact_id": 1, "deal_id": 1},
        {"contact_id": 99},
        {"contact_id": 1, "type": "sms"},
        {"contact_id": 1, "description": " "},
        {"contact_id": 1, "done": True},
        {"contact_id": 1, "type": "stage_change"},
        {"deal_id": 1, "type": "stage_change", "follow_up_date": TODAY},
    ],
)
def test_activity_constraints(insert, values):
    assert (insert.contact(), insert.deal()) == (1, 1)
    with pytest.raises(IntegrityError):
        insert.activity(**values)


def test_contact_status_constraint(insert):
    with pytest.raises(IntegrityError):
        insert.contact(status="vip")


def test_ids_are_never_reused(insert, client):
    first = insert.organization()
    client.delete(f"/api/organizations/{first}")
    assert insert.organization() != first


def test_first_start_adds_the_sample_data(start, database_file):
    assert not database_file.exists()
    with start() as client:
        assert len(names(client)) == 6
        assert len(client.get("/api/contacts").json()) == 15
        assert len(client.get("/api/deals").json()) == 14
    assert [file.name for file in database_file.parent.iterdir()] == ["test.db"]


def test_changes_survive_a_restart(start):
    with start() as client:
        client.post("/api/organizations", json={"name": "Ajoutée"})
        client.delete("/api/organizations/1")
    with start() as client:
        after = names(client)
    assert "Ajoutée" in after
    assert "Maison Solène" not in after


@pytest.fixture
def command(settings, monkeypatch):
    """`npm run seed`, avec une réponse tapée au clavier."""
    monkeypatch.setenv("DATABASE_URL", str(settings.database_url))

    def run(*arguments, typed=""):
        monkeypatch.setattr("sys.stdin", io.StringIO(typed))
        return seed.main(list(arguments))

    return run


@pytest.mark.parametrize("typed", ["", "\n", "non\n", "o\n"])
def test_reset_needs_confirmation(command, start, typed):
    with start() as client:
        client.post("/api/organizations", json={"name": "Ajoutée"})
        assert command(typed=typed) == 1
        assert "Ajoutée" in names(client)


@pytest.mark.parametrize("arguments", [{"typed": "oui\n"}, {"typed": " OUI \n"}, {"yes": True}])
def test_reset_while_the_application_runs(command, start, arguments):
    with start() as client:
        initial = [client.get(f"/api/{kind}").json() for kind in ("organizations", "contacts", "deals")]
        client.post("/api/organizations", json={"name": "Ajoutée"})
        client.delete("/api/deals/1")
        client.patch("/api/contacts/1", json={"name": "Autre"})
        flags = ["--yes"] if arguments.pop("yes", False) else []
        assert command(*flags, **arguments) == 0
        assert [client.get(f"/api/{kind}").json() for kind in ("organizations", "contacts", "deals")] == initial


def test_reset_creates_a_missing_database(command, settings):
    assert command("--yes") == 0
    database = Database(settings.database_url)
    with database.read() as conn:
        assert conn.scalar(select(func.count()).select_from(schema.activities)) == 30
        latest = conn.scalar(select(func.max(schema.activities.c.occurred_at)))
        assert latest is not None and latest <= NOW
    database.close()


def test_a_failed_reset_changes_nothing(command, start, monkeypatch):
    with start() as client:
        client.post("/api/organizations", json={"name": "Ajoutée"})
        monkeypatch.setattr(sample_data, "build", lambda _now: 1 / 0)
        with pytest.raises(ZeroDivisionError):
            command("--yes")
        assert "Ajoutée" in names(client)


POSTGRES_URL = "postgresql://equipe:tres-secret@base.example:5432/postgres"


@pytest.fixture
def no_connection(monkeypatch):
    """Échoue si le code essaie de se connecter à Postgres."""

    def refuse(*_arguments, **_options):
        pytest.fail("Tentative de connexion à Postgres.")

    monkeypatch.setattr("psycopg.connect", refuse)
    monkeypatch.setattr("psycopg.Connection.connect", refuse)


@pytest.mark.parametrize("scheme", ["postgresql", "postgres", "postgresql+psycopg"])
@pytest.mark.parametrize("arguments", [[], ["--yes"]])
def test_reset_refuses_postgres(monkeypatch, capsys, no_connection, scheme, arguments):
    monkeypatch.setenv("DATABASE_URL", POSTGRES_URL.replace("postgresql", scheme))
    monkeypatch.setattr("sys.stdin", io.StringIO("oui\n"))
    assert seed.main(arguments) == 1
    printed = capsys.readouterr()
    assert "Refusé" in printed.out
    assert "tres-secret" not in printed.out + printed.err


def test_postgres_connection_is_encrypted_and_limited(monkeypatch):
    options = {}
    monkeypatch.setattr(db_module, "create_engine", lambda _url, **given: options.update(given))
    Database(make_url(POSTGRES_URL))
    assert options["connect_args"]["sslmode"] == "require"
    assert options["pool_pre_ping"] is True
    assert (options["pool_size"], options["max_overflow"]) == (5, 0)


def test_an_unreachable_database_shows_no_setting(monkeypatch):
    def fail(*_arguments, **_options):
        raise psycopg.OperationalError("connection to base.example failed for user equipe")

    monkeypatch.setattr("psycopg.connect", fail)
    monkeypatch.setattr("psycopg.Connection.connect", fail)
    database = Database(make_url(POSTGRES_URL).set(drivername="postgresql+psycopg"))
    with pytest.raises(DatabaseUnavailable) as raised, database.read():
        pass
    shown = "".join(traceback.format_exception(raised.value))
    assert not any(secret in shown for secret in ("base.example", "equipe", "tres-secret"))
