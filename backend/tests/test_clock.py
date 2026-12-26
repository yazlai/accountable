"""L'heure de Paris, avec un serveur dont l'horloge est en UTC, comme sur Render."""

from datetime import UTC, date, datetime

import pytest
from app import clock
from app.clock import now as paris_now  # `clock.now` est figé par conftest.py


@pytest.fixture
def server_time(monkeypatch):
    def set_to(moment: str) -> None:
        instant = datetime.fromisoformat(moment).replace(tzinfo=UTC)

        class ServerClock(datetime):
            @classmethod
            def now(cls, tz=None):
                return instant.astimezone(tz) if tz else instant.replace(tzinfo=None)

        monkeypatch.setattr(clock, "datetime", ServerClock)
        monkeypatch.setattr(clock, "now", paris_now)

    return set_to


@pytest.mark.parametrize(
    ("utc", "paris"),
    [
        ("2026-07-14T10:30:45", datetime(2026, 7, 14, 12, 30)),
        ("2026-12-23T10:30:45", datetime(2026, 12, 23, 11, 30)),
        ("2026-03-29T00:59:00", datetime(2026, 3, 29, 1, 59)),
        ("2026-03-29T01:00:00", datetime(2026, 3, 29, 3, 0)),
    ],
)
def test_paris_time_to_the_minute(server_time, utc, paris):
    server_time(utc)
    assert clock.now() == paris


@pytest.mark.parametrize(
    ("utc", "day"),
    [
        ("2026-07-14T21:59:59", date(2026, 7, 14)),
        ("2026-07-14T22:00:00", date(2026, 7, 15)),
        ("2026-12-31T22:59:59", date(2026, 12, 31)),
        ("2026-12-31T23:00:00", date(2027, 1, 1)),
    ],
)
def test_today_changes_at_midnight_in_paris(server_time, utc, day):
    server_time(utc)
    assert clock.today() == day
