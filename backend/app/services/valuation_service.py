from contextlib import closing
import math
from pathlib import Path
from typing import Any

from backend.app.core.config import extract_numeric, load_assumptions
from backend.app.db.database import get_connection
from backend.app.db.ledger import save_finding
from backend.app.schemas.common import DataSource, Evidence, Finding, Provenance, WarningItem
from backend.app.schemas.valuation import ValuationRequest, ValuationResponse

DISCLAIMER = "Preliminary rate-table estimate only — not a certified property appraisal."


def lookup_rate(location: str, db_path: Path | None = None) -> dict[str, Any] | None:
    """Look up a regional sq-ft rate from SQLite (case-insensitive)."""
    normalized = location.strip().lower()
    with closing(get_connection(db_path)) as conn:
        row = conn.execute(
            "SELECT * FROM valuation_rates WHERE LOWER(location) = ?", (normalized,)
        ).fetchone()
    return dict(row) if row is not None else None


def compute_valuation(
    area_sqft: float, age_years: int, rate_row: dict[str, Any] | None, cfg: dict[str, Any]
) -> dict[str, Any]:
    """Calculate age-adjusted property valuation band, or INSUFFICIENT_DATA if unrated."""
    if not math.isfinite(area_sqft) or area_sqft <= 0:
        raise ValueError("area_sqft must be a finite number greater than 0")
    if isinstance(age_years, bool) or age_years < 0:
        raise ValueError("age_years must be an integer >= 0")
    if rate_row is None:
        return {"status": "INSUFFICIENT_DATA"}

    dep_yr = extract_numeric(cfg["depreciation_per_year"])
    max_dep = extract_numeric(cfg["max_depreciation"])
    spread = extract_numeric(cfg["range_spread"])
    age_factor = round(max(1.0 - max_dep, 1.0 - age_years * dep_yr), 4)
    mid = round(area_sqft * float(rate_row["rate_per_sqft"]) * age_factor, 2)
    return {
        "status": "ESTIMATED",
        "age_factor": age_factor,
        "low_value": round(mid * (1.0 - spread), 2),
        "mid_value": mid,
        "high_value": round(mid * (1.0 + spread), 2),
    }


def run_valuation(
    req: ValuationRequest, db_path: Path | None = None, user_id: str | None = None, project_id: str | None = None
) -> ValuationResponse:
    """Execute valuation lookup, emit Evidence Ledger Finding, and persist."""
    cfg = load_assumptions()["valuation"]
    rate_row = lookup_rate(req.location, db_path=db_path)
    result = compute_valuation(req.area_sqft, req.age_years, rate_row, cfg)

    if rate_row is None:
        finding = Finding(
            module="valuation",
            claim=f"No rate available for '{req.location.strip()}'; valuation withheld.",
            provenance=Provenance.UNCERTAIN,
            warnings=[WarningItem(code="INSUFFICIENT_DATA", message="Location not found in rate table.")],
        )
        save_finding(finding, db_path=db_path, user_id=user_id, project_id=project_id)
        return ValuationResponse(status="INSUFFICIENT_DATA", location=req.location.strip(), disclaimer=DISCLAIMER, finding=finding)

    ds = DataSource(name=rate_row["source"], is_demo=bool(rate_row["is_demo"]), effective_date=rate_row["effective_date"])
    warnings = [WarningItem(code="DEMO_DATA", message="Rate comes from seeded DEMO DATA.", severity="info")] if ds.is_demo else []
    finding = Finding(
        module="valuation",
        claim=f"Estimated {result['mid_value']:,.2f} {rate_row['currency']} for {req.area_sqft} sqft in {rate_row['location']}",
        provenance=Provenance.CALCULATED,
        evidence=[Evidence(source_type="rate_table", reference=rate_row["location"], detail=f"{rate_row['rate_per_sqft']} {rate_row['currency']}/sqft")],
        warnings=warnings,
    )
    save_finding(finding, db_path=db_path, user_id=user_id, project_id=project_id)
    return ValuationResponse(
        status="ESTIMATED",
        location=rate_row["location"],
        rate_per_sqft=float(rate_row["rate_per_sqft"]),
        age_factor=result["age_factor"],
        low_value=result["low_value"],
        mid_value=result["mid_value"],
        high_value=result["high_value"],
        data_source=ds,
        disclaimer=DISCLAIMER,
        finding=finding,
    )
