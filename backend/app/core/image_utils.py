import cv2
import numpy as np

from backend.app.core.config import load_assumptions
from backend.app.core.errors import AppError

_PNG_MAGIC = b"\x89PNG\r\n\x1a\n"
_JPEG_MAGIC = b"\xff\xd8\xff"


def validate_and_decode_image(raw_bytes: bytes) -> tuple[str, np.ndarray]:
    """Validate uploaded image by magic bytes and byte size, then safely decode to BGR."""
    if not raw_bytes:
        raise AppError("EMPTY_IMAGE", "Uploaded image file is empty.", status_code=400)

    max_bytes = int(load_assumptions()["uploads"]["max_image_bytes"])
    if len(raw_bytes) > max_bytes:
        raise AppError("IMAGE_TOO_LARGE", f"Image exceeds {max_bytes} byte limit.", status_code=413)

    if raw_bytes.startswith(_PNG_MAGIC):
        mime = "image/png"
    elif raw_bytes.startswith(_JPEG_MAGIC):
        mime = "image/jpeg"
    else:
        raise AppError("UNSUPPORTED_IMAGE_TYPE", "Only valid PNG or JPEG image content is allowed.", status_code=400)

    buf = np.frombuffer(raw_bytes, dtype=np.uint8)
    decoded = cv2.imdecode(buf, cv2.IMREAD_COLOR)
    if decoded is None or decoded.size == 0:
        raise AppError("CORRUPT_IMAGE", "Image bytes could not be decoded.", status_code=400)
    return mime, decoded
