from typing import Literal, Optional

from pydantic import BaseModel, Field

from backend.app.schemas.common import Finding


class DailyTaskInput(BaseModel):
    id: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=120)
    depends_on: list[str] = Field(default_factory=list)
    start_day: int = Field(default=0, ge=0, le=365)
    duration_days: int = Field(default=1, ge=1, le=365)
    required_resources: dict[str, int] = Field(default_factory=dict)


class DailyAssistantRequest(BaseModel):
    tasks: list[DailyTaskInput] = Field(min_length=1, max_length=50)
    completed_ids: list[str] = Field(default_factory=list)
    available_resources: dict[str, int] = Field(default_factory=dict)
    include_ai_summary: bool = True


class TaskStatusDetail(BaseModel):
    id: str
    name: str
    status: Literal["ready", "blocked"]
    missing_deps: list[str]
    shortages: dict[str, int]


class DailyAssistantResponse(BaseModel):
    ready_tasks: list[str]
    blocked_tasks: list[str]
    task_details: list[TaskStatusDetail]
    ai_summary: Optional[str] = None
    rule_finding: Finding
    summary_finding: Optional[Finding] = None
