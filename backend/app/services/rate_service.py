from contextlib import closing
import csv
from datetime import date
import io
import math
from pathlib import Path
from typing import Any

from backend.app.core.errors import AppError
from backend.app.db.database import get_connection
from backend.app.services.auth_service import record_audit

REQUIRED_CSV_COLUMNS = ("location", "rate_per_sqft", "currency", "source", "effective_date", "is_demo")


def _parse_bool_flag(raw: str) -> int:
    norm = raw.strip().lower()
    if norm in {"1", "true", "yes"}:
        return 1
    if norm in {"0", "false", "no", ""}:
        return 0
    raise ValueError(f"Invalid is_demo value: {raw!r}")


def upsert_valuation_rate(
    location: str,
    rate_per_sqft: float,
    currency: str,
    source: str,
    effective_date: str,
    is_demo: bool,
    db_path: Path | None = None,
    actor_user_id: str | None = None,
) -> dict[str, Any]:
    """Insert or replace a regional valuation rate row in SQLite."""
    clean_loc = location.strip()
    clean_src = source.strip()
    clean_curr = currency.strip().upper() or "INR"
    if len(clean_loc) < 2 or len(clean_src) < 3:
        raise AppError("INVALID_RATE", "Location and source must be provided.", 422)
    if not math.isfinite(rate_per_sqft) or rate_per_sqft <= 0:
        raise AppError("INVALID_RATE", "rate_per_sqft must be a positive number.", 422)
    try:
        date.fromisoformat(effective_date.strip())
    except ValueError as exc:
        raise AppError("INVALID_RATE", "effective_date must use YYYY-MM-DD format.", 422) from exc

    with closing(get_connection(db_path)) as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO valuation_rates
            (location, rate_per_sqft, currency, source, effective_date, is_demo)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (clean_loc, float(rate_per_sqft), clean_curr, clean_src, effective_date.strip(), int(is_demo)),
        )
        conn.commit()
    if actor_user_id:
        record_audit(actor_user_id, "RATE_UPSERT", f"rate:{clean_loc}", f"{rate_per_sqft} {clean_curr} ({clean_src})", db_path=db_path)
    return {"status": "saved", "location": clean_loc}


def import_rates_from_csv(
    csv_text: str,
    db_path: Path | None = None,
    actor_user_id: str | None = None,
) -> dict[str, Any]:
    """Validate and upsert regional valuation rates from CSV text."""
    reader = csv.DictReader(io.StringIO(csv_text.strip()))
    if not reader.fieldnames:
        raise AppError("INVALID_CSV", "CSV file is empty or missing a header row.", 422)
    missing = [c for c in REQUIRED_CSV_COLUMNS if c not in reader.fieldnames]
    if missing:
        raise AppError("INVALID_CSV", f"Missing required CSV column(s): {', '.join(missing)}", 422)

    parsed_rows: list[tuple[str, float, str, str, str, int]] = []
    for line_no, row in enumerate(reader, start=2):
        loc = (row.get("location") or "").strip()
        src = (row.get("source") or "").strip()
        curr = (row.get("currency") or "INR").strip().upper()
        eff = (row.get("effective_date") or "").strip()
        try:
            rate = float((row.get("rate_per_sqft") or "").strip())
            if not math.isfinite(rate) or rate <= 0:
                raise ValueError("rate_per_sqft must be > 0")
            if len(loc) < 2 or len(src) < 3:
                raise ValueError("location and source are required")
            date.fromisoformat(eff)
            demo_flag = _parse_bool_flag(row.get("is_demo") or "0")
        except ValueError as exc:
            raise AppError("INVALID_CSV", f"Invalid CSV row {line_no}: {exc}", 422) from exc
        parsed_rows.append((loc, rate, curr, src, eff, demo_flag))

    if not parsed_rows:
        raise AppError("INVALID_CSV", "CSV contains no data rows.", 422)

    with closing(get_connection(db_path)) as conn:
        conn.executemany(
            """
            INSERT OR REPLACE INTO valuation_rates
            (location, rate_per_sqft, currency, source, effective_date, is_demo)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            parsed_rows,
        )
        conn.commit()
    if actor_user_id:
        record_audit(actor_user_id, "RATE_CSV_IMPORT", "valuation_rates", f"imported={len(parsed_rows)}", db_path=db_path)
    return {"status": "imported", "imported_count": len(parsed_rows), "locations": [r[0] for r in parsed_rows]}
