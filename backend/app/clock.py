"""Seule source de date du backend. Les tests remplacent `now`."""

from datetime import date, datetime
from zoneinfo import ZoneInfo

PARIS = ZoneInfo("Europe/Paris")


def now() -> datetime:
    """L'heure de Paris, à la minute et sans fuseau, quelle que soit l'horloge du serveur (spec 2.4)."""
    return datetime.now(PARIS).replace(tzinfo=None, second=0, microsecond=0)


def today() -> date:
    return now().date()
