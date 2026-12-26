"""Connexion à la base : Postgres pour l'équipe, SQLite pour les tests et la démonstration."""

import threading
from collections.abc import Generator
from contextlib import contextmanager
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import URL, Connection, Engine, create_engine, event, func, select
from sqlalchemy.exc import DBAPIError

# Numéro choisi au hasard, commun à tous les serveurs qui utilisent la même base.
WRITE_LOCK = 7_203_418_655


class DatabaseUnavailable(Exception):
    def __init__(self):
        super().__init__("La base de données est injoignable. Vérifiez DATABASE_URL et votre accès à internet.")


def _postgres_engine(url: URL) -> Engine:
    return create_engine(
        url,
        connect_args={"sslmode": "require", "connect_timeout": 10},
        pool_size=5,
        max_overflow=0,
        pool_pre_ping=True,
    )


def _sqlite_engine(url: URL) -> Engine:
    # Sans `autocommit=False`, SQLite enregistrerait chaque table dès sa création, et non toute la migration.
    engine = create_engine(url, connect_args={"autocommit": False})

    @event.listens_for(engine, "connect")
    def enforce_links(connection, _record):
        # Une des deux exceptions à « pas de SQL brut » (spec 2.4). Sans effet dans une transaction.
        connection.autocommit = True
        connection.execute("PRAGMA foreign_keys=ON")
        connection.autocommit = False

    return engine


class Database:
    def __init__(self, url: URL):
        self._is_postgres = url.get_backend_name() == "postgresql"
        self.engine = _postgres_engine(url) if self._is_postgres else _sqlite_engine(url)
        self._write_lock = threading.Lock()

    @contextmanager
    def read(self) -> Generator[Connection]:
        with self._connect() as connection:
            yield connection

    @contextmanager
    def write(self) -> Generator[Connection]:
        """Tout ce qui est écrit dans ce bloc est enregistré ensemble, ou pas du tout.

        Une seule écriture à la fois : chacune lit des places de cartes avant de les renuméroter.
        """
        with self._write_lock, self._connect() as connection, connection.begin():
            if self._is_postgres:  # d'autres serveurs peuvent écrire dans la même base
                connection.execute(select(func.pg_advisory_xact_lock(WRITE_LOCK)))
            yield connection

    def _connect(self) -> Connection:
        try:
            return self.engine.connect()
        except DBAPIError:
            # L'erreur d'origine contient l'adresse et l'utilisateur de la base.
            raise DatabaseUnavailable() from None

    def close(self) -> None:
        self.engine.dispose()


def _get_database(request: Request) -> Database:
    return request.app.state.database


Db = Annotated[Database, Depends(_get_database)]
