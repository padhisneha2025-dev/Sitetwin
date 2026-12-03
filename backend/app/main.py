from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from backend.app.api.auth_routes import auth_router
from backend.app.api.routes import router
from backend.app.api.workspace_routes import workspace_router
from backend.app.core.config import get_settings
from backend.app.core.errors import register_exception_handlers
from backend.app.db.database import init_db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Validate runtime security config and initialize SQLite tables before serving."""
    get_settings().effective_jwt_secret()
    init_db()
    yield


app = FastAPI(
    title="SiteTwin API",
    version="0.1.0",
    description="Evidence-grounded construction intelligence API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origin_list(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    """Attach baseline browser security headers on every response."""
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if request.url.path.startswith("/api/v1/auth"):
        response.headers["Cache-Control"] = "no-store"
    return response


register_exception_handlers(app)
app.include_router(auth_router)
app.include_router(workspace_router)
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


@app.get("/")
def root_info() -> dict[str, str]:
    """Direct visitors from API root to OpenAPI docs and health endpoint."""
    return {
        "service": "sitetwin-api",
        "message": "SiteTwin API is running. Visit /docs for Swagger UI or run the frontend UI.",
        "docs": "/docs",
        "health": "/health",
    }
