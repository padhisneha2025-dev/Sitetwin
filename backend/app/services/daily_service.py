import json
from pathlib import Path
from typing import Any

from backend.app.core.errors import AppError
from backend.app.db.ledger import save_finding
from backend.app.schemas.common import Evidence, Finding, Provenance, WarningItem
from backend.app.schemas.daily import DailyAssistantRequest, DailyAssistantResponse, TaskStatusDetail
from backend.app.services.ai_service import generate_text


def analyze_daily_plan(
    tasks: list[dict[str, Any]], completed_ids: set[str], available_resources: dict[str, int]
) -> dict[str, Any]:
    """Check task dependencies and per-task resource shortages deterministically."""
    ready_tasks: list[str] = []
    blocked_tasks: list[str] = []
    details: list[dict[str, Any]] = []

    for task in tasks:
        tid, tname = task["id"], task["name"]
        missing_deps = [d for d in task.get("depends_on", []) if d not in completed_ids]
        shortages = {
            res: req - available_resources.get(res, 0)
            for res, req in task.get("required_resources", {}).items()
            if available_resources.get(res, 0) < req
        }
        status = "blocked" if (missing_deps or shortages) else "ready"
        (ready_tasks if status == "ready" else blocked_tasks).append(tid)
        details.append({"id": tid, "name": tname, "status": status, "missing_deps": missing_deps, "shortages": shortages})
    return {"ready_tasks": ready_tasks, "blocked_tasks": blocked_tasks, "task_details": details}


def run_daily_assistant(
    req: DailyAssistantRequest,
    client: Any | None = None,
    db_path: Path | None = None,
    user_id: str | None = None,
    project_id: str | None = None,
) -> DailyAssistantResponse:
    """Run deterministic plan check, optionally summarize via AI without altering facts."""
    raw_tasks = [t.model_dump() for t in req.tasks]
    analysis = analyze_daily_plan(raw_tasks, set(req.completed_ids), req.available_resources)
    rule_finding = Finding(
        module="daily_assistant",
        claim=f"{len(analysis['ready_tasks'])} ready, {len(analysis['blocked_tasks'])} blocked task(s).",
        provenance=Provenance.CALCULATED,
        evidence=[Evidence(source_type="dependency_graph", reference="daily_plan", detail=json.dumps(analysis))],
    )
    save_finding(rule_finding, db_path=db_path, user_id=user_id, project_id=project_id)

    ai_summary: str | None = None
    summary_finding: Finding | None = None
    if req.include_ai_summary:
        prompt = f"Summarize this verified construction daily status in 3 concise bullets without changing any numbers or task IDs: {json.dumps(analysis)}"
        try:
            ai_summary = generate_text(prompt, system_instruction="Summarize verified inputs strictly; never alter counts or invent tasks.", client=client)
            summary_finding = Finding(
                module="daily_assistant",
                claim=ai_summary,
                provenance=Provenance.AI_PREDICTED,
                evidence=[Evidence(source_type="deterministic_plan", reference=rule_finding.id, detail="Grounded in calculated daily analysis")],
            )
        except AppError as exc:
            ai_summary = f"AI summary unavailable ({exc.error_code}); rely on deterministic task breakdown above."
            summary_finding = Finding(
                module="daily_assistant",
                claim=ai_summary,
                provenance=Provenance.UNCERTAIN,
                warnings=[WarningItem(code=exc.error_code, message=exc.message)],
            )
        save_finding(summary_finding, db_path=db_path, user_id=user_id, project_id=project_id)

    return DailyAssistantResponse(
        ready_tasks=analysis["ready_tasks"],
        blocked_tasks=analysis["blocked_tasks"],
        task_details=[TaskStatusDetail(**d) for d in analysis["task_details"]],
        ai_summary=ai_summary,
        rule_finding=rule_finding,
        summary_finding=summary_finding,
    )
