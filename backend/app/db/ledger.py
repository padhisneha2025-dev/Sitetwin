from contextlib import closing
from pathlib import Path

from backend.app.db.database import get_connection
from backend.app.schemas.common import Finding, utc_now_iso


def save_finding(
    finding: Finding,
    db_path: Path | None = None,
    user_id: str | None = None,
    project_id: str | None = None,
) -> None:
    """Persist a Finding into the SQLite Evidence Ledger with optional owner/project scope."""
    with closing(get_connection(db_path)) as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO findings
            (id, module, claim, provenance, payload_json, created_at, user_id, project_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                finding.id,
                finding.module,
                finding.claim,
                finding.provenance.value,
                finding.model_dump_json(),
                utc_now_iso(),
                user_id,
                project_id,
            ),
        )
        conn.commit()


def list_findings(
    module: str | None = None,
    limit: int = 50,
    db_path: Path | None = None,
    user_id: str | None = None,
    project_id: str | None = None,
) -> list[Finding]:
    """Return recent Evidence Ledger findings, scoped by module/user/project."""
    clauses: list[str] = []
    params: list[object] = []
    if module:
        clauses.append("module = ?")
        params.append(module)
    if user_id:
        clauses.append("user_id = ?")
        params.append(user_id)
    if project_id:
        clauses.append("project_id = ?")
        params.append(project_id)

    where = (" WHERE " + " AND ".join(clauses)) if clauses else ""
    query = f"SELECT payload_json FROM findings{where} ORDER BY created_at DESC LIMIT ?"
    params.append(limit)
    with closing(get_connection(db_path)) as conn:
        rows = conn.execute(query, params).fetchall()
    return [Finding.model_validate_json(row["payload_json"]) for row in rows]
