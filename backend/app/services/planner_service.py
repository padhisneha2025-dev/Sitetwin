import math
from pathlib import Path
from typing import Any

from backend.app.core.config import extract_numeric, load_assumptions
from backend.app.core.errors import AppError
from backend.app.db.ledger import save_finding
from backend.app.schemas.common import Assumption, Evidence, Finding, Provenance, WarningItem
from backend.app.schemas.planner import PlannerRequest, PlannerResponse

DISCLAIMER = "Preliminary thumb-rule estimate only — not a structural engineering design."


def calculate_plan(
    area_sqft: float, floors: int, quality_tier: str, assumptions: dict[str, Any]
) -> dict[str, float]:
    """Compute preliminary material quantities and cost from YAML assumptions."""
    planner = assumptions["planner"]
    cost_tiers = planner["base_cost_per_sqft_inr"]
    tier = quality_tier.strip().lower()
    if not math.isfinite(area_sqft) or area_sqft <= 0:
        raise ValueError("area_sqft must be a finite number greater than 0")
    if isinstance(floors, bool) or floors < 1:
        raise ValueError("floors must be an integer >= 1")
    if tier not in cost_tiers:
        raise ValueError(f"Unknown quality_tier: {quality_tier}")

    built_up = float(area_sqft * floors)
    return {
        "total_built_up_sqft": round(built_up, 2),
        "cement_bags": round(built_up * extract_numeric(planner["cement_bags_per_sqft"]), 2),
        "steel_kg": round(built_up * extract_numeric(planner["steel_kg_per_sqft"]), 2),
        "sand_cft": round(built_up * extract_numeric(planner["sand_cft_per_sqft"]), 2),
        "aggregate_cft": round(built_up * extract_numeric(planner["aggregate_cft_per_sqft"]), 2),
        "estimated_cost_inr": round(built_up * extract_numeric(cost_tiers[tier]), 2),
    }


def run_planner(
    req: PlannerRequest, db_path: Path | None = None, user_id: str | None = None, project_id: str | None = None
) -> PlannerResponse:
    """Execute planner calculation, wrap into Evidence Ledger Finding, and persist."""
    cfg = load_assumptions()
    if req.quality_tier.strip().lower() not in cfg["planner"]["base_cost_per_sqft_inr"]:
        raise AppError("INVALID_QUALITY_TIER", f"Unknown quality_tier: {req.quality_tier}", 422)
    metrics = calculate_plan(req.area_sqft, req.floors, req.quality_tier, cfg)
    ver = str(cfg["config_version"])
    assumptions_used = [
        Assumption(
            id=f"planner.{k}",
            value=extract_numeric(cfg["planner"][k]),
            unit=cfg["planner"][k]["unit"],
            description=k.replace("_", " "),
            source=cfg["planner"][k]["source"],
            version=ver,
        )
        for k in ("cement_bags_per_sqft", "steel_kg_per_sqft", "sand_cft_per_sqft", "aggregate_cft_per_sqft")
    ]
    finding = Finding(
        module="planner",
        claim=f"Estimated {metrics['estimated_cost_inr']} INR for {metrics['total_built_up_sqft']} sqft ({req.quality_tier})",
        provenance=Provenance.CALCULATED,
        amount_value=float(metrics["estimated_cost_inr"]),
        amount_unit="INR",
        evidence=[Evidence(source_type="formula", reference="config/assumptions.yaml", detail=f"area={req.area_sqft} * floors={req.floors}")],
        assumptions_used=assumptions_used,
        warnings=[WarningItem(code="PRELIMINARY_ONLY", message=DISCLAIMER, severity="info")],
    )
    save_finding(finding, db_path=db_path, user_id=user_id, project_id=project_id)
    return PlannerResponse(**metrics, disclaimer=DISCLAIMER, finding=finding)
