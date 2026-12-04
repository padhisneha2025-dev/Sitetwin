from contextlib import closing
import math
from pathlib import Path
from typing import Any

from backend.app.core.config import extract_numeric, load_assumptions
from backend.app.core.errors import AppError
from backend.app.db.database import get_connection
from backend.app.db.ledger import save_finding
from backend.app.schemas.common import Assumption, DataSource, Evidence, Finding, Provenance, WarningItem, utc_now_iso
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


def _build_valuation_assumptions(
    cfg: dict[str, Any],
    version: str,
    age_years: int,
    age_factor: float | None,
    fallback_level: str,
    fallback_source: str,
) -> list[Assumption]:
    """Build explicit Assumption records read from config and rate resolution level."""
    assumptions = [
        Assumption(
            id="valuation.range_spread",
            value=round(extract_numeric(cfg["range_spread"]) * 100, 2),
            unit="%",
            description="Symmetric low/high valuation uncertainty band (+/- percentage)",
            source=str(cfg["range_spread"]["source"]),
            version=version,
        ),
        Assumption(
            id="valuation.depreciation_per_year",
            value=round(extract_numeric(cfg["depreciation_per_year"]) * 100, 2),
            unit="%/year",
            description="Straight-line annual building age depreciation factor",
            source=str(cfg["depreciation_per_year"]["source"]),
            version=version,
        ),
        Assumption(
            id="valuation.max_depreciation",
            value=round(extract_numeric(cfg["max_depreciation"]) * 100, 2),
            unit="%",
            description="Maximum age depreciation cap",
            source=str(cfg["max_depreciation"]["source"]),
            version=version,
        ),
    ]
    if age_factor is not None:
        assumptions.append(
            Assumption(
                id="valuation.age_factor_applied",
                value=age_factor,
                unit="multiplier",
                description=f"Applied age adjustment multiplier for {age_years} year(s)",
                source="config/assumptions.yaml age-depreciation formula",
                version=version,
            )
        )
    assumptions.append(
        Assumption(
            id="valuation.fallback_level",
            value=fallback_level,
            unit="mode",
            description="Rate lookup resolution / fallback level applied",
            source=fallback_source,
            version=version,
        )
    )
    return assumptions


def run_valuation(
    req: ValuationRequest, db_path: Path | None = None, user_id: str | None = None, project_id: str | None = None
) -> ValuationResponse:
    """Execute valuation lookup, emit Evidence Ledger Finding, and persist."""
    root_cfg = load_assumptions()
    cfg = root_cfg["valuation"]
    ver = str(root_cfg["config_version"])
    rate_row = lookup_rate(req.location, db_path=db_path)
    is_custom = False
    if rate_row is None and req.custom_rate_per_sqft is not None and req.custom_rate_source:
        limits = cfg.get("custom_rate_limits", {})
        min_rate = float(limits.get("min", 100))
        max_rate = float(limits.get("max", 1000000))
        if not math.isfinite(req.custom_rate_per_sqft) or req.custom_rate_per_sqft < min_rate or req.custom_rate_per_sqft > max_rate:
            raise AppError(
                "INVALID_CUSTOM_RATE",
                f"Custom rate must be between {min_rate:g} and {max_rate:g} INR/sqft.",
                422,
            )
        is_custom = True
        src_label = req.custom_rate_source.strip()
        rate_row = {
            "location": req.location.strip(),
            "rate_per_sqft": req.custom_rate_per_sqft,
            "currency": "INR",
            "source": src_label,
            "effective_date": utc_now_iso()[:10],
            "is_demo": 0,
        }

    result = compute_valuation(req.area_sqft, req.age_years, rate_row, cfg)

    if rate_row is None:
        assumptions_used = _build_valuation_assumptions(
            cfg,
            ver,
            req.age_years,
            age_factor=None,
            fallback_level="none_withheld",
            fallback_source="No matching rate in SQLite valuation_rates",
        )
        finding = Finding(
            module="valuation",
            claim=f"No rate available for '{req.location.strip()}'; valuation withheld.",
            provenance=Provenance.UNCERTAIN,
            assumptions_used=assumptions_used,
            warnings=[WarningItem(code="INSUFFICIENT_DATA", message="Location not found in rate table.")],
        )
        save_finding(finding, db_path=db_path, user_id=user_id, project_id=project_id)
        return ValuationResponse(status="INSUFFICIENT_DATA", location=req.location.strip(), disclaimer=DISCLAIMER, finding=finding)

    rate_status = "user_supplied" if is_custom else ("demo" if bool(rate_row["is_demo"]) else "verified")
    ds = DataSource(
        name=rate_row["source"],
        is_demo=bool(rate_row["is_demo"]),
        rate_status=rate_status,
        effective_date=rate_row["effective_date"],
    )
    warnings: list[WarningItem] = []
    if ds.is_demo:
        warnings.append(WarningItem(code="DEMO_DATA", message="Rate comes from seeded DEMO DATA.", severity="info"))
    if is_custom:
        warnings.append(
            WarningItem(
                code="USER_SUPPLIED_RATE",
                message=f"Calculated from unverified user_supplied rate (source: {ds.name}).",
            )
        )
    claim_text = (
        f"Estimated {result['mid_value']} {rate_row['currency']} for {req.area_sqft} sqft in {rate_row['location']}"
        + (f" (user_supplied source: {ds.name})" if is_custom else f" (source: {ds.name})")
    )
    fallback_level = "user_supplied_rate" if is_custom else "exact_city_rate"
    assumptions_used = _build_valuation_assumptions(
        cfg,
        ver,
        req.age_years,
        age_factor=result["age_factor"],
        fallback_level=fallback_level,
        fallback_source=f"SQLite valuation_rates ({rate_status})" if not is_custom else f"User-supplied ({ds.name})",
    )
    finding = Finding(
        module="valuation",
        claim=claim_text,
        provenance=Provenance.UNCERTAIN if is_custom else Provenance.CALCULATED,
        amount_value=float(result["mid_value"]),
        amount_unit=str(rate_row["currency"]),
        evidence=[
            Evidence(
                source_type="user_supplied" if is_custom else "rate_table",
                reference=rate_row["location"],
                detail=f"{rate_row['rate_per_sqft']} {rate_row['currency']}/sqft · {rate_status} · {ds.name}",
            )
        ],
        assumptions_used=assumptions_used,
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
