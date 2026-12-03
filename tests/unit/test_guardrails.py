from pathlib import Path
import re

_FORBIDDEN_TAILWIND = re.compile(r"\b(?:blue|indigo|violet|purple|sky)-\d{2,3}\b")
_FORBIDDEN_SECRETS = re.compile(r"(AIza[0-9A-Za-z\-_]{20,}|sk-[0-9A-Za-z]{20,})")
_HEX_PATTERN = re.compile(r"#([0-9a-fA-F]{6})\b")


def _is_blue_or_purple_hex(hex6: str) -> bool:
    r = int(hex6[0:2], 16)
    g = int(hex6[2:4], 16)
    b = int(hex6[4:6], 16)
    # Reject cool blue/indigo/purple tints where blue noticeably exceeds warm channels
    return b > r + 20 and b > g + 15


def test_frontend_has_no_blue_or_purple_colors() -> None:
    src_dir = Path("frontend/src")
    assert src_dir.exists()
    violations: list[str] = []
    for path in list(src_dir.rglob("*.tsx")) + list(src_dir.rglob("*.ts")) + list(src_dir.rglob("*.css")):
        text = path.read_text(encoding="utf-8")
        if _FORBIDDEN_TAILWIND.search(text):
            violations.append(f"{path}: forbidden blue/purple Tailwind class")
        for match in _HEX_PATTERN.finditer(text):
            if _is_blue_or_purple_hex(match.group(1)):
                violations.append(f"{path}: forbidden blue/purple hex #{match.group(1)}")
    assert violations == [], f"Color rule violations: {violations}"


def test_repo_contains_no_hardcoded_api_keys_or_rate_tables() -> None:
    violations: list[str] = []
    for root in (Path("backend/app"), Path("frontend/src")):
        for path in list(root.rglob("*.py")) + list(root.rglob("*.ts")) + list(root.rglob("*.tsx")):
            text = path.read_text(encoding="utf-8")
            if _FORBIDDEN_SECRETS.search(text):
                violations.append(f"{path}: potential API key literal")
            if '"rate_per_sqft": 7200' in text:
                violations.append(f"{path}: literal rate table outside data/")
    assert violations == [], f"Hardcoding/secret violations: {violations}"
