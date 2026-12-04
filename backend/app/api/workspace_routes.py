from contextlib import closing
import json
from typing import Any
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Query, UploadFile

from backend.app.api.deps import get_current_user, require_role
from backend.app.core.config import load_assumptions
from backend.app.core.errors import AppError
from backend.app.db.database import get_connection
from backend.app.db.ledger import list_findings
from backend.app.schemas.auth import UserPublic
from backend.app.schemas.common import utc_now_iso
from backend.app.schemas.workspace import (
    ProjectSummaryOut,
    ProjectTaskCreate,
    ProjectTaskOut,
    ProjectTaskUpdate,
    RateUpsertRequest,
    RoleUpdateRequest,
)
from backend.app.services.auth_service import assert_project_member, record_audit, row_to_user
from backend.app.services.location_service import search_locations as lookup_locations
from backend.app.services.rate_service import import_rates_from_csv, upsert_valuation_rate

workspace_router = APIRouter(prefix="/api/v1", tags=["Workspace & Admin"])


def _compute_task_rows(project_id: str) -> list[ProjectTaskOut]:
    with closing(get_connection()) as conn:
        rows = conn.execute(
            "SELECT * FROM project_tasks WHERE project_id = ? ORDER BY start_day, updated_at",
            (project_id,),
        ).fetchall()

    by_id: dict[str, dict[str, Any]] = {}
    parsed: list[dict[str, Any]] = []
    for r in rows:
        item = {
            "id": r["id"],
            "project_id": r["project_id"],
            "name": r["name"],
            "start_day": int(r["start_day"]),
            "duration_days": int(r["duration_days"]),
            "percent_complete": int(r["percent_complete"]),
            "depends_on": json.loads(r["depends_on_json"]),
            "required_resources": json.loads(r["required_resources_json"]),
            "updated_at": r["updated_at"],
        }
        by_id[item["id"]] = item
        parsed.append(item)

    out: list[ProjectTaskOut] = []
    for t in parsed:
        conflicts: list[str] = []
        for dep_id in t["depends_on"]:
            dep = by_id.get(dep_id)
            if not dep:
                conflicts.append(f"Missing dependency '{dep_id}'")
            else:
                dep_end = dep["start_day"] + dep["duration_days"]
                if t["start_day"] < dep_end:
                    conflicts.append(f"Starts day {t['start_day']} before '{dep['name']}' ends (day {dep_end})")
                if dep["percent_complete"] < 100 and t["percent_complete"] > 0:
                    conflicts.append(f"Progress logged while prerequisite '{dep['name']}' is incomplete")
        out.append(ProjectTaskOut(**t, conflicts=conflicts))
    return out


@workspace_router.get("/projects/{project_id}/summary", response_model=ProjectSummaryOut)
def get_project_summary(
    project_id: str, user: UserPublic = Depends(get_current_user)
) -> ProjectSummaryOut:
    """Compute real KPI metrics from stored Evidence Ledger findings and project tasks."""
    assert_project_member(project_id, user)
    findings = list_findings(limit=100, project_id=project_id)
    tasks = _compute_task_rows(project_id)
    avg_prog = round(sum(t.percent_complete for t in tasks) / len(tasks), 1) if tasks else None
    latest_plan = next((f.claim for f in findings if f.module == "planner"), None)
    latest_weather = next((f.claim for f in findings if f.module == "weather"), None)
    return ProjectSummaryOut(
        project_id=project_id,
        findings_count=len(findings),
        uncertain_count=sum(1 for f in findings if f.provenance == "UNCERTAIN"),
        task_count=len(tasks),
        avg_task_progress=avg_prog,
        conflict_count=sum(len(t.conflicts) for t in tasks),
        latest_plan_claim=latest_plan,
        latest_weather_claim=latest_weather,
        recent_findings=findings[:15],
    )


@workspace_router.get("/projects/{project_id}/tasks", response_model=list[ProjectTaskOut])
def get_project_tasks(
    project_id: str, user: UserPublic = Depends(get_current_user)
) -> list[ProjectTaskOut]:
    assert_project_member(project_id, user)
    return _compute_task_rows(project_id)


