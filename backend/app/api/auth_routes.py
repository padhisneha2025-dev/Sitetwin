from contextlib import closing
from fastapi import APIRouter, Cookie, Depends, Response

from backend.app.api.deps import get_current_user, require_role
from backend.app.core.config import get_settings, load_assumptions
from backend.app.db.database import get_connection
from backend.app.schemas.auth import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    ProjectCreateRequest,
    ProjectOut,
    RegisterRequest,
    TokenResponse,
    UserPublic,
)
from backend.app.services.auth_service import (
    assert_project_member,
    authenticate_user,
    change_user_password,
    create_project,
    list_user_projects,
    register_user,
    revoke_refresh_token,
    rotate_refresh_token,
)

auth_router = APIRouter(prefix="/api/v1", tags=["Auth & Projects"])
_COOKIE_NAME = "sitetwin_refresh"


def _set_refresh_cookie(response: Response, raw_refresh: str) -> None:
    cfg = load_assumptions()["auth"]
    is_prod = get_settings().app_env.lower() == "production"
    response.set_cookie(
        key=_COOKIE_NAME,
        value=raw_refresh,
        httponly=True,
        samesite="lax",
        secure=is_prod,
        max_age=int(cfg["refresh_token_days"]) * 86400,
        path="/api/v1/auth",
    )


@auth_router.post("/auth/register", response_model=UserPublic, status_code=201)
def post_register(req: RegisterRequest) -> UserPublic:
    """Register a new standard site_manager account."""
    return register_user(req.email, req.password, req.full_name, role="site_manager")


@auth_router.post("/auth/login", response_model=TokenResponse)
def post_login(req: LoginRequest, response: Response) -> TokenResponse:
    """Authenticate credentials with lockout protection and issue JWT + httpOnly refresh cookie."""
    user, access, raw_refresh, exp_sec = authenticate_user(req.email, req.password)
    _set_refresh_cookie(response, raw_refresh)
    return TokenResponse(access_token=access, expires_in_seconds=exp_sec, user=user)


@auth_router.post("/auth/refresh", response_model=TokenResponse)
def post_refresh(
    response: Response, sitetwin_refresh: str | None = Cookie(default=None)
) -> TokenResponse:
    """Rotate refresh cookie and issue a fresh short-lived access JWT."""
    user, access, new_refresh, exp_sec = rotate_refresh_token(sitetwin_refresh or "")
    _set_refresh_cookie(response, new_refresh)
    return TokenResponse(access_token=access, expires_in_seconds=exp_sec, user=user)


@auth_router.post("/auth/logout")
def post_logout(
    response: Response, sitetwin_refresh: str | None = Cookie(default=None)
) -> dict[str, str]:
    """Revoke current refresh token and clear cookie."""
    revoke_refresh_token(sitetwin_refresh)
    response.delete_cookie(key=_COOKIE_NAME, path="/api/v1/auth")
    return {"status": "logged_out"}


@auth_router.get("/auth/me", response_model=UserPublic)
def get_me(user: UserPublic = Depends(get_current_user)) -> UserPublic:
    """Return currently authenticated user profile."""
    return user


@auth_router.post("/auth/change-password")
def post_change_password(
    req: ChangePasswordRequest,
    response: Response,
    user: UserPublic = Depends(get_current_user),
) -> dict[str, str]:
    """Change authenticated user's password and revoke all active refresh sessions."""
    change_user_password(user.id, req.current_password, req.new_password)
    response.delete_cookie(key=_COOKIE_NAME, path="/api/v1/auth")
    return {"status": "password_updated"}


@auth_router.post("/auth/forgot-password")
def post_forgot_password(_req: ForgotPasswordRequest) -> dict[str, str]:
    """Return honest configuration status without enumerating accounts."""
    return {
        "status": "not_configured",
        "message": "Email password-reset delivery is not configured on this server. Contact an administrator.",
    }


@auth_router.get("/auth/google/status")
def get_google_oauth_status() -> dict[str, bool]:
    """Report truthfully whether Google OAuth credentials are configured."""
    s = get_settings()
    return {"configured": bool(s.google_client_id.strip() and s.google_client_secret.strip())}


@auth_router.get("/projects", response_model=list[ProjectOut])
def get_projects(user: UserPublic = Depends(get_current_user)) -> list[ProjectOut]:
    """List only projects the current user owns or is a member of."""
    return list_user_projects(user.id)


@auth_router.post("/projects", response_model=ProjectOut, status_code=201)
def post_project(
    req: ProjectCreateRequest,
    user: UserPublic = Depends(require_role("admin", "site_manager")),
) -> ProjectOut:
    """Create a new construction project owned by the authenticated user."""
    return create_project(user, req.name, req.location, req.stage)


@auth_router.get("/projects/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: str, user: UserPublic = Depends(get_current_user)
) -> ProjectOut:
    """Return project details only if user is a member or admin."""
    return assert_project_member(project_id, user)


@auth_router.get("/meta/options")
def get_meta_options(_user: UserPublic = Depends(get_current_user)) -> dict[str, object]:
    """Serve frontend dropdown options and defaults from config/assumptions.yaml and SQLite."""
    cfg = load_assumptions()
    with closing(get_connection()) as conn:
        locations = [r["location"] for r in conn.execute("SELECT location FROM valuation_rates ORDER BY location").fetchall()]
    return {
        "quality_tiers": list(cfg["planner"]["base_cost_per_sqft_inr"].keys()),
        "building_types": list(cfg["planner"]["building_types"]),
        "planner_defaults": dict(cfg["planner"]["defaults"]),
        "weather_activities": list(cfg["weather"]["activities"].keys()),
        "valuation_locations": locations,
        "roles": list(cfg["auth"]["roles"]),
        "gantt_horizon_days": int(cfg["gantt"]["default_horizon_days"]),
        "custom_rate_limits": dict(cfg["valuation"].get("custom_rate_limits", {"min": 100, "max": 1000000})),
        "formatting": dict(cfg.get("formatting", {"locale": "en-IN", "currency": "INR", "maximum_fraction_digits": 2})),
        "config_version": cfg["config_version"],
    }
