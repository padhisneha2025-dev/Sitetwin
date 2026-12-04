from pathlib import Path

from backend.app.db.database import init_db
from backend.app.db.ledger import list_findings, save_finding
from backend.app.schemas.common import Evidence, Finding, Provenance


def test_save_and_list_findings_round_trip(tmp_path: Path) -> None:
    db = tmp_path / "test.db"
    init_db(db)

    f1 = Finding(
        module="planner",
        claim="400 bags cement",
        provenance=Provenance.CALCULATED,
        evidence=[Evidence(source_type="formula", reference="assumptions.yaml", detail="1000 * 0.40")],
    )
    f2 = Finding(module="weather", claim="Rain caution", provenance=Provenance.EXTERNAL)
    save_finding(f1, db_path=db)
    save_finding(f2, db_path=db)

    all_rows = list_findings(db_path=db)
    assert len(all_rows) == 2
    planner_rows = list_findings(module="planner", db_path=db)
    assert len(planner_rows) == 1
    assert planner_rows[0].claim == "400 bags cement"
    assert planner_rows[0].evidence[0].source_type == "formula"


def test_init_db_enables_wal_mode(tmp_path: Path) -> None:
    from contextlib import closing
    from backend.app.db.database import get_connection

    db = tmp_path / "wal.db"
    init_db(db)
    with closing(get_connection(db)) as conn:
        mode = conn.execute("PRAGMA journal_mode").fetchone()[0]
    assert str(mode).lower() == "wal"
