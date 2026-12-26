"""Préparation de la base au démarrage : migrations, puis données d'exemple si elle vient d'être créée."""

from pathlib import Path

from alembic import command
from alembic.config import Config
from alembic.migration import MigrationContext
from sqlalchemy import Connection, func, select

from . import clock, sample_data
from .db import Database
from .schema import metadata

MIGRATIONS = Path(__file__).with_name("migrations")


def prepare_database(database: Database) -> None:
    """Tout est enregistré ensemble, ou rien. Une base vidée par ses utilisateurs reste vide."""
    with database.write() as conn:
        is_new = MigrationContext.configure(conn).get_current_revision() is None
        upgrade(conn)
        if is_new:
            sample_data.insert(conn, clock.now())
            if conn.dialect.name == "postgresql":
                _advance_ids(conn)


def upgrade(conn: Connection) -> None:
    """Exécute les migrations manquantes dans la transaction de `conn`."""
    config = Config()
    config.set_main_option("script_location", str(MIGRATIONS).replace("%", "%%"))
    config.attributes["connection"] = conn
    command.upgrade(config, "head")


def _advance_ids(conn: Connection) -> None:
    """Les données d'exemple ont des numéros fixes, que Postgres redonnerait aux premiers ajouts."""
    for table in metadata.sorted_tables:
        last_id = select(func.max(table.c.id)).scalar_subquery()
        conn.execute(select(func.setval(func.pg_get_serial_sequence(table.name, "id"), last_id)))
