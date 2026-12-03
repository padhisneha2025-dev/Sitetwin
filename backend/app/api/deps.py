from contextlib import closing
from typing import Callable

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from backend.app.core.config import get_settings
from backend.app.core.errors import AppError
from backend.app.core.security import decode_access_token
from backend.app.db.database import get_connection
from backend.app.schemas.auth import UserPublic
from backend.app.services.auth_service import row_to_user

_bearer = HTTPBearer(auto_error=False)


def get_current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> UserPublic:
    """Authenticate Bearer JWT and return active UserPublic from SQLite."""
    if not creds or not creds.credentials:
        raise AppError("AUTH_REQUIRED", "Authentication required.", 401)
    try:
        claims = decode_access_token(creds.credentials, get_settings().effective_jwt_secret())
    except ValueError as exc:
        raise AppError("INVALID_TOKEN", str(exc), 401) from exc

    with closing(get_connection()) as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE id = ? AND is_active = 1", (claims["sub"],)
        ).fetchone()
    if not row:
        raise AppError("INVALID_TOKEN", "User account not found or inactive.", 401)
    return row_to_user(row)


def require_role(*allowed_roles: str) -> Callable[[UserPublic], UserPublic]:
    """Dependency factory enforcing least-privilege RBAC on endpoints."""

    def _checker(user: UserPublic = Depends(get_current_user)) -> UserPublic:
        if allowed_roles and user.role not in allowed_roles:
            raise AppError("FORBIDDEN", f"Role '{user.role}' is not permitted for this action.", 403)
        return user

    return _checker
