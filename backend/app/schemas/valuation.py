from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from backend.app.schemas.common import DataSource, Finding


class ValuationRequest(BaseModel):
    location: str = Field(min_length=2, max_length=80)
    area_sqft: float = Field(gt=0, le=100000, allow_inf_nan=False)
    age_years: int = Field(default=0, ge=0, le=150)
    custom_rate_per_sqft: Optional[float] = Field(default=None, gt=0, le=1000000, allow_inf_nan=False)
    custom_rate_source: Optional[str] = Field(default=None, min_length=3, max_length=120)

    @model_validator(mode="after")
    def validate_custom_pair(self) -> "ValuationRequest":
        if self.custom_rate_per_sqft is not None and not (self.custom_rate_source or "").strip():
            raise ValueError("custom_rate_source is required when custom_rate_per_sqft is provided")
        return self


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
