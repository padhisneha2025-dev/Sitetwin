from contextlib import closing
import json
import sqlite3
from pathlib import Path

from backend.app.core.config import get_settings

SEED_PATH = Path("data/rates_seed.json")


def get_connection(db_path: Path | None = None) -> sqlite3.Connection:
    """Open a SQLite connection with dict-like Row access."""
    target = db_path or get_settings().db_path
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(target)
    conn.row_factory = sqlite3.Row
    return conn


def init_db(db_path: Path | None = None) -> None:
    """Create valuation_rates and Evidence Ledger findings tables if missing."""
    with closing(get_connection(db_path)) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS valuation_rates (
                location TEXT PRIMARY KEY,
                rate_per_sqft REAL NOT NULL,
                currency TEXT NOT NULL,
                source TEXT NOT NULL,
                effective_date TEXT NOT NULL,
                is_demo INTEGER NOT NULL DEFAULT 1
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS findings (
                id TEXT PRIMARY KEY,
                module TEXT NOT NULL,
                claim TEXT NOT NULL,
                provenance TEXT NOT NULL,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        count = conn.execute("SELECT COUNT(*) FROM valuation_rates").fetchone()[0]
        if count == 0 and SEED_PATH.exists():
            rows = json.loads(SEED_PATH.read_text(encoding="utf-8"))
            conn.executemany(
                """
                INSERT INTO valuation_rates (location, rate_per_sqft, currency, source, effective_date, is_demo)
                VALUES (:location, :rate_per_sqft, :currency, :source, :effective_date, :is_demo)
                """,
                rows,
            )
        conn.commit()
