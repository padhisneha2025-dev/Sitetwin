from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from uuid import uuid4

from backend.app.core.config import get_settings, load_assumptions
from backend.app.core.errors import AppError
from backend.app.core.security import (
    create_access_token,
    generate_refresh_token,
    hash_password,
    hash_token,
    verify_password,
)
from backend.app.db.database import get_connection
from backend.app.schemas.auth import ProjectOut, UserPublic
from backend.app.schemas.common import utc_now_iso


def record_audit(
    actor_user_id: str | None, action: str, target: str, detail: str = "", db_path: Path | None = None
) -> None:
    """Append an immutable entry to audit_log."""
    with closing(get_connection(db_path)) as conn:
        conn.execute(
            "INSERT INTO audit_log (id, actor_user_id, action, target, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (str(uuid4()), actor_user_id, action, target, detail, utc_now_iso()),
        )
        conn.commit()


def row_to_user(row: Any) -> UserPublic:
    return UserPublic(
        id=row["id"],
        email=row["email"],
        full_name=row["full_name"],
        role=row["role"],
        is_active=bool(row["is_active"]),
        created_at=row["created_at"],
    )


def register_user(
    email: str, password: str, full_name: str, role: str = "site_manager", db_path: Path | None = None
) -> UserPublic:
    """Register a user with scrypt password hash; rejects duplicate emails."""
    auth_cfg = load_assumptions()["auth"]
    if role not in auth_cfg["roles"]:
        raise AppError("INVALID_ROLE", f"Unsupported role: {role}", 400)
    normalized = email.strip().lower()
    pw_hash = hash_password(password, min_length=int(auth_cfg["min_password_length"]))
    uid, now = str(uuid4()), utc_now_iso()
    with closing(get_connection(db_path)) as conn:
        if conn.execute("SELECT 1 FROM users WHERE email = ?", (normalized,)).fetchone():
            raise AppError("EMAIL_EXISTS", "An account with this email already exists.", 409)
        conn.execute(
            "INSERT INTO users (id, email, password_hash, full_name, role, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)",
            (uid, normalized, pw_hash, full_name.strip(), role, now),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
    record_audit(uid, "USER_REGISTER", f"user:{uid}", f"role={role}", db_path=db_path)
    return row_to_user(row)


def _issue_tokens(user: UserPublic, db_path: Path | None = None) -> tuple[str, str, int]:
    auth_cfg = load_assumptions()["auth"]
    access_min = int(auth_cfg["access_token_minutes"])
    refresh_days = int(auth_cfg["refresh_token_days"])
    secret = get_settings().effective_jwt_secret()
    access = create_access_token(user.id, user.role, secret, expires_minutes=access_min)
    raw_refresh = generate_refresh_token()
    exp_iso = (datetime.now(timezone.utc) + timedelta(days=refresh_days)).isoformat()
    with closing(get_connection(db_path)) as conn:
        conn.execute(
            "INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
            (str(uuid4()), user.id, hash_token(raw_refresh), exp_iso, utc_now_iso()),
        )
        conn.commit()
    return access, raw_refresh, access_min * 60


def authenticate_user(
    email: str, password: str, db_path: Path | None = None
) -> tuple[UserPublic, str, str, int]:
    """Verify credentials with rate-limit lockout and issue access + refresh tokens."""
    auth_cfg = load_assumptions()["auth"]
    max_attempts = int(auth_cfg["max_failed_logins"])
    lock_minutes = int(auth_cfg["lockout_minutes"])
    normalized = email.strip().lower()

    with closing(get_connection(db_path)) as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (normalized,)).fetchone()
        if not row or not bool(row["is_active"]):
            raise AppError("INVALID_CREDENTIALS", "Invalid email or password.", 401)
        if row["locked_until"]:
            lock_dt = datetime.fromisoformat(row["locked_until"])
            if lock_dt > datetime.now(timezone.utc):
                raise AppError("ACCOUNT_LOCKED", "Too many failed login attempts. Try again later.", 429)
        if not verify_password(password, row["password_hash"]):
            fails = int(row["failed_attempts"]) + 1
            locked = (datetime.now(timezone.utc) + timedelta(minutes=lock_minutes)).isoformat() if fails >= max_attempts else None
            conn.execute("UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?", (fails, locked, row["id"]))
            conn.commit()
            record_audit(row["id"], "LOGIN_FAILED", f"user:{row['id']}", f"attempts={fails}", db_path=db_path)
            if locked:
                raise AppError("ACCOUNT_LOCKED", "Too many failed login attempts. Try again later.", 429)
            raise AppError("INVALID_CREDENTIALS", "Invalid email or password.", 401)
        conn.execute("UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?", (row["id"],))
        conn.commit()
        user = row_to_user(row)

    access, raw_refresh, exp_sec = _issue_tokens(user, db_path=db_path)
    record_audit(user.id, "LOGIN_SUCCESS", f"user:{user.id}", "", db_path=db_path)
    return user, access, raw_refresh, exp_sec


