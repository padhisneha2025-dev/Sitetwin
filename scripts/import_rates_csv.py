"""CLI helper to import verified valuation rates from a CSV file into SiteTwin's SQLite DB."""
import sys
from pathlib import Path

from backend.app.db.database import init_db
from backend.app.services.rate_service import import_rates_from_csv


def main() -> int:
    if len(sys.argv) != 2:
        print("Usage: python scripts/import_rates_csv.py <path-to-rates.csv>")
        return 1
    csv_path = Path(sys.argv[1])
    if not csv_path.exists():
        print(f"CSV not found: {csv_path}")
        return 1
    init_db()
    result = import_rates_from_csv(csv_path.read_text(encoding="utf-8-sig"))
    print(f"Imported {result['imported_count']} rate(s): {', '.join(result['locations'])}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
