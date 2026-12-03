from pathlib import Path
from typing import Any

from backend.app.core.image_utils import validate_and_decode_image
from backend.app.db.ledger import save_finding
from backend.app.rules.verifier import verify_ai_finding
from backend.app.schemas.common import Evidence, Finding, Provenance, WarningItem
from backend.app.schemas.safety import SafetyAIOutput, SafetyResponse
from backend.app.services.ai_service import generate_structured

DISCLAIMER = "AI-assisted visual safety screening only — not a certified site safety inspection."

SAFETY_PROMPT = (
    "You are a construction site safety reviewer. Inspect the image strictly for visible PPE, "
    "fall-protection, housekeeping, or electrical hazards. Set image_clarity to 'unclear' if "
    "blurry, dark, or obstructed. For every observation, name the exact visible evidence_region "
    "in the photo (or leave empty if unsure). Do NOT invent costs, repair prices, or material quantities."
)


def build_safety_findings(ai_out: SafetyAIOutput) -> list[Finding]:
    """Convert SafetyAIOutput into Evidence-Ledger Findings guarded by Claim Verifier."""
    findings: list[Finding] = []
    for obs in ai_out.observations:
        region = obs.evidence_region.strip()
        evidence = (
            [Evidence(source_type="image_region", reference=region, detail=obs.hazard)]
            if region
            else []
        )
        unclear = ai_out.image_clarity == "unclear"
        provenance = Provenance.UNCERTAIN if unclear else Provenance.AI_PREDICTED
        warnings = (
            [WarningItem(code="UNCLEAR_IMAGE", message="Image clarity marked unclear; confidence withheld.")]
            if unclear
            else []
        )
        raw_finding = Finding(
            module="safety",
            claim=f"[{obs.severity.upper()}] {obs.hazard} — Action: {obs.recommended_action}",
            provenance=provenance,
            evidence=evidence,
            warnings=warnings,
        )
        findings.append(verify_ai_finding(raw_finding, forbid_calculated_numbers=True))
    return findings


def run_safety_check(
    raw_bytes: bytes,
    client: Any | None = None,
    db_path: Path | None = None,
    user_id: str | None = None,
    project_id: str | None = None,
) -> SafetyResponse:
    """Validate uploaded photo, invoke Gemini Vision, verify claims, and persist Findings."""
    mime, _decoded = validate_and_decode_image(raw_bytes)
    ai_out = generate_structured(
        SAFETY_PROMPT,
        SafetyAIOutput,
        image_bytes=raw_bytes,
        mime_type=mime,
        client=client,
    )
    findings = build_safety_findings(ai_out)
    for f in findings:
        save_finding(f, db_path=db_path, user_id=user_id, project_id=project_id)
    return SafetyResponse(
        image_clarity=ai_out.image_clarity,
        summary=ai_out.summary,
        observations=ai_out.observations,
        findings=findings,
        disclaimer=DISCLAIMER,
    )
