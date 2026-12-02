from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI

from backend.app.api.routes import router
from backend.app.core.errors import register_exception_handlers
from backend.app.db.database import init_db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Ensure SQLite tables exist before serving requests."""
    init_db()
    yield


app = FastAPI(
    title="SiteTwin API",
    version="0.1.0",
    description="Evidence-grounded construction intelligence API",
    lifespan=lifespan,
)
register_exception_handlers(app)
app.include_router(router)


@app.get("/health")
def health_check() -> dict[str, str]:
    """Return service liveness metadata for startup and UI checks."""
    return {
        "status": "ok",
        "service": "sitetwin-api",
        "version": app.version,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
