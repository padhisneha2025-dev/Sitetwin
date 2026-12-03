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
    return conn


def _ensure_column(conn: sqlite3.Connection, table: str, col: str, ddl: str) -> None:
    cols = {row["name"] for row in conn.execute(f"PRAGMA table_info({table})").fetchall()}
    if col not in cols:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {col} {ddl}")


def init_db(db_path: Path | None = None) -> None:
    """Create application, auth, project, and Evidence Ledger tables if missing."""
    with closing(get_connection(db_path)) as conn:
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
        conn.commit()
