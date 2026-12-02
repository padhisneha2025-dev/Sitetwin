# Activity 2.2 — Crack Detection Logic

- **Objective:** Highlight candidate surface crack-like regions from uploaded photos using classical OpenCV processing.
- **Requirement:** Validate uploaded image bytes, run deterministic preprocessing & contour filtering, generate an annotated overlay, and warn that photos cannot establish structural safety.
- **Implementation Approach:** Grayscale -> CLAHE (`clipLimit=2.0`) -> Gaussian blur `(5,5)` -> Canny edge detection -> `3x3` dilation -> external contour extraction filtered by `min_area_px` from `assumptions.yaml`.
- **Source Files:** `backend/app/schemas/crack.py`, `backend/app/services/crack_service.py`, `backend/app/core/image_utils.py`, `frontend/views/crack_view.py`
- **Tests Performed:** `tests/unit/test_crack.py` (3 tests: blank image, synthetic line, invalid bytes) + `tests/api/test_crack_api.py` (valid PNG + fake `.png` upload).
- **Actual Verification Result:** All 4 tests PASSED (`51 passed in 1.89s`); median endpoint latency `18.62 ms`.
- **Evidence:** [crack_service.py](file:///c:/Users/padhi/Desktop/SiteTwin/backend/app/services/crack_service.py), [test_crack.py](file:///c:/Users/padhi/Desktop/SiteTwin/tests/unit/test_crack.py)
- **Limitations:** Classical edge/contour heuristic sensitive to lighting/shadows; cannot measure crack depth or structural safety; requires structural engineer inspection.
- **Repository Path:** `docs/smartbridge/activities/activity-2.2.md`
- **Completion Status:** Completed
