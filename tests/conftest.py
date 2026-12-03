from fastapi.testclient import TestClient


def register_and_login(
    client: TestClient,
    email: str = "engineer@sitetwin.test",
    password: str = "SiteTwin123",
    full_name: str = "Site Engineer",
) -> dict[str, str]:
    """Register (if needed) and log in a test user, returning Authorization headers."""
    client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password, "full_name": full_name},
    )
    login = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert login.status_code == 200, login.text
    token = login.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
