import base64
from pathlib import Path
from typing import Any

import cv2
import numpy as np

from backend.app.core.config import extract_numeric, load_assumptions
from backend.app.core.image_utils import validate_and_decode_image
from backend.app.db.ledger import save_finding
from backend.app.schemas.common import Evidence, Finding, Provenance, WarningItem
from backend.app.schemas.crack import CrackRegion, CrackResponse

DISCLAIMER = "Visual edge observation only — photos cannot establish structural safety; consult a structural engineer."


def detect_cracks(
    image_bgr: np.ndarray, cfg: dict[str, Any]
) -> tuple[np.ndarray, list[dict[str, Any]]]:
    """Run grayscale -> CLAHE -> Gaussian blur -> Canny -> dilate -> contour area filtering."""
    if image_bgr is None or image_bgr.size == 0:
        raise ValueError("image_bgr must be a non-empty NumPy array")

    clip_limit = extract_numeric(cfg["clahe_clip_limit"])
    tile_w, tile_h = (int(v) for v in cfg.get("clahe_tile_grid", [8, 8]))
    blur_w, blur_h = (int(v) for v in cfg.get("blur_kernel", [5, 5]))
    dil_w, dil_h = (int(v) for v in cfg.get("dilate_kernel", [3, 3]))
    canny_low = int(extract_numeric(cfg["canny_low"]))
    canny_high = int(extract_numeric(cfg["canny_high"]))
    min_area_px = extract_numeric(cfg["min_area_px"])

    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
    clahe = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=(tile_w, tile_h)).apply(gray)
    blurred = cv2.GaussianBlur(clahe, (blur_w, blur_h), 0)
    edges = cv2.Canny(blurred, canny_low, canny_high)
    dilated = cv2.dilate(edges, np.ones((dil_w, dil_h), dtype=np.uint8), iterations=1)
    contours, _ = cv2.findContours(dilated, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    annotated = image_bgr.copy()
    regions: list[dict[str, Any]] = []
    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area < min_area_px:
            continue
        x, y, w, h = cv2.boundingRect(cnt)
        cv2.rectangle(annotated, (x, y), (x + w, y + h), (0, 255, 0), 2)
        regions.append({"x": int(x), "y": int(y), "w": int(w), "h": int(h), "area_px": round(float(area), 2)})
    return annotated, regions


def run_crack_observation(
    raw_bytes: bytes, db_path: Path | None = None, user_id: str | None = None, project_id: str | None = None
) -> CrackResponse:
    """Validate uploaded photo, detect candidate edge regions, and log OBSERVED Finding."""
    _mime, image_bgr = validate_and_decode_image(raw_bytes)
    cfg = load_assumptions()["crack"]
    annotated, raw_regions = detect_cracks(image_bgr, cfg)
    ok, png_buf = cv2.imencode(".png", annotated)
    overlay_b64 = base64.b64encode(png_buf.tobytes()).decode("ascii") if ok else ""

    regions = [CrackRegion(**r) for r in raw_regions]
    finding = Finding(
        module="crack",
        claim=f"Detected {len(regions)} candidate crack-like edge region(s) in uploaded image.",
        provenance=Provenance.OBSERVED,
        evidence=[Evidence(source_type="opencv_contours", reference="crack_pipeline_v1", detail=f"regions={len(regions)}")],
        warnings=[WarningItem(code="ENGINEER_INSPECTION_REQUIRED", message=DISCLAIMER)],
    )
    save_finding(finding, db_path=db_path, user_id=user_id, project_id=project_id)
    return CrackResponse(
        region_count=len(regions), regions=regions, overlay_png_base64=overlay_b64,
        disclaimer=DISCLAIMER, finding=finding,
    )
