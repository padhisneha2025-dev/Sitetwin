from fastapi import APIRouter, Depends, File, Query, UploadFile

from backend.app.api.deps import require_role
from backend.app.db.ledger import list_findings
from backend.app.schemas.auth import UserPublic
from backend.app.schemas.chat import ChatRequest, ChatResponse
from backend.app.schemas.common import Finding
from backend.app.schemas.crack import CrackResponse
from backend.app.schemas.daily import DailyAssistantRequest, DailyAssistantResponse
from backend.app.schemas.planner import PlannerRequest, PlannerResponse
from backend.app.schemas.safety import SafetyResponse
from backend.app.schemas.valuation import ValuationRequest, ValuationResponse
from backend.app.schemas.weather import WeatherRequest, WeatherResponse
from backend.app.services.auth_service import assert_project_member
from backend.app.services.chat_service import run_chat
from backend.app.services.crack_service import run_crack_observation
from backend.app.services.daily_service import run_daily_assistant
from backend.app.services.planner_service import run_planner
from backend.app.services.safety_service import run_safety_check
from backend.app.services.valuation_service import run_valuation
from backend.app.services.weather_service import run_weather

router = APIRouter(prefix="/api/v1", tags=["SiteTwin"])


def _check_project(project_id: str | None, user: UserPublic) -> str | None:
    if project_id:
        assert_project_member(project_id, user)
    return project_id


@router.post("/planner", response_model=PlannerResponse)
def post_planner(
    req: PlannerRequest,
    project_id: str | None = Query(default=None),
    user: UserPublic = Depends(require_role("admin", "site_manager")),
) -> PlannerResponse:
    """Compute preliminary material quantities and cost estimate."""
    return run_planner(req, user_id=user.id, project_id=_check_project(project_id, user))


@router.get("/ledger", response_model=list[Finding])
def get_ledger(
    module: str | None = None,
    project_id: str | None = None,
    limit: int = Query(default=25, ge=1, le=200),
    user: UserPublic = Depends(require_role("admin", "site_manager", "viewer")),
) -> list[Finding]:
    """Return Evidence Ledger findings scoped to the current user/project."""
    _check_project(project_id, user)
    owner_filter = None if (user.role == "admin" or project_id) else user.id
    return list_findings(module=module, limit=limit, user_id=owner_filter, project_id=project_id)


@router.post("/valuation", response_model=ValuationResponse)
def post_valuation(
    req: ValuationRequest,
    project_id: str | None = Query(default=None),
    user: UserPublic = Depends(require_role("admin", "site_manager")),
) -> ValuationResponse:
    """Compute rate-table property valuation or return INSUFFICIENT_DATA."""
    return run_valuation(req, user_id=user.id, project_id=_check_project(project_id, user))


@router.post("/weather", response_model=WeatherResponse)
def post_weather(
    req: WeatherRequest,
    project_id: str | None = Query(default=None),
    user: UserPublic = Depends(require_role("admin", "site_manager")),
) -> WeatherResponse:
    """Fetch Open-Meteo conditions and evaluate construction activity GO/CAUTION/NO-GO."""
    return run_weather(req, user_id=user.id, project_id=_check_project(project_id, user))


@router.post("/crack", response_model=CrackResponse)
async def post_crack(
    file: UploadFile = File(...),
    project_id: str | None = Query(default=None),
    user: UserPublic = Depends(require_role("admin", "site_manager")),
) -> CrackResponse:
    """Detect candidate crack-like edge regions in an uploaded PNG/JPEG photo."""
    return run_crack_observation(await file.read(), user_id=user.id, project_id=_check_project(project_id, user))


@router.post("/safety", response_model=SafetyResponse)
async def post_safety(
    file: UploadFile = File(...),
    project_id: str | None = Query(default=None),
    user: UserPublic = Depends(require_role("admin", "site_manager")),
) -> SafetyResponse:
    """Run Gemini Vision safety screening on an uploaded PNG/JPEG photo."""
    return run_safety_check(await file.read(), user_id=user.id, project_id=_check_project(project_id, user))


@router.post("/daily-assistant", response_model=DailyAssistantResponse)
def post_daily_assistant(
    req: DailyAssistantRequest,
    project_id: str | None = Query(default=None),
    user: UserPublic = Depends(require_role("admin", "site_manager")),
) -> DailyAssistantResponse:
    """Analyze task dependencies & resource shortages, plus optional AI briefing."""
    return run_daily_assistant(req, user_id=user.id, project_id=_check_project(project_id, user))


@router.post("/chat", response_model=ChatResponse)
def post_chat(
    req: ChatRequest,
    project_id: str | None = Query(default=None),
    user: UserPublic = Depends(require_role("admin", "site_manager")),
) -> ChatResponse:
    """Answer general construction questions using centralized Gemini with history trimming."""
    return run_chat(req, user_id=user.id, project_id=_check_project(project_id, user))
