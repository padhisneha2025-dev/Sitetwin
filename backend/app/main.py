from datetime import datetime, timezone

from fastapi import FastAPI

from backend.app.core.errors import register_exception_handlers

app = FastAPI(
    title="SiteTwin API",
    version="0.1.0",
    description="Evidence-grounded construction intelligence API",
)
register_exception_handlers(app)


@app.get("/health")
def health_check() -> dict[str, str]:
    """Return service liveness metadata for startup and UI checks."""
    return {
        "status": "ok",
        "service": "sitetwin-api",
        "version": app.version,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
