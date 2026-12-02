from pydantic import BaseModel

from backend.app.schemas.common import Finding


class CrackRegion(BaseModel):
    x: int
    y: int
    w: int
    h: int
    area_px: float


class CrackResponse(BaseModel):
    region_count: int
    regions: list[CrackRegion]
    overlay_png_base64: str
    disclaimer: str
    finding: Finding
