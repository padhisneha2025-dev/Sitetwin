from pathlib import Path
from types import SimpleNamespace
import httpx

from backend.app.db.database import init_db
from backend.app.services.location_service import search_locations


def test_alias_and_hierarchy_resolution_offline(tmp_path: Path) -> None:
    db = tmp_path / "locs.db"
    init_db(db)

    rows = search_locations(
        "Brahmapur",
        db_path=db,
        http_get=lambda *_a, **_kw: (_ for _ in ()).throw(httpx.ConnectError("offline")),
    )
    assert len(rows) >= 1
    berhampur = rows[0]
    assert berhampur["name"] == "Berhampur"
    assert berhampur["hierarchy_path"] == "Berhampur, Ganjam, Odisha, India"
    assert berhampur["latitude"] is not None
    assert berhampur["has_rate"] is False
    assert berhampur["rate_status"] == "No rate data"


def test_geocoding_retry_and_sqlite_cache_hit(tmp_path: Path) -> None:
    db = tmp_path / "locs_cache.db"
    init_db(db)

    calls = {"n": 0}

    def flaky_geo(_url: str, **_kwargs):
        calls["n"] += 1
        if calls["n"] == 1:
            raise httpx.TimeoutException("slow provider")
        return SimpleNamespace(
            status_code=200,
            json=lambda: {
                "results": [
                    {
                        "id": 9991,
                        "name": "Sambalpur",
                        "admin2": "Sambalpur",
                        "admin1": "Odisha",
                        "country": "India",
                        "latitude": 21.4669,
                        "longitude": 83.9812,
                    }
                ]
            },
        )

    first = search_locations("Sambalpur", db_path=db, http_get=flaky_geo)
    assert calls["n"] == 2
    assert first[0]["hierarchy_path"] == "Sambalpur, Odisha, India"
    assert first[0]["rate_status"] == "No rate data"

    # Second search uses cached SQLite row without hitting network
    second = search_locations(
        "Sambalpur",
        db_path=db,
        http_get=lambda *_a, **_kw: (_ for _ in ()).throw(AssertionError("should read SQLite cache")),
    )
    assert second[0]["name"] == "Sambalpur"
    assert second[0]["provider"] == "open-meteo"
