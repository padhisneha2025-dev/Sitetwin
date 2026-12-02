from pathlib import Path
from types import SimpleNamespace

from backend.app.db.database import init_db
from backend.app.schemas.common import Provenance
from backend.app.schemas.daily import DailyAssistantRequest, DailyTaskInput
from backend.app.services.daily_service import analyze_daily_plan, run_daily_assistant


def test_analyze_daily_plan_ready_and_blocked() -> None:
    tasks = [
        {"id": "T1", "name": "Formwork", "depends_on": [], "required_resources": {"workers": 4, "mixer": 1}},
        {"id": "T2", "name": "Slab Pour", "depends_on": ["T1"], "required_resources": {"workers": 6, "mixer": 1}},
    ]
    res = analyze_daily_plan(tasks, completed_ids=set(), available_resources={"workers": 4, "mixer": 1})
    assert res["ready_tasks"] == ["T1"]
    assert res["blocked_tasks"] == ["T2"]
    assert res["task_details"][1]["missing_deps"] == ["T1"]
    assert res["task_details"][1]["shortages"] == {"workers": 2}


def test_run_daily_assistant_mocked_summary_and_fallback(tmp_path: Path) -> None:
    db = tmp_path / "daily.db"
    init_db(db)
    req = DailyAssistantRequest(
        tasks=[DailyTaskInput(id="T1", name="Pour", depends_on=[], required_resources={"workers": 4})],
        completed_ids=[],
        available_resources={"workers": 4},
        include_ai_summary=True,
    )
    fake_client = SimpleNamespace(models=SimpleNamespace(generate_content=lambda **_kw: SimpleNamespace(text="- T1 ready.")))
    resp = run_daily_assistant(req, client=fake_client, db_path=db)
    assert resp.rule_finding.provenance == Provenance.CALCULATED
    assert resp.summary_finding is not None and resp.summary_finding.provenance == Provenance.AI_PREDICTED

    def _boom(**_kw):
        raise RuntimeError("network down")

    fallback = run_daily_assistant(req, client=SimpleNamespace(models=SimpleNamespace(generate_content=_boom)), db_path=db)
    assert fallback.rule_finding.provenance == Provenance.CALCULATED
    assert fallback.summary_finding is not None and fallback.summary_finding.provenance == Provenance.UNCERTAIN
