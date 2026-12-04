from pathlib import Path
import pytest

from backend.app.core.errors import AppError
from backend.app.db.database import init_db
from backend.app.schemas.common import Provenance
from backend.app.schemas.valuation import ValuationRequest
from backend.app.services.valuation_service import compute_valuation, lookup_rate, run_valuation

SAMPLE_CFG = {"depreciation_per_year": 0.01, "max_depreciation": 0.40, "range_spread": 0.10}


def test_compute_valuation_with_age_adjustment() -> None:
    rate_row = {"location": "Bengaluru", "rate_per_sqft": 5000.0}
    result = compute_valuation(1000.0, 10, rate_row, SAMPLE_CFG)
    assert result == {
        "status": "ESTIMATED",
        "age_factor": 0.9,
        "low_value": 4050000.0,
        "mid_value": 4500000.0,
        "high_value": 4950000.0,
    }


def test_compute_valuation_missing_rate_returns_insufficient_data() -> None:
    assert compute_valuation(1000.0, 5, None, SAMPLE_CFG) == {"status": "INSUFFICIENT_DATA"}


def test_run_valuation_seeded_and_missing_locations(tmp_path: Path) -> None:
    db = tmp_path / "val.db"
    init_db(db)
    assert lookup_rate("  bengaluru ", db_path=db) is not None

    found = run_valuation(ValuationRequest(location="Bengaluru", area_sqft=1000, age_years=10), db_path=db)
    assert found.status == "ESTIMATED"
    assert found.data_source is not None and found.data_source.is_demo is True
    assert found.finding.provenance == Provenance.CALCULATED
    ids = {a.id: a for a in found.finding.assumptions_used}
    assert "valuation.range_spread" in ids and ids["valuation.range_spread"].value == 10.0
    assert "valuation.age_factor_applied" in ids and ids["valuation.age_factor_applied"].value == 0.9
    assert "valuation.fallback_level" in ids and ids["valuation.fallback_level"].value == "exact_city_rate"
    assert all(a.description and a.source and a.version for a in found.finding.assumptions_used)

    missing = run_valuation(ValuationRequest(location="Atlantis", area_sqft=1000, age_years=5), db_path=db)
    assert missing.status == "INSUFFICIENT_DATA"
    assert missing.mid_value is None
    assert missing.finding.provenance == Provenance.UNCERTAIN
    miss_ids = {a.id: a for a in missing.finding.assumptions_used}
    assert miss_ids["valuation.fallback_level"].value == "none_withheld"


def test_valuation_custom_rate_with_source_marks_uncertain(tmp_path: Path) -> None:
    db = tmp_path / "val_custom.db"
    init_db(db)
    resp = run_valuation(
        ValuationRequest(
            location="Atlantis",
            area_sqft=1000,
            age_years=0,
            custom_rate_per_sqft=4000.0,
            custom_rate_source="Local Broker Quote",
        ),
        db_path=db,
    )
    assert resp.status == "ESTIMATED"
    assert resp.mid_value == 4000000.0
    assert resp.finding.provenance == Provenance.UNCERTAIN
    assert resp.data_source is not None and resp.data_source.rate_status == "user_supplied"
    assert resp.finding.evidence[0].source_type == "user_supplied"
    assert "Local Broker Quote" in resp.finding.claim
    assert any(w.code == "USER_SUPPLIED_RATE" for w in resp.finding.warnings)


def test_valuation_custom_rate_enforces_configured_bounds(tmp_path: Path) -> None:
    db = tmp_path / "val_bounds.db"
    init_db(db)
    with pytest.raises(AppError) as exc:
        run_valuation(
            ValuationRequest(
                location="Atlantis",
                area_sqft=1000,
                age_years=0,
                custom_rate_per_sqft=10.0,
                custom_rate_source="Too low",
            ),
            db_path=db,
        )
    assert exc.value.error_code == "INVALID_CUSTOM_RATE"
    assert exc.value.status_code == 422


def test_import_rates_csv_marks_verified_and_rejects_bad_rows(tmp_path: Path) -> None:
    from backend.app.services.rate_service import import_rates_from_csv

    db = tmp_path / "val_csv.db"
    init_db(db)
    csv_ok = (
        "location,rate_per_sqft,currency,source,effective_date,is_demo\n"
        "Cuttack,4600,INR,Odisha Benchmark Survey,2026-12-03,0\n"
    )
    out = import_rates_from_csv(csv_ok, db_path=db)
    assert out["imported_count"] == 1
    resp = run_valuation(ValuationRequest(location="Cuttack", area_sqft=1000, age_years=0), db_path=db)
    assert resp.status == "ESTIMATED"
    assert resp.data_source is not None
    assert resp.data_source.rate_status == "verified"
    assert resp.data_source.is_demo is False
    assert resp.data_source.effective_date == "2026-12-03"

    with pytest.raises(AppError) as bad_exc:
        import_rates_from_csv("location,rate_per_sqft,currency,source,effective_date,is_demo\nX,-5,INR,Src,2026-12-03,0\n", db_path=db)
    assert bad_exc.value.error_code == "INVALID_CSV"
