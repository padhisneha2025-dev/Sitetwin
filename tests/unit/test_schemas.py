import pytest
from pydantic import ValidationError

from backend.app.schemas.common import ErrorResponse, Finding, Provenance


def test_finding_requires_valid_provenance_and_confidence_bounds() -> None:
    f = Finding(module="planner", claim="100 bags cement", provenance=Provenance.CALCULATED, confidence=0.85)
    assert f.provenance == "CALCULATED"
    assert len(f.id) > 0

    with pytest.raises(ValidationError):
        Finding(module="planner", claim="bad", provenance="GUESSED")  # type: ignore[arg-type]

    with pytest.raises(ValidationError):
        Finding(module="safety", claim="bad conf", provenance=Provenance.AI_PREDICTED, confidence=1.5)


def test_error_response_generates_request_id() -> None:
    err = ErrorResponse(error_code="INVALID_IMAGE", message="Unsupported format")
    assert err.error_code == "INVALID_IMAGE"
    assert len(err.request_id) > 0
