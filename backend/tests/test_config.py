"""Réglages lus dans l'environnement, et erreurs qui n'en montrent jamais la valeur."""

from pathlib import Path

import pytest
from app.config import SettingsError, load_database_url, load_settings

SUPABASE = {
    "DATABASE_URL": "postgresql://equipe:tres-secret@base.example:5432/postgres",
    "SUPABASE_URL": "https://projet.supabase.example/",
    "SUPABASE_PUBLISHABLE_KEY": "sb_publishable_tres-secret",
}
OPTIONAL = ("ACCOUNTABLE_API_PORT", "ACCOUNTABLE_WEB_PORT", "ACCOUNTABLE_DIST", "PORT", "RENDER_EXTERNAL_HOSTNAME")


@pytest.fixture(autouse=True)
def environment(monkeypatch):
    for name in OPTIONAL:
        monkeypatch.delenv(name, raising=False)
    for name, value in SUPABASE.items():
        monkeypatch.setenv(name, value)
    return monkeypatch


def assert_no_value(message: str) -> None:
    assert not any(part in message for part in ("tres-secret", "equipe", "base.example", "projet.supabase"))


@pytest.mark.parametrize("name", SUPABASE)
@pytest.mark.parametrize("value", [None, "", "  "])
def test_a_missing_setting_is_named(environment, name, value):
    if value is None:
        environment.delenv(name)
    else:
        environment.setenv(name, value)
    with pytest.raises(SettingsError) as raised:
        load_settings()
    first_line = str(raised.value).splitlines()[0]
    assert first_line == f"Réglage manquant : {name}."
    assert_no_value(str(raised.value))


def test_all_missing_settings_come_together(environment):
    for name in SUPABASE:
        environment.delenv(name)
    with pytest.raises(SettingsError, match="DATABASE_URL, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY"):
        load_settings()


def test_the_database_address_is_enough_for_a_reset(environment):
    environment.delenv("SUPABASE_URL")
    environment.delenv("SUPABASE_PUBLISHABLE_KEY")
    environment.setenv("DATABASE_URL", "sqlite:////tmp/essai.db")
    assert load_database_url().database == "/tmp/essai.db"


@pytest.mark.parametrize(
    "value", ["tres-secret", "mysql://equipe:tres-secret@base.example/x", "postgresql://equipe:tres-secret@x:port/y"]
)
def test_an_invalid_database_address_is_not_shown(environment, value):
    environment.setenv("DATABASE_URL", value)
    with pytest.raises(SettingsError) as raised:
        load_settings()
    assert "DATABASE_URL" in str(raised.value)
    assert_no_value(str(raised.value))


def test_an_invalid_port_is_named(environment):
    environment.setenv("ACCOUNTABLE_API_PORT", "huit")
    with pytest.raises(SettingsError, match="ACCOUNTABLE_API_PORT"):
        load_settings()


@pytest.mark.parametrize("scheme", ["postgres", "postgresql", "postgresql+psycopg"])
def test_postgres_uses_psycopg(environment, scheme):
    environment.setenv("DATABASE_URL", SUPABASE["DATABASE_URL"].replace("postgresql", scheme))
    assert load_database_url().drivername == "postgresql+psycopg"


def test_settings_do_not_print_the_password():
    assert "tres-secret@" not in repr(load_settings())


def test_on_this_computer(environment):
    environment.setenv("PORT", "9999")  # n'a de sens que sur Render
    settings = load_settings()
    assert (settings.host, settings.port) == ("127.0.0.1", 8000)
    assert settings.supabase_url == "https://projet.supabase.example"
    assert settings.allowed_hosts == ("127.0.0.1", "localhost")
    assert settings.allowed_origins == {
        "http://127.0.0.1:8000",
        "http://localhost:8000",
        "http://127.0.0.1:5173",
        "http://localhost:5173",
    }


def test_on_render(environment):
    environment.setenv("RENDER_EXTERNAL_HOSTNAME", "accountable.onrender.example")
    environment.setenv("PORT", "10123")
    settings = load_settings()
    assert (settings.host, settings.port) == ("0.0.0.0", 10123)
    assert "accountable.onrender.example" in settings.allowed_hosts
    assert "https://accountable.onrender.example" in settings.allowed_origins
    assert "*" not in settings.allowed_hosts


def test_interface_folder(environment, tmp_path):
    folder = load_settings().interface
    assert folder is not None and folder.parts[-2:] == ("frontend", "dist")
    environment.setenv("ACCOUNTABLE_DIST", str(tmp_path))
    assert load_settings().interface == Path(tmp_path).resolve()
    environment.setenv("ACCOUNTABLE_DIST", "")
    assert load_settings().interface is None
