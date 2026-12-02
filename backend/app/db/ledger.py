from contextlib import closing
from pathlib import Path

from backend.app.db.database import get_connection
from backend.app.schemas.common import Finding, utc_now_iso


def save_finding(finding: Finding, db_path: Path | None = None) -> None:
    """Persist a Finding into the SQLite Evidence Ledger."""
    with closing(get_connection(db_path)) as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO findings
            (id, module, claim, provenance, payload_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                finding.id,
                finding.module,
                finding.claim,
                finding.provenance.value,
                finding.model_dump_json(),
                utc_now_iso(),
            ),
        )
        conn.commit()


def list_findings(
    module: str | None = None, limit: int = 50, db_path: Path | None = None
) -> list[Finding]:
    """Return recent Evidence Ledger findings, optionally filtered by module."""
    query = "SELECT payload_json FROM findings"
    params: list[object] = []
    if module:
        query += " WHERE module = ?"
        params.append(module)
    query += " ORDER BY created_at DESC LIMIT ?"
    params.append(limit)
    with closing(get_connection(db_path)) as conn:
        rows = conn.execute(query, params).fetchall()
    return [Finding.model_validate_json(row["payload_json"]) for row in rows]
