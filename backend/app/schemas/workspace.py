from typing import Optional

from pydantic import BaseModel, Field

from backend.app.schemas.common import Finding


class ProjectTaskCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    start_day: int = Field(ge=0, le=365)
    duration_days: int = Field(ge=1, le=180)
    percent_complete: int = Field(default=0, ge=0, le=100)
    depends_on: list[str] = Field(default_factory=list)
    required_resources: dict[str, int] = Field(default_factory=dict)


class ProjectTaskUpdate(BaseModel):
    start_day: Optional[int] = Field(default=None, ge=0, le=365)
    duration_days: Optional[int] = Field(default=None, ge=1, le=180)
    percent_complete: Optional[int] = Field(default=None, ge=0, le=100)


class ProjectTaskOut(BaseModel):
    id: str
    project_id: str
    name: str
    start_day: int
    duration_days: int
    percent_complete: int
    depends_on: list[str]
    required_resources: dict[str, int]
    conflicts: list[str]
    updated_at: str


class ProjectSummaryOut(BaseModel):
    project_id: str
    findings_count: int
    uncertain_count: int
    task_count: int
    avg_task_progress: Optional[float] = None
    conflict_count: int
    latest_plan_claim: Optional[str] = None
    latest_weather_claim: Optional[str] = None
    recent_findings: list[Finding]


class RateUpsertRequest(BaseModel):
    location: str = Field(min_length=2, max_length=80)
    rate_per_sqft: float = Field(gt=0, le=1000000, allow_inf_nan=False)
    currency: str = Field(default="INR", min_length=3, max_length=6)
    source: str = Field(min_length=3, max_length=120)
    effective_date: str = Field(min_length=8, max_length=20)
    is_demo: bool = False


class RoleUpdateRequest(BaseModel):
    role: str = Field(min_length=3, max_length=30)
