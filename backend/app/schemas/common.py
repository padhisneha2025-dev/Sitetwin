from datetime import datetime, timezone
from enum import Enum
from typing import Literal, Optional
from uuid import uuid4

from pydantic import BaseModel, Field


def utc_now_iso() -> str:
    """Return current UTC timestamp in ISO-8601 format."""
    return datetime.now(timezone.utc).isoformat()


class Provenance(str, Enum):
    """Mandatory epistemic tag for every SiteTwin claim."""

    OBSERVED = "OBSERVED"
    AI_PREDICTED = "AI_PREDICTED"
    CALCULATED = "CALCULATED"
    EXTERNAL = "EXTERNAL"
    UNCERTAIN = "UNCERTAIN"


class Evidence(BaseModel):
    source_type: str
    reference: str
    detail: str
    timestamp: str = Field(default_factory=utc_now_iso)


class Assumption(BaseModel):
    id: str
    value: float | str
    unit: str
    description: str
    source: str
    version: str


class WarningItem(BaseModel):
    code: str
    message: str
    severity: str = "warning"


class DataSource(BaseModel):
    name: str
    is_demo: bool = False
    rate_status: Literal["verified", "user_supplied", "demo"] = "verified"
    effective_date: str
    retrieved_at: str = Field(default_factory=utc_now_iso)


class Finding(BaseModel):
    """Single evidence-grounded claim emitted by any SiteTwin module."""

    id: str = Field(default_factory=lambda: str(uuid4()))
    module: str
    claim: str
    provenance: Provenance
    evidence: list[Evidence] = Field(default_factory=list)
    assumptions_used: list[Assumption] = Field(default_factory=list)
    confidence: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    amount_value: Optional[float] = None
    amount_unit: Optional[str] = None
    warnings: list[WarningItem] = Field(default_factory=list)


class ErrorResponse(BaseModel):
    """Uniform API error contract returned on validation or upstream failures."""

    error_code: str
    message: str
    detail: Optional[str] = None
    request_id: str = Field(default_factory=lambda: str(uuid4()))
