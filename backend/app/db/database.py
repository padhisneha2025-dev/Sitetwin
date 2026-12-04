from contextlib import closing
import json
import sqlite3
from pathlib import Path

from backend.app.core.config import get_settings


def get_connection(db_path: Path | None = None) -> sqlite3.Connection:
    """Open a SQLite connection with dict-like Row access and foreign keys enabled."""
    target = db_path or get_settings().db_path
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(target)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA synchronous = NORMAL")
    conn.execute("PRAGMA busy_timeout = 5000")
    return conn


def _ensure_column(conn: sqlite3.Connection, table: str, col: str, ddl: str) -> None:
    cols = {row["name"] for row in conn.execute(f"PRAGMA table_info({table})").fetchall()}
    if col not in cols:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {col} {ddl}")


def init_db(db_path: Path | None = None) -> None:
    """Create application, auth, project, and Evidence Ledger tables if missing."""
    with closing(get_connection(db_path)) as conn:
        conn.execute("PRAGMA journal_mode = WAL")
        conn.execute("PRAGMA synchronous = NORMAL")
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                full_name TEXT NOT NULL,
                role TEXT NOT NULL,
                is_active INTEGER NOT NULL DEFAULT 1,
                failed_attempts INTEGER NOT NULL DEFAULT 0,
                locked_until TEXT,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS projects (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                location TEXT NOT NULL,
                stage TEXT NOT NULL DEFAULT 'planning',
                owner_id TEXT NOT NULL REFERENCES users(id),
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS project_members (
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                member_role TEXT NOT NULL,
                added_at TEXT NOT NULL,
                PRIMARY KEY (project_id, user_id)
            );
            CREATE TABLE IF NOT EXISTS project_tasks (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                user_id TEXT NOT NULL REFERENCES users(id),
                name TEXT NOT NULL,
                start_day INTEGER NOT NULL,
                duration_days INTEGER NOT NULL,
                percent_complete INTEGER NOT NULL DEFAULT 0,
                depends_on_json TEXT NOT NULL DEFAULT '[]',
                required_resources_json TEXT NOT NULL DEFAULT '{}',
                updated_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS refresh_tokens (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                token_hash TEXT UNIQUE NOT NULL,
                expires_at TEXT NOT NULL,
                revoked_at TEXT,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS audit_log (
                id TEXT PRIMARY KEY,
                actor_user_id TEXT,
                action TEXT NOT NULL,
                target TEXT NOT NULL,
                detail TEXT,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS valuation_rates (
                location TEXT PRIMARY KEY,
                rate_per_sqft REAL NOT NULL,
                currency TEXT NOT NULL,
                source TEXT NOT NULL,
                effective_date TEXT NOT NULL,
                is_demo INTEGER NOT NULL DEFAULT 1
            );
            CREATE TABLE IF NOT EXISTS locations (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                district TEXT NOT NULL DEFAULT '',
                state TEXT NOT NULL DEFAULT '',
                country TEXT NOT NULL DEFAULT '',
                hierarchy_path TEXT NOT NULL,
                aliases_json TEXT NOT NULL DEFAULT '[]',
                latitude REAL,
                longitude REAL,
                provider TEXT NOT NULL DEFAULT 'seed',
                cached_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS findings (
                id TEXT PRIMARY KEY,
                module TEXT NOT NULL,
                claim TEXT NOT NULL,
                provenance TEXT NOT NULL,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                user_id TEXT,
                project_id TEXT
            );
            """
        )
        _ensure_column(conn, "findings", "user_id", "TEXT")
        _ensure_column(conn, "findings", "project_id", "TEXT")

        seed_path = get_settings().seed_rates_path
        count = conn.execute("SELECT COUNT(*) FROM valuation_rates").fetchone()[0]
        if count == 0 and seed_path.exists():
            rows = json.loads(seed_path.read_text(encoding="utf-8"))
            conn.executemany(
                """
                INSERT INTO valuation_rates (location, rate_per_sqft, currency, source, effective_date, is_demo)
                VALUES (:location, :rate_per_sqft, :currency, :source, :effective_date, :is_demo)
                """,
                rows,
            )

        loc_seed = get_settings().seed_locations_path
        loc_count = conn.execute("SELECT COUNT(*) FROM locations").fetchone()[0]
        if loc_count == 0 and loc_seed.exists():
            from datetime import datetime, timezone

            now_iso = datetime.now(timezone.utc).isoformat()
            loc_rows = json.loads(loc_seed.read_text(encoding="utf-8"))
            for row in loc_rows:
                parts = [p for p in (row.get("name"), row.get("district"), row.get("state"), row.get("country")) if p]
                deduped: list[str] = []
                for p in parts:
                    if p not in deduped:
                        deduped.append(p)
                conn.execute(
                    """
                    INSERT OR IGNORE INTO locations
                    (id, name, district, state, country, hierarchy_path, aliases_json, latitude, longitude, provider, cached_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        row["id"],
                        row["name"],
                        row.get("district", ""),
                        row.get("state", ""),
                        row.get("country", ""),
                        ", ".join(deduped),
                        json.dumps(row.get("aliases", [])),
                        row.get("latitude"),
                        row.get("longitude"),
                        "seed",
                        now_iso,
                    ),
                )
        conn.commit()