@workspace_router.post("/projects/{project_id}/tasks", response_model=ProjectTaskOut, status_code=201)
def create_project_task(
    project_id: str,
    req: ProjectTaskCreate,
    user: UserPublic = Depends(require_role("admin", "site_manager")),
) -> ProjectTaskOut:
    assert_project_member(project_id, user)
    tid, now = str(uuid4()), utc_now_iso()
    with closing(get_connection()) as conn:
        conn.execute(
            """
            INSERT INTO project_tasks
            (id, project_id, user_id, name, start_day, duration_days, percent_complete, depends_on_json, required_resources_json, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (tid, project_id, user.id, req.name.strip(), req.start_day, req.duration_days, req.percent_complete, json.dumps(req.depends_on), json.dumps(req.required_resources), now),
        )
        conn.commit()
    return next(t for t in _compute_task_rows(project_id) if t.id == tid)


@workspace_router.patch("/projects/{project_id}/tasks/{task_id}", response_model=ProjectTaskOut)
def update_project_task(
    project_id: str,
    task_id: str,
    req: ProjectTaskUpdate,
    user: UserPublic = Depends(require_role("admin", "site_manager")),
) -> ProjectTaskOut:
    assert_project_member(project_id, user)
    with closing(get_connection()) as conn:
        row = conn.execute("SELECT * FROM project_tasks WHERE id = ? AND project_id = ?", (task_id, project_id)).fetchone()
        if not row:
            raise AppError("TASK_NOT_FOUND", "Task not found in project.", 404)
        start_day = req.start_day if req.start_day is not None else int(row["start_day"])
        duration = req.duration_days if req.duration_days is not None else int(row["duration_days"])
        pct = req.percent_complete if req.percent_complete is not None else int(row["percent_complete"])
        conn.execute(
            "UPDATE project_tasks SET start_day = ?, duration_days = ?, percent_complete = ?, updated_at = ? WHERE id = ?",
            (start_day, duration, pct, utc_now_iso(), task_id),
        )
        conn.commit()
    return next(t for t in _compute_task_rows(project_id) if t.id == task_id)


@workspace_router.delete("/projects/{project_id}/tasks/{task_id}")
def delete_project_task(
    project_id: str,
    task_id: str,
    user: UserPublic = Depends(require_role("admin", "site_manager")),
) -> dict[str, str]:
    assert_project_member(project_id, user)
    with closing(get_connection()) as conn:
        cur = conn.execute("DELETE FROM project_tasks WHERE id = ? AND project_id = ?", (task_id, project_id))
        conn.commit()
        if cur.rowcount == 0:
            raise AppError("TASK_NOT_FOUND", "Task not found in project.", 404)
    return {"status": "deleted"}


@workspace_router.get("/admin/rates")
def list_rates(_user: UserPublic = Depends(require_role("admin"))) -> list[dict[str, Any]]:
    with closing(get_connection()) as conn:
        rows = conn.execute("SELECT * FROM valuation_rates ORDER BY location").fetchall()
    return [dict(r) for r in rows]


@workspace_router.put("/admin/rates")
def upsert_rate(req: RateUpsertRequest, user: UserPublic = Depends(require_role("admin"))) -> dict[str, Any]:
    return upsert_valuation_rate(
        req.location,
        req.rate_per_sqft,
        req.currency,
        req.source,
        req.effective_date,
        req.is_demo,
        actor_user_id=user.id,
    )


@workspace_router.post("/admin/rates/import")
async def import_rates_csv(
    file: UploadFile = File(...), user: UserPublic = Depends(require_role("admin"))
) -> dict[str, Any]:
    raw = await file.read()
    if len(raw) > 1_048_576:
        raise AppError("CSV_TOO_LARGE", "CSV file exceeds 1 MB limit.", 422)
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise AppError("INVALID_CSV", "CSV must be UTF-8 encoded.", 422) from exc
    return import_rates_from_csv(text, actor_user_id=user.id)


@workspace_router.get("/admin/users")
def list_users(_user: UserPublic = Depends(require_role("admin"))) -> list[dict[str, Any]]:
    with closing(get_connection()) as conn:
        rows = conn.execute("SELECT * FROM users ORDER BY created_at DESC").fetchall()
    return [row_to_user(r).model_dump() for r in rows]


@workspace_router.patch("/admin/users/{target_user_id}/role")
def update_user_role(
    target_user_id: str, req: RoleUpdateRequest, user: UserPublic = Depends(require_role("admin"))
) -> dict[str, str]:
    roles = load_assumptions()["auth"]["roles"]
    if req.role not in roles:
        raise AppError("INVALID_ROLE", f"Unsupported role: {req.role}", 422)
    with closing(get_connection()) as conn:
        cur = conn.execute("UPDATE users SET role = ? WHERE id = ?", (req.role, target_user_id))
        conn.commit()
        if cur.rowcount == 0:
            raise AppError("USER_NOT_FOUND", "User not found.", 404)
    record_audit(user.id, "ROLE_UPDATED", f"user:{target_user_id}", f"role={req.role}")
    return {"status": "updated", "role": req.role}


@workspace_router.get("/admin/audit")
def list_audit(_user: UserPublic = Depends(require_role("admin"))) -> list[dict[str, Any]]:
    with closing(get_connection()) as conn:
        rows = conn.execute("SELECT * FROM audit_log ORDER BY created_at DESC LIMIT 50").fetchall()
    return [dict(r) for r in rows]


@workspace_router.get("/locations/search")
def search_locations(
    q: str = Query(min_length=2, max_length=80),
    _user: UserPublic = Depends(get_current_user),
) -> list[dict[str, Any]]:
    """Search cached/alias locations DB and live geocoding provider with rate status."""
    return lookup_locations(q)
