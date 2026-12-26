"""Remise en place des données d'exemple par `npm run seed`, sur une base SQLite seulement."""

import sys

from . import clock, sample_data
from .config import load_database_url
from .db import Database
from .migrate import upgrade
from .schema import metadata


def _reset(database: Database) -> None:
    """La base reste en place, car l'application peut être ouverte."""
    with database.write() as conn:
        upgrade(conn)
        for table in reversed(metadata.sorted_tables):
            conn.execute(table.delete())
        sample_data.insert(conn, clock.now())


def main(arguments: list[str]) -> int:
    url = load_database_url()
    if url.get_backend_name() != "sqlite":
        print("Refusé : DATABASE_URL désigne une base partagée. Cette commande n'agit que sur une base SQLite.")
        return 1
    if "--yes" not in arguments:
        print("Toutes vos données seront effacées et remplacées par les données d'exemple.")
        try:
            answer = input("Tapez « oui » pour continuer : ")
        except EOFError:
            answer = ""
        if answer.strip().lower() != "oui":
            print("Annulé. Vos données n'ont pas changé.")
            return 1
    database = Database(url)
    try:
        _reset(database)
    finally:
        database.close()
    print("Les données d'exemple sont en place. Si Accountable est ouvert, rafraîchissez la page.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
