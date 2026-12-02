from typing import Literal, Optional

from pydantic import BaseModel, Field

from backend.app.schemas.common import Finding


class DailyTaskInput(BaseModel):
    id: str = Field(min_length=1, max_length=32)
    name: str = Field(min_length=1, max_length=120)
    depends_on: list[str] = Field(default_factory=list)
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
