"""Création de la base au démarrage, et SQL produit pour Postgres."""

import io
import re
from unittest.mock import MagicMock

import pytest
from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from app import migrate, sample_data, schema
from app.db import Database
from app.migrate import MIGRATIONS, prepare_database
from sqlalchemy import func, inspect, make_url, select
from sqlalchemy.dialects import postgresql
from sqlalchemy.schema import CreateTable

TABLES = set(schema.metadata.tables)


@pytest.fixture
def new_database(settings):
    """Une base qui n'existe pas encore."""
    database = Database(settings.database_url)
    yield database
    database.close()


def count(database, table) -> int:
    with database.read() as conn:
        return conn.scalar(select(func.count()).select_from(table))


def tables(database) -> set[str]:
    with database.read() as conn:
        return set(inspect(conn).get_table_names())


def test_a_new_database_gets_the_sample_data(new_database):
    prepare_database(new_database)
    assert tables(new_database) == TABLES | {"alembic_version"}
    assert [count(new_database, table) for table in schema.metadata.sorted_tables] == [6, 15, 14, 30]


@pytest.mark.parametrize("step", ["build", "insert"])
def test_an_interrupted_creation_saves_nothing(new_database, monkeypatch, step):
    original = getattr(sample_data, step)

    def interrupted(*arguments):
        if step == "insert":
            original(*arguments)  # les lignes sont écrites, puis l'ordinateur s'arrête
        raise KeyboardInterrupt

    with monkeypatch.context() as patch:
        patch.setattr(sample_data, step, interrupted)
        with pytest.raises(KeyboardInterrupt):
            prepare_database(new_database)
    assert tables(new_database) == set()

    prepare_database(new_database)
    assert count(new_database, schema.activities) == 30


def test_a_second_start_changes_nothing(new_database):
    prepare_database(new_database)
    with new_database.write() as conn:
        conn.execute(schema.organizations.delete().where(schema.organizations.c.id == 1))
    prepare_database(new_database)
    assert count(new_database, schema.organizations) == 5


def test_an_emptied_database_stays_empty(new_database):
    prepare_database(new_database)
    with new_database.write() as conn:
        for table in reversed(schema.metadata.sorted_tables):
            conn.execute(table.delete())
    prepare_database(new_database)
    assert [count(new_database, table) for table in schema.metadata.sorted_tables] == [0, 0, 0, 0]


def test_the_migrations_give_the_declared_schema(db):
    with db.read() as conn:
        context = MigrationContext.configure(conn, opts={"compare_type": True})
        assert compare_metadata(context, schema.metadata) == []


def postgres(statement):
    return statement.compile(dialect=postgresql.dialect())


def normalized(sql: str) -> list[str]:
    """Les colonnes et contraintes d'une table, sans tenir compte de leur ordre ni des espaces."""
    lines = (" ".join(line.split()).removesuffix(",") for line in sql.replace('"', "").splitlines())
    return sorted(line.replace(" (", "(") for line in lines if line)


@pytest.fixture(scope="module")
def postgres_sql() -> str:
    """Le SQL que la migration envoie à Postgres, sans base."""
    output = io.StringIO()
    config = Config(output_buffer=output)
    config.set_main_option("script_location", str(MIGRATIONS))
    command.upgrade(config, "head", sql=True)
    return output.getvalue()


@pytest.mark.parametrize("name", sorted(TABLES))
def test_postgres_tables_match_the_declared_schema(postgres_sql, name):
    """Compare aussi les contraintes CHECK, que `compare_metadata` ne regarde pas."""
    created = re.search(rf"CREATE TABLE {name} \(.*?\n\);", postgres_sql, re.DOTALL)
    assert created is not None
    declared = str(postgres(CreateTable(schema.metadata.tables[name])))
    assert normalized(created[0].removesuffix(";")) == normalized(declared)


def test_postgres_stores_the_largest_value(postgres_sql):
    assert "value_cents BIGINT NOT NULL" in postgres_sql


def test_every_table_is_closed_to_the_supabase_api(postgres_sql):
    created = set(re.findall(r"CREATE TABLE (\w+)", postgres_sql))
    closed = set(re.findall(r"ALTER TABLE (\w+) ENABLE ROW LEVEL SECURITY", postgres_sql))
    assert created == closed == TABLES | {"alembic_version"}
    assert "CREATE POLICY" not in postgres_sql


def test_postgres_ids_continue_after_the_sample_data(monkeypatch):
    """Sans cela, le premier ajout prendrait le numéro 1, déjà utilisé."""
    connection = MagicMock()
    connection.dialect.name = "postgresql"
    database = MagicMock()
    database.write.return_value.__enter__.return_value = connection
    revision = MagicMock(return_value=None)
    monkeypatch.setattr(MigrationContext, "configure", lambda _conn: MagicMock(get_current_revision=revision))
    monkeypatch.setattr(migrate, "upgrade", lambda _conn: None)
    prepare_database(database)
    sent = [postgres(call.args[0]) for call in connection.execute.call_args_list][-4:]
    assert [set(statement.params.values()) for statement in sent] == [
        {table, "id"} for table in ("organizations", "contacts", "deals", "activities")
    ]
    for statement in sent:
        assert re.match(r"SELECT setval\(pg_get_serial_sequence\(.*\), \(SELECT max\(\w+\.id\)", str(statement))


def test_postgres_writes_take_the_common_lock_first(monkeypatch):
    database = Database(make_url("postgresql+psycopg://base.example/x"))
    connection = MagicMock()
    connection.__enter__.return_value = connection
    monkeypatch.setattr(database.engine, "connect", lambda: connection)
    with database.write() as conn:
        [lock] = connection.execute.call_args_list
        conn.execute(select(1))
    assert str(postgres(lock.args[0])).startswith("SELECT pg_advisory_xact_lock(")
    connection.begin.assert_called_once()