def rotate_refresh_token(raw_refresh: str, db_path: Path | None = None) -> tuple[UserPublic, str, str, int]:
    """Validate refresh token, revoke it once used, and mint a rotated pair."""
    if not raw_refresh:
        raise AppError("INVALID_REFRESH", "Missing refresh token.", 401)
    digest = hash_token(raw_refresh)
    now_dt = datetime.now(timezone.utc)
    with closing(get_connection(db_path)) as conn:
        tok = conn.execute("SELECT * FROM refresh_tokens WHERE token_hash = ?", (digest,)).fetchone()
        if not tok or tok["revoked_at"] is not None or datetime.fromisoformat(tok["expires_at"]) <= now_dt:
            raise AppError("INVALID_REFRESH", "Refresh token is invalid or expired.", 401)
        user_row = conn.execute("SELECT * FROM users WHERE id = ? AND is_active = 1", (tok["user_id"],)).fetchone()
        if not user_row:
            raise AppError("INVALID_REFRESH", "User account unavailable.", 401)
        conn.execute("UPDATE refresh_tokens SET revoked_at = ? WHERE id = ?", (now_dt.isoformat(), tok["id"]))
        conn.commit()
        user = row_to_user(user_row)
    access, new_refresh, exp_sec = _issue_tokens(user, db_path=db_path)
    return user, access, new_refresh, exp_sec


def revoke_refresh_token(raw_refresh: str | None, db_path: Path | None = None) -> None:
    """Revoke a refresh token on logout."""
    if not raw_refresh:
        return
    with closing(get_connection(db_path)) as conn:
        conn.execute(
            "UPDATE refresh_tokens SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL",
            (utc_now_iso(), hash_token(raw_refresh)),
        )
        conn.commit()


def change_user_password(user_id: str, current_pw: str, new_pw: str, db_path: Path | None = None) -> None:
    """Verify current password, store new scrypt hash, and revoke existing refresh sessions."""
    min_len = int(load_assumptions()["auth"]["min_password_length"])
    with closing(get_connection(db_path)) as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        if not row or not verify_password(current_pw, row["password_hash"]):
            raise AppError("INVALID_CREDENTIALS", "Current password is incorrect.", 401)
        new_hash = hash_password(new_pw, min_length=min_len)
        now = utc_now_iso()
        conn.execute("UPDATE users SET password_hash = ? WHERE id = ?", (new_hash, user_id))
        conn.execute("UPDATE refresh_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL", (now, user_id))
        conn.commit()
    record_audit(user_id, "PASSWORD_CHANGED", f"user:{user_id}", "", db_path=db_path)


def create_project(user: UserPublic, name: str, location: str, stage: str, db_path: Path | None = None) -> ProjectOut:
    """Create a project owned by user and register membership."""
    pid, now = str(uuid4()), utc_now_iso()
    with closing(get_connection(db_path)) as conn:
        conn.execute(
            "INSERT INTO projects (id, name, location, stage, owner_id, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (pid, name.strip(), location.strip(), stage.strip(), user.id, now),
        )
        conn.execute(
            "INSERT INTO project_members (project_id, user_id, member_role, added_at) VALUES (?, ?, ?, ?)",
            (pid, user.id, user.role, now),
        )
        conn.commit()
    record_audit(user.id, "PROJECT_CREATED", f"project:{pid}", name.strip(), db_path=db_path)
    return ProjectOut(id=pid, name=name.strip(), location=location.strip(), stage=stage.strip(), owner_id=user.id, created_at=now, member_role=user.role)


def list_user_projects(user_id: str, db_path: Path | None = None) -> list[ProjectOut]:
    """List only projects owned by or shared with user_id."""
    with closing(get_connection(db_path)) as conn:
        rows = conn.execute(
            """
            SELECT p.*, pm.member_role
            FROM projects p
            JOIN project_members pm ON pm.project_id = p.id
            WHERE pm.user_id = ?
            ORDER BY p.created_at DESC
            """,
            (user_id,),
        ).fetchall()
    return [ProjectOut(**dict(r)) for r in rows]


def assert_project_member(project_id: str, user: UserPublic, db_path: Path | None = None) -> ProjectOut:
    """Ensure user has access to project_id (or is admin); raise 403/404 otherwise."""
    with closing(get_connection(db_path)) as conn:
        proj = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
        if not proj:
            raise AppError("PROJECT_NOT_FOUND", "Project not found.", 404)
        mem = conn.execute(
            "SELECT member_role FROM project_members WHERE project_id = ? AND user_id = ?",
            (project_id, user.id),
        ).fetchone()
        if not mem and user.role != "admin":
            raise AppError("PROJECT_ACCESS_DENIED", "You do not have access to this project.", 403)
        role = mem["member_role"] if mem else "admin"
    return ProjectOut(**dict(proj), member_role=role)
