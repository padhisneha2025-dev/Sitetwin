"""Build a clean SmartBridge submission ZIP excluding secrets, DB files, and caches."""
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "dist_submission"
OUT_ZIP = OUT_DIR / "SiteTwin_Submission.zip"

INCLUDE_TOP = {
    "backend",
    "config",
    "data",
    "docs",
    "frontend",
    "legacy",
    "scripts",
    "tests",
    "Dockerfile",
    ".dockerignore",
    "render.yaml",
    "railway.toml",
    ".env.example",
    ".gitignore",
    ".github",
    "LICENSE",
    "README.md",
    "agent.md",
    "instructions.md",
    "pytest.ini",
    "requirements.txt",
}

EXCLUDE_PARTS = {
    ".env",
    ".venv",
    "venv",
    "__pycache__",
    ".pytest_cache",
    "node_modules",
    "dist",
    "dist_submission",
    ".git",
}


def should_include(path: Path) -> bool:
    rel = path.relative_to(ROOT)
    if rel.parts[0] not in INCLUDE_TOP:
        return False
    if any(part in EXCLUDE_PARTS for part in rel.parts):
        return False
    if path.suffix in {".db", ".db-wal", ".db-shm", ".sqlite", ".pyc", ".log"}:
        return False
    if "uploads" in rel.parts and rel.parts[0] == "data":
        return False
    return True


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    count = 0
    with zipfile.ZipFile(OUT_ZIP, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for p in sorted(ROOT.rglob("*")):
            if p.is_file() and should_include(p):
                zf.write(p, p.relative_to(ROOT))
                count += 1
    print(f"Created {OUT_ZIP} with {count} clean files.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
