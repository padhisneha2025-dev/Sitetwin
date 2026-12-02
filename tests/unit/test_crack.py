import cv2
import numpy as np
import pytest

from backend.app.core.errors import AppError
from backend.app.core.image_utils import validate_and_decode_image
from backend.app.services.crack_service import detect_cracks

SAMPLE_CFG = {"clahe_clip_limit": 2.0, "canny_low": 50, "canny_high": 150, "min_area_px": 50.0}


def test_detect_cracks_blank_image_returns_zero_regions() -> None:
    blank = np.full((200, 200, 3), 200, dtype=np.uint8)
    annotated, regions = detect_cracks(blank, SAMPLE_CFG)
    assert annotated.shape == blank.shape
    assert regions == []


def test_detect_cracks_synthetic_dark_line_detects_region() -> None:
    img = np.full((200, 200, 3), 220, dtype=np.uint8)
    cv2.line(img, (20, 100), (180, 105), (20, 20, 20), thickness=3)
    annotated, regions = detect_cracks(img, SAMPLE_CFG)
    assert annotated.shape == img.shape
    assert len(regions) >= 1
    assert all(isinstance(r["x"], int) and r["area_px"] >= 50.0 for r in regions)


def test_image_validation_rejects_empty_and_fake_extension_text() -> None:
    with pytest.raises(AppError) as empty_err:
        validate_and_decode_image(b"")
    assert empty_err.value.error_code == "EMPTY_IMAGE"

    with pytest.raises(AppError) as bad_type:
        validate_and_decode_image(b"not actually a png image")
    assert bad_type.value.error_code == "UNSUPPORTED_IMAGE_TYPE"
