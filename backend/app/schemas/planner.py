from typing import Literal

from pydantic import BaseModel, Field

from backend.app.schemas.common import Finding


class PlannerRequest(BaseModel):
    area_sqft: float = Field(gt=0, le=100000, allow_inf_nan=False)
    floors: int = Field(ge=1, le=50)
    quality_tier: Literal["economy", "standard", "premium"] = "standard"
    building_type: str = Field(default="residential", min_length=2, max_length=50)


class PlannerResponse(BaseModel):
    total_built_up_sqft: float
    cement_bags: float
    steel_kg: float
    sand_cft: float
    aggregate_cft: float
    estimated_cost_inr: float
    disclaimer: str
    finding: Finding
