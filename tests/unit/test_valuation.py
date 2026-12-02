from pathlib import Path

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

    missing = run_valuation(ValuationRequest(location="Atlantis", area_sqft=1000, age_years=5), db_path=db)
    assert missing.status == "INSUFFICIENT_DATA"
    assert missing.mid_value is None
    assert missing.finding.provenance == Provenance.UNCERTAIN
