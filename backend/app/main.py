from contextlib import asynccontextmanager
from datetime import datetime, timezone
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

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


def _frontend_dist_dir() -> Path | None:
    """Return built SPA directory only when single-origin serving is enabled and index exists."""
    explicit_dist = os.getenv("FRONTEND_DIST", "").strip()
    serve_flag = os.getenv("SERVE_FRONTEND", "").strip().lower() in {"1", "true", "yes"}
    is_prod = get_settings().app_env.lower() == "production"
    if not (explicit_dist or serve_flag or is_prod):
        return None
    dist = Path(explicit_dist or "frontend/dist").resolve()
    return dist if (dist / "index.html").is_file() else None


@app.get("/", response_model=None)
def root_info() -> FileResponse | dict[str, str]:
    """Serve built SPA at root in single-origin deployments, or API metadata in dev."""
    dist = _frontend_dist_dir()
    if dist is not None:
        return FileResponse(dist / "index.html")
    return {
        "service": "sitetwin-api",
        "message": "SiteTwin API is running. Visit /docs for Swagger UI or run the frontend UI.",
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/{full_path:path}", include_in_schema=False, response_model=None)
def spa_fallback(full_path: str) -> FileResponse:
    """Serve static frontend assets or SPA index.html for client-side routes."""
    if full_path.startswith(("api/", "docs", "redoc", "openapi.json", "health")):
        raise HTTPException(status_code=404, detail="Not found")
    dist = _frontend_dist_dir()
    if dist is None:
        raise HTTPException(status_code=404, detail="Not found")
    candidate = (dist / full_path).resolve()
    if full_path and candidate.is_relative_to(dist) and candidate.is_file():
        return FileResponse(candidate)
    return FileResponse(dist / "index.html")
