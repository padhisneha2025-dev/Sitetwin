# ADR-002: Stdlib `scrypt` & Constant-Time HS256 JWT Under Windows Application Control

**Date:** 2026-12-03  
**Status:** Accepted

## Context
Windows Application Control blocked `_cffi_backend` (`cffi 2.1.1`) in the `sitetwin` Conda environment, causing both `argon2-cffi` and `pyjwt` (which imports `cryptography` -> `_cffi_backend`) to fail with `ImportError: DLL load failed while importing _cffi_backend`.

## Decision
Implement [security.py](file:///c:/Users/padhi/Desktop/SiteTwin/backend/app/core/security.py) using Python 3.11's built-in OpenSSL-backed **`hashlib.scrypt`** (RFC 7914 salted memory-hard password hashing, `N=16384, r=8, p=1`) and pure-stdlib **RFC 7519 HS256 JWT** (`hmac` + `hashlib.sha256` + `hmac.compare_digest` constant-time verification).

## Consequences
- Zero `_cffi_backend` or unsigned native DLL dependency; works 100% within Windows Application Control without bypassing security policies.
- Preserves identical `hash_password`, `verify_password`, `create_access_token`, and `decode_access_token` interfaces and security guarantees (one-way memory-hard hashing, constant-time signature comparison, short expiry).
