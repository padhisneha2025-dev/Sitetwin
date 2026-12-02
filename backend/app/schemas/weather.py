from typing import Literal

from pydantic import BaseModel, Field

from backend.app.schemas.common import DataSource, Finding


class WeatherRequest(BaseModel):
    location: str = Field(min_length=2, max_length=80)
    activity: Literal["concrete_pour", "crane_lift", "exterior_painting"] = "concrete_pour"


class WeatherObservation(BaseModel):
    resolved_location: str
    latitude: float
    longitude: float
    temperature_c: float
    wind_kmh: float
    rain_mm: float
    observed_at: str
    age_minutes: float


class WeatherResponse(BaseModel):
    activity: str
    decision: Literal["GO", "CAUTION", "NO-GO"]
    reasons: list[str]
    observation: WeatherObservation
    data_source: DataSource
    external_finding: Finding
    rule_finding: Finding
