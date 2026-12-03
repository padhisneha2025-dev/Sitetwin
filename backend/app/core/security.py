import base64
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import json
import secrets
from typing import Any

_SCRYPT_N = 16384
_SCRYPT_R = 8
_SCRYPT_P = 1


def _b64u_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64u_decode(text: str) -> bytes:
    pad = "=" * (-len(text) % 4)
    return base64.urlsafe_b64decode(text + pad)


def hash_password(password: str, min_length: int = 8) -> str:
    """Hash a plaintext password using salted memory-hard scrypt (stdlib OpenSSL)."""
    if not isinstance(password, str) or len(password) < min_length:
        raise ValueError(f"Password must be at least {min_length} characters long")
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(
        password.encode("utf-8"), salt=salt, n=_SCRYPT_N, r=_SCRYPT_R, p=_SCRYPT_P, dklen=32
    )
    return f"scrypt${_SCRYPT_N}${_SCRYPT_R}${_SCRYPT_P}${_b64u_encode(salt)}${_b64u_encode(digest)}"


def verify_password(password: str, password_hash: str) -> bool:
    """Verify plaintext password against a stored scrypt hash in constant time."""
    try:
        scheme, n_s, r_s, p_s, salt_b64, digest_b64 = password_hash.split("$")
        if scheme != "scrypt":
            return False
        candidate = hashlib.scrypt(
            password.encode("utf-8"),
            salt=_b64u_decode(salt_b64),
            n=int(n_s),
            r=int(r_s),
            p=int(p_s),
            dklen=32,
        )
        return hmac.compare_digest(candidate, _b64u_decode(digest_b64))
    except (ValueError, TypeError):
        return False


def create_access_token(
    user_id: str, role: str, secret: str, expires_minutes: int = 15
) -> str:
    """Mint a short-lived RFC 7519 HS256 JWT access token."""
    if not secret:
        raise ValueError("JWT secret must not be empty")
    header = _b64u_encode(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode("utf-8"))
    exp = int((datetime.now(timezone.utc) + timedelta(minutes=expires_minutes)).timestamp())
    payload_dict: dict[str, Any] = {"sub": user_id, "role": role, "type": "access", "exp": exp}
    payload = _b64u_encode(json.dumps(payload_dict, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header}.{payload}".encode("ascii")
    sig = _b64u_encode(hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest())
    return f"{header}.{payload}.{sig}"


def decode_access_token(token: str, secret: str) -> dict[str, Any]:
    """Verify HS256 JWT signature, expiry, and claims using constant-time comparison."""
    try:
        header_b64, payload_b64, sig_b64 = token.split(".")
        signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
        expected_sig = _b64u_encode(hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest())
        if not hmac.compare_digest(sig_b64, expected_sig):
            raise ValueError("Invalid token signature")
        header = json.loads(_b64u_decode(header_b64))
        if header.get("alg") != "HS256":
            raise ValueError("Unsupported JWT algorithm")
        payload = json.loads(_b64u_decode(payload_b64))
    except (ValueError, KeyError, json.JSONDecodeError) as exc:
        raise ValueError("Invalid or malformed access token") from exc

    now_ts = int(datetime.now(timezone.utc).timestamp())
    if int(payload.get("exp", 0)) <= now_ts:
        raise ValueError("Access token expired")
    if payload.get("type") != "access" or not payload.get("sub"):
        raise ValueError("Invalid token type or subject")
    return payload


def generate_refresh_token() -> str:
    """Generate a cryptographically random opaque refresh token."""
    return secrets.token_urlsafe(48)


def hash_token(raw_token: str) -> str:
    """One-way SHA-256 hash so raw refresh tokens are never stored in SQLite."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
