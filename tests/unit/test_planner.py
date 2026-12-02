from pathlib import Path

import pytest

from backend.app.db.database import init_db
from backend.app.schemas.common import Provenance
from backend.app.schemas.planner import PlannerRequest
from backend.app.services.planner_service import calculate_plan, run_planner

SAMPLE_ASSUMPTIONS = {
    "planner": {
        "cement_bags_per_sqft": {"value": 0.40, "unit": "bags/sqft", "source": "thumb_rule"},
        "steel_kg_per_sqft": {"value": 4.0, "unit": "kg/sqft", "source": "thumb_rule"},
        "sand_cft_per_sqft": {"value": 1.8, "unit": "cft/sqft", "source": "thumb_rule"},
        "aggregate_cft_per_sqft": {"value": 1.35, "unit": "cft/sqft", "source": "thumb_rule"},
        "base_cost_per_sqft_inr": {"economy": 1600.0, "standard": 2100.0, "premium": 2800.0},
    }
}


def test_calculate_plan_hand_calculated() -> None:
    result = calculate_plan(1000.0, 1, "standard", SAMPLE_ASSUMPTIONS)
    assert result == {
        "total_built_up_sqft": 1000.0,
        "cement_bags": 400.0,
        "steel_kg": 4000.0,
        "sand_cft": 1800.0,
        "aggregate_cft": 1350.0,
        "estimated_cost_inr": 2100000.0,
    }


@pytest.mark.parametrize(
    "area_sqft, floors, quality_tier",
    [(0, 1, "standard"), (-500, 1, "standard"), (1000, 0, "standard"), (1000, 1, "luxury"), (float("nan"), 1, "standard")],
)
def test_calculate_plan_invalid_inputs(area_sqft: float, floors: int, quality_tier: str) -> None:
    with pytest.raises(ValueError):
        calculate_plan(area_sqft, floors, quality_tier, SAMPLE_ASSUMPTIONS)


def test_run_planner_emits_calculated_finding_and_disclaimer(tmp_path: Path) -> None:
    db = tmp_path / "planner.db"
    init_db(db)
    resp = run_planner(PlannerRequest(area_sqft=1000, floors=2, quality_tier="economy"), db_path=db)
    assert resp.total_built_up_sqft == 2000.0
    assert resp.finding.provenance == Provenance.CALCULATED
    assert "not a structural" in resp.disclaimer.lower()
    assert len(resp.finding.assumptions_used) == 4
