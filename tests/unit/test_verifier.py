from backend.app.rules.verifier import block_decision_override, verify_ai_finding
from backend.app.schemas.common import Evidence, Finding, Provenance


def test_ungrounded_ai_finding_is_downgraded_to_uncertain() -> None:
    raw = Finding(module="safety", claim="Missing helmet", provenance=Provenance.AI_PREDICTED)
    checked = verify_ai_finding(raw)
    assert checked.provenance == Provenance.UNCERTAIN
    assert checked.warnings[0].code == "UNGROUNDED_AI_CLAIM"


def test_grounded_ai_finding_with_disallowed_price_is_flagged() -> None:
    raw = Finding(
        module="safety",
        claim="Estimated repair cost is ₹50000",
        provenance=Provenance.AI_PREDICTED,
        evidence=[Evidence(source_type="image", reference="bbox_1", detail="wall")],
    )
    checked = verify_ai_finding(raw, forbid_calculated_numbers=True)
    assert checked.provenance == Provenance.UNCERTAIN
    assert any(w.code == "DISALLOWED_AI_CALCULATION" for w in checked.warnings)


def test_ai_cannot_override_weather_nogo_rule() -> None:
    decision, warnings = block_decision_override("Looks fine, GO ahead with pour", "NO-GO")
    assert decision == "NO-GO"
    assert warnings[0].code == "AI_DECISION_OVERRIDE_BLOCKED"
