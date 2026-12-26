import json
import shutil
import time
from collections.abc import Callable
from datetime import date, datetime
from pathlib import Path

import jwt
import pytest
from app import clock, schema
from app.config import Settings
from app.db import Database
from app.main import create_app
from app.migrate import upgrade
from app.queries import insert_record
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient
from jwt.algorithms import ECAlgorithm
from sqlalchemy import URL

NOW = datetime(2026, 12, 23, 10, 30)
TODAY = NOW.date()
AUTHOR = "marie.dupont@entreprise.example"
SUPABASE_URL = "http://supabase.example"


@pytest.fixture(autouse=True)
def set_now(monkeypatch):
    """Fige l'horloge. Un test peut la changer : set_now(datetime(...))."""

    def set_to(moment: datetime) -> None:
        monkeypatch.setattr(clock, "now", lambda: moment)

    set_to(NOW)
    return set_to


def sqlite_url(path: Path) -> URL:
    return URL.create("sqlite", database=str(path))


@pytest.fixture
def database_file(tmp_path: Path) -> Path:
    return tmp_path / "test.db"


@pytest.fixture
def settings(database_file: Path) -> Settings:
    return Settings(
        database_url=sqlite_url(database_file),
        supabase_url=SUPABASE_URL,
        supabase_publishable_key="sb_publishable_test",
        host="127.0.0.1",
        port=8000,
        allowed_hosts=("127.0.0.1", "localhost"),
        allowed_origins=frozenset({"http://127.0.0.1:5173", "http://localhost:5173", "http://127.0.0.1:8000"}),
        interface=None,
    )


@pytest.fixture(scope="session")
def migrated_file(tmp_path_factory) -> Path:
    """Une base vide avec ses tables, créée une fois puis copiée pour chaque test."""
    path = tmp_path_factory.mktemp("migrated") / "empty.db"
    database = Database(sqlite_url(path))
    with database.write() as conn:
        upgrade(conn)
    database.close()
    return path


@pytest.fixture
def db(settings: Settings, database_file: Path, migrated_file: Path):
    shutil.copy(migrated_file, database_file)
    database = Database(settings.database_url)
    yield database
    database.close()


@pytest.fixture(scope="session")
def signing_key() -> ec.EllipticCurvePrivateKey:
    return ec.generate_private_key(ec.SECP256R1())


@pytest.fixture(autouse=True)
def public_keys(monkeypatch, signing_key) -> None:
    """Remplace la seule requête du backend vers Supabase : la lecture des clés publiques."""
    key = {**json.loads(ECAlgorithm.to_jwk(signing_key.public_key())), "kid": "test", "alg": "ES256", "use": "sig"}
    monkeypatch.setattr(jwt.PyJWKClient, "fetch_data", lambda _client: {"keys": [key]})


@pytest.fixture
def token(signing_key) -> Callable[..., str]:
    """Un jeton comme ceux de Supabase. token(email=None) retire l'e-mail, token(exp=0) change l'expiration."""

    def create(**claims) -> str:
        valid = {
            "iss": f"{SUPABASE_URL}/auth/v1",
            "aud": "authenticated",
            "sub": "5b1f0c1e-0000-4000-8000-000000000001",
            "email": AUTHOR,
            "exp": int(time.time()) + 3600,
        }
        kept = {name: value for name, value in {**valid, **claims}.items() if value is not None}
        return jwt.encode(kept, signing_key, algorithm="ES256", headers={"kid": "test"})

    return create


def browser(app, token: str | None = None) -> TestClient:
    headers = {"authorization": f"Bearer {token}"} if token else {}
    return TestClient(app, base_url="http://127.0.0.1:8000", headers=headers, raise_server_exceptions=False)


@pytest.fixture
def anonymous(settings: Settings, db: Database):
    """Un client sans jeton, sur l'application démarrée."""
    with browser(create_app(settings)) as client:
        yield client


@pytest.fixture
def client_as(anonymous: TestClient, token) -> Callable[[str], TestClient]:
    """client_as("jean@entreprise.example") : un client connecté avec cet e-mail, sur la même application."""

    def connect(email: str) -> TestClient:
        client = browser(anonymous.app, token(email=email))
        client.portal = anonymous.portal  # sinon chaque requête lancerait sa propre boucle, bien plus lente
        return client

    return connect


@pytest.fixture
def client(client_as) -> TestClient:
    return client_as(AUTHOR)


class Insert:
    """Insère directement dans la base, sans passer par l'API."""

    def __init__(self, db: Database):
        self.db = db

    def _insert(self, table, values: dict) -> int:
        with self.db.write() as conn:
            return insert_record(conn, table, values, AUTHOR)

    def organization(self, name="Novalys", **values) -> int:
        return self._insert(schema.organizations, {"name": name, **values})

    def contact(self, name="Camille Roy", **values) -> int:
        return self._insert(schema.contacts, {"name": name, "status": "lead", **values})

    def deal(self, name="Entrepôt", stage="new", position=0, **values) -> int:
        closed = {"won": 100, "lost": 0}
        defaults = {"value_cents": 0, "probability": closed.get(stage, 10)}
        if stage in closed:
            defaults["close_date"] = TODAY
        if stage == "lost":
            defaults["lost_from_stage"] = "new"
        return self._insert(schema.deals, {"name": name, "stage": stage, "position": position, **defaults, **values})

    def activity(self, description="Appel", type="call", occurred_at=NOW, **values) -> int:
        return self._insert(
            schema.activities,
            {"description": description, "type": type, "occurred_at": occurred_at, **values},
        )


@pytest.fixture
def insert(db: Database) -> Insert:
    return Insert(db)


@pytest.fixture
def d():
    """Raccourci : d(20) est le 20 décembre 2026."""
    return lambda day, month=12, year=2026: date(year, month, day)
