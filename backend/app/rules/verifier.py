import re

from backend.app.schemas.common import Finding, Provenance, WarningItem

_CALC_PATTERN = re.compile(
    r"(₹|\$|Rs\.?|\b\d+(?:\.\d+)?\s*(?:bags?|kg|sqft|sq\.?\s*ft|cft|inr|lakhs?|crores?)\b)",
    re.IGNORECASE,
)
_DECISION_PATTERN = re.compile(r"\b(NO-GO|CAUTION|GO)\b")


def verify_ai_finding(finding: Finding, forbid_calculated_numbers: bool = False) -> Finding:
    """Enforce deterministic guardrails on AI-produced Findings."""
    warnings = list(finding.warnings)
    provenance = finding.provenance

    if not finding.evidence:
        provenance = Provenance.UNCERTAIN
        warnings.append(
            WarningItem(
                code="UNGROUNDED_AI_CLAIM",
                message="No backing evidence provided; downgraded to UNCERTAIN.",
            )
        )

    if forbid_calculated_numbers and _CALC_PATTERN.search(finding.claim):
        provenance = Provenance.UNCERTAIN
        warnings.append(
            WarningItem(
                code="DISALLOWED_AI_CALCULATION",
                message="AI claim includes quantity or price numbers; use deterministic module.",
            )
        )

    return finding.model_copy(update={"provenance": provenance, "warnings": warnings})


def block_decision_override(ai_text: str, rule_decision: str) -> tuple[str, list[WarningItem]]:
    """Prevent AI commentary from contradicting deterministic GO/CAUTION/NO-GO rules."""
    mentioned = {m.upper() for m in _DECISION_PATTERN.findall(ai_text)}
    conflicts = mentioned - {rule_decision.upper()}
    if not conflicts:
        return rule_decision, []
    warning = WarningItem(
        code="AI_DECISION_OVERRIDE_BLOCKED",
        message=f"AI mentioned {sorted(conflicts)}; deterministic rule '{rule_decision}' kept.",
    )
    return rule_decision, [warning]
