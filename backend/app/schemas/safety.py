from typing import Literal

from pydantic import BaseModel, Field

from backend.app.schemas.common import Finding


class SafetyObservation(BaseModel):
    hazard: str
    severity: Literal["low", "medium", "high"]
    evidence_region: str
    recommended_action: str


class SafetyAIOutput(BaseModel):
    image_clarity: Literal["clear", "partially_obscured", "unclear"]
    summary: str
    observations: list[SafetyObservation] = Field(default_factory=list)


class SafetyResponse(BaseModel):
    image_clarity: Literal["clear", "partially_obscured", "unclear"]
    summary: str
    observations: list[SafetyObservation]
    findings: list[Finding]
    disclaimer: str
