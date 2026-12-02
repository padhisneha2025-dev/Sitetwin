from pathlib import Path
from types import SimpleNamespace

import cv2
import numpy as np
import pytest

from backend.app.db.database import init_db
from backend.app.schemas.common import Provenance
from backend.app.schemas.safety import SafetyAIOutput, SafetyObservation
from backend.app.services.safety_service import build_safety_findings, run_safety_check


@pytest.mark.parametrize("image_clarity, evidence_region", [("unclear", "top-left scaffold"), ("clear", "")])
def test_build_safety_findings_downgrades_unclear_or_ungrounded(
    image_clarity: str, evidence_region: str
) -> None:
    ai_out = SafetyAIOutput(
        image_clarity=image_clarity,  # type: ignore[arg-type]
        summary="Potential PPE issue observed.",
        observations=[
            SafetyObservation(
                hazard="Worker missing hard hat",
                severity="high",
                evidence_region=evidence_region,
                recommended_action="Require hard hat before entering zone",
            )
        ],
    )
    findings = build_safety_findings(ai_out)
    assert len(findings) == 1
    assert findings[0].provenance == Provenance.UNCERTAIN


def test_run_safety_check_mocked_gemini_with_valid_png(tmp_path: Path) -> None:
    db = tmp_path / "safety.db"
    init_db(db)
    ok, png = cv2.imencode(".png", np.full((60, 60, 3), 180, dtype=np.uint8))
    assert ok

    payload = (
        '{"image_clarity":"clear","summary":"One PPE issue.",'
        '"observations":[{"hazard":"No helmet","severity":"high",'
        '"evidence_region":"center-right ladder","recommended_action":"Provide helmet"}]}'
    )
    fake_client = SimpleNamespace(models=SimpleNamespace(generate_content=lambda **_kw: SimpleNamespace(text=payload)))
    resp = run_safety_check(png.tobytes(), client=fake_client, db_path=db)
    assert resp.image_clarity == "clear"
    assert resp.findings[0].provenance == Provenance.AI_PREDICTED
