# Activity 2.1 — Safety Image Analysis

- **Objective:** Screen construction site photos for visible PPE/housekeeping hazards using multimodal AI guarded by deterministic claim verification.
- **Requirement:** Validate image uploads safely, enforce structured JSON output, cite visible image regions, and downgrade unclear/ungrounded claims to `UNCERTAIN`.
- **Implementation Approach:** Validated PNG/JPEG magic bytes and 5 MB limit in `image_utils.py`, invoked `ai_service.generate_structured` with `SafetyAIOutput`, and ran `build_safety_findings` + `verify_ai_finding(forbid_calculated_numbers=True)`.
- **Source Files:** `backend/app/schemas/safety.py`, `backend/app/services/safety_service.py`, `backend/app/core/image_utils.py`, `frontend/src/pages/VisionWorkspacePages.tsx` (`SafetyPage`)
- **Tests Performed:** `tests/unit/test_safety.py` (mocked Gemini) + `tests/api/test_remaining_apis.py` (mocked Gemini) + `frontend/src/pages/AllModules.test.tsx`.
- **Actual Verification Result:** All 3 unit tests + API test PASSED inside `51 passed in 1.89s`.
- **Evidence:** [safety_service.py](file:///c:/Users/padhi/Desktop/SiteTwin/backend/app/services/safety_service.py), [test_safety.py](file:///c:/Users/padhi/Desktop/SiteTwin/tests/unit/test_safety.py)
- **Limitations:** AI-assisted visual screening only — not a certified OSHA/IS safety inspection; automated suite uses mocked Gemini responses.
- **Repository Path:** `docs/smartbridge/activities/activity-2.1.md`
- **Completion Status:** Completed
