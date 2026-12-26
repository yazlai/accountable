"""Réglages, lus dans les variables d'environnement. Aucune erreur n'affiche leur valeur."""

import os
from dataclasses import dataclass
from pathlib import Path

from sqlalchemy import URL, make_url
from sqlalchemy.exc import ArgumentError

ROOT = Path(__file__).resolve().parents[2]
LOCAL_HOSTS = ("127.0.0.1", "localhost")
DRIVERS = {"postgres": "postgresql+psycopg", "postgresql": "postgresql+psycopg", "sqlite": "sqlite"}


class SettingsError(SystemExit):
    """Un réglage absent ou invalide : arrête le programme en affichant le message."""


@dataclass(frozen=True)
class Settings:
    database_url: URL
    supabase_url: str
    supabase_publishable_key: str
    host: str
    port: int
    allowed_hosts: tuple[str, ...]
    allowed_origins: frozenset[str]  # les seules pages autorisées à écrire
    interface: Path | None  # l'interface compilée, sauf si Vite la sert


def _read(*names: str) -> list[str]:
    values = [os.environ.get(name, "").strip() for name in names]
    missing = [name for name, value in zip(names, values, strict=True) if not value]
    if missing:
        raise SettingsError(
            f"Réglage manquant : {', '.join(missing)}.\n"
            "Sur cet ordinateur, écrivez-le dans le fichier .env, sur le modèle de .env.example. "
            "Sur Render, saisissez-le dans les réglages du service."
        )
    return values


def _parse_database_url(value: str) -> URL:
    try:
        url = make_url(value)
        return url.set(drivername=DRIVERS[url.drivername.partition("+")[0]])
    except (ArgumentError, ValueError, KeyError):
        raise SettingsError(
            "Réglage invalide : DATABASE_URL doit être l'adresse d'une base Postgres ou SQLite."
        ) from None


def _port(name: str, default: int) -> int:
    try:
        return int(os.environ.get(name) or default)
    except ValueError:
        raise SettingsError(f"Réglage invalide : {name} doit être un nombre.") from None


def _interface() -> Path | None:
    """`npm run dev:live` donne une valeur vide : Vite sert alors l'interface."""
    folder = os.environ.get("ACCOUNTABLE_DIST", str(ROOT / "frontend" / "dist"))
    return Path(folder).resolve() if folder else None


def load_database_url() -> URL:
    [value] = _read("DATABASE_URL")
    return _parse_database_url(value)


def load_settings() -> Settings:
    database_url, supabase_url, publishable_key = _read("DATABASE_URL", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY")
    render_host = os.environ.get("RENDER_EXTERNAL_HOSTNAME")
    port = _port("PORT", 10000) if render_host else _port("ACCOUNTABLE_API_PORT", 8000)
    local_ports = (port, _port("ACCOUNTABLE_WEB_PORT", 5173))
    origins = {f"http://{host}:{local_port}" for host in LOCAL_HOSTS for local_port in local_ports}
    return Settings(
        database_url=_parse_database_url(database_url),
        supabase_url=supabase_url.rstrip("/"),
        supabase_publishable_key=publishable_key,
        host="0.0.0.0" if render_host else "127.0.0.1",
        port=port,
        allowed_hosts=(*LOCAL_HOSTS, render_host) if render_host else LOCAL_HOSTS,
        allowed_origins=frozenset(origins | {f"https://{render_host}"} if render_host else origins),
        interface=_interface(),
    )
