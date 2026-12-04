import re
from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator

_SAFE_TEXT_RE = re.compile(r"^[A-Za-z0-9\s\-_.,()&/']+$")


def _check_password_strength(value: str) -> str:
    if len(value) < 8 or not any(c.isalpha() for c in value) or not any(c.isdigit() for c in value):
        raise ValueError("Password must be >= 8 characters and include at least one letter and one digit.")
    return value


class RegisterRequest(BaseModel):
    email: str = Field(min_length=5, max_length=120)
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=2, max_length=80)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if "@" not in cleaned or "." not in cleaned.split("@")[-1]:
            raise ValueError("Invalid email address")
        return cleaned

    @field_validator("password")
    @classmethod
    def validate_pw(cls, v: str) -> str:
        return _check_password_strength(v)


class LoginRequest(BaseModel):
    email: str = Field(min_length=5, max_length=120)
    password: str = Field(min_length=1, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def validate_new_pw(cls, v: str) -> str:
        return _check_password_strength(v)


class ForgotPasswordRequest(BaseModel):
    email: str = Field(min_length=5, max_length=120)


class UserPublic(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    is_active: bool
    created_at: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in_seconds: int
    user: UserPublic


class ProjectCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    location: str = Field(min_length=2, max_length=80)
    stage: str = Field(default="planning", min_length=2, max_length=40)

    @field_validator("name", "location")
    @classmethod
    def check_safe_label(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Must be at least 2 characters after trimming whitespace.")
        if not _SAFE_TEXT_RE.match(cleaned):
            raise ValueError("Contains disallowed characters (avoid ; < > { }). Use letters, numbers, spaces, and - _ . , ( ) & / '.")
        return cleaned


class ProjectOut(BaseModel):
    id: str
    name: str
    location: str
    stage: str
    owner_id: str
    created_at: str
    member_role: Optional[str] = None
