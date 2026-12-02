from fastapi import APIRouter, File, Query, UploadFile

from backend.app.db.ledger import list_findings
from backend.app.schemas.common import Finding
from backend.app.schemas.chat import ChatRequest, ChatResponse
from backend.app.schemas.crack import CrackResponse
from backend.app.schemas.daily import DailyAssistantRequest, DailyAssistantResponse
from backend.app.schemas.planner import PlannerRequest, PlannerResponse
from backend.app.schemas.safety import SafetyResponse
from backend.app.schemas.valuation import ValuationRequest, ValuationResponse
from backend.app.schemas.weather import WeatherRequest, WeatherResponse
from backend.app.services.chat_service import run_chat
from backend.app.services.crack_service import run_crack_observation
from backend.app.services.daily_service import run_daily_assistant
from backend.app.services.planner_service import run_planner
from backend.app.services.safety_service import run_safety_check
from backend.app.services.valuation_service import run_valuation
from backend.app.services.weather_service import run_weather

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


@router.post("/weather", response_model=WeatherResponse)
def post_weather(req: WeatherRequest) -> WeatherResponse:
    """Fetch Open-Meteo conditions and evaluate construction activity GO/CAUTION/NO-GO."""
    return run_weather(req)


@router.post("/crack", response_model=CrackResponse)
async def post_crack(file: UploadFile = File(...)) -> CrackResponse:
    """Detect candidate crack-like edge regions in an uploaded PNG/JPEG photo."""
    return run_crack_observation(await file.read())


@router.post("/safety", response_model=SafetyResponse)
async def post_safety(file: UploadFile = File(...)) -> SafetyResponse:
    """Run Gemini Vision safety screening on an uploaded PNG/JPEG photo."""
    return run_safety_check(await file.read())


@router.post("/daily-assistant", response_model=DailyAssistantResponse)
def post_daily_assistant(req: DailyAssistantRequest) -> DailyAssistantResponse:
    """Analyze task dependencies & resource shortages, plus optional AI briefing."""
    return run_daily_assistant(req)


@router.post("/chat", response_model=ChatResponse)
def post_chat(req: ChatRequest) -> ChatResponse:
    """Answer general construction questions using centralized Gemini with history trimming."""
    return run_chat(req)
