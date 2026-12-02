from contextlib import closing
import sqlite3
from pathlib import Path

from backend.app.core.config import get_settings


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
        conn.commit()
