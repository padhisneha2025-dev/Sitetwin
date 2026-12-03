import pytest

from backend.app.core.security import (
    create_access_token,
    decode_access_token,
    generate_refresh_token,
    hash_password,
    hash_token,
    verify_password,
)


def test_scrypt_hashing_and_min_length() -> None:
    hashed = hash_password("SiteTwin#2026")
    assert hashed.startswith("scrypt$")
    assert hashed != "SiteTwin#2026"
    assert verify_password("SiteTwin#2026", hashed) is True
    assert verify_password("WrongPass!", hashed) is False

    with pytest.raises(ValueError):
        hash_password("short")


def test_jwt_access_token_round_trip_and_invalid_or_expired() -> None:
    secret = "test-secret-32-chars-minimum-length"
    token = create_access_token("user-1", "site_manager", secret)
    claims = decode_access_token(token, secret)
    assert claims["sub"] == "user-1"
    assert claims["role"] == "site_manager"

    with pytest.raises(ValueError):
        decode_access_token(token, "wrong-secret-32-chars-minimum-length")

    expired = create_access_token("user-1", "site_manager", secret, expires_minutes=-1)
    with pytest.raises(ValueError):
        decode_access_token(expired, secret)


def test_refresh_token_is_random_and_hashed() -> None:
    t1 = generate_refresh_token()
    t2 = generate_refresh_token()
    assert t1 != t2
    assert hash_token(t1) != t1
    assert hash_token(t1) == hash_token(t1)
