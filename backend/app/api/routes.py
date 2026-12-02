from fastapi import APIRouter, Query

from backend.app.db.ledger import list_findings
from backend.app.schemas.common import Finding
from backend.app.schemas.planner import PlannerRequest, PlannerResponse
from backend.app.schemas.valuation import ValuationRequest, ValuationResponse
from backend.app.services.planner_service import run_planner
from backend.app.services.valuation_service import run_valuation

router = APIRouter(prefix="/api/v1", tags=["SiteTwin"])


@router.post("/planner", response_model=PlannerResponse)
def post_planner(req: PlannerRequest) -> PlannerResponse:
    """Compute preliminary material quantities and cost estimate."""
    return run_planner(req)


@router.get("/ledger", response_model=list[Finding])
def get_ledger(module: str | None = None, limit: int = Query(default=25, ge=1, le=200)) -> list[Finding]:
    """Return recent Evidence Ledger findings, optionally filtered by module."""
    return list_findings(module=module, limit=limit)


@router.post("/valuation", response_model=ValuationResponse)
def post_valuation(req: ValuationRequest) -> ValuationResponse:
    """Compute rate-table property valuation or return INSUFFICIENT_DATA."""
    return run_valuation(req)
