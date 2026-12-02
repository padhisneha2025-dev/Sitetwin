from typing import Literal, Optional

from pydantic import BaseModel, Field

from backend.app.schemas.common import DataSource, Finding


class ValuationRequest(BaseModel):
    location: str = Field(min_length=2, max_length=80)
    area_sqft: float = Field(gt=0, le=100000, allow_inf_nan=False)
    age_years: int = Field(default=0, ge=0, le=150)


class ValuationResponse(BaseModel):
    status: Literal["ESTIMATED", "INSUFFICIENT_DATA"]
    location: str
    rate_per_sqft: Optional[float] = None
    age_factor: Optional[float] = None
    low_value: Optional[float] = None
    mid_value: Optional[float] = None
    high_value: Optional[float] = None
    data_source: Optional[DataSource] = None
    disclaimer: str
    finding: Finding
