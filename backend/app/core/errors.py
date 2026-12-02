from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from backend.app.schemas.common import ErrorResponse


class AppError(Exception):
    """Domain exception mapped cleanly to ErrorResponse JSON."""

    def __init__(
        self,
        error_code: str,
        message: str,
        status_code: int = 400,
        detail: str | None = None,
    ) -> None:
        super().__init__(message)
        self.error_code = error_code
        self.message = message
        self.status_code = status_code
        self.detail = detail


def register_exception_handlers(app: FastAPI) -> None:
    """Attach global AppError handler to FastAPI instance."""

    @app.exception_handler(AppError)
    async def handle_app_error(_request: Request, exc: AppError) -> JSONResponse:
        payload = ErrorResponse(
            error_code=exc.error_code,
            message=exc.message,
            detail=exc.detail,
        )
        return JSONResponse(status_code=exc.status_code, content=payload.model_dump())
