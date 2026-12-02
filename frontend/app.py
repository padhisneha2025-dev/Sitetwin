import os
import httpx
import streamlit as st

API_BASE_URL = os.getenv("API_BASE_URL", "http://127.0.0.1:8000")

st.set_page_config(page_title="SiteTwin — Site Risk Operations", layout="wide")
st.title("SiteTwin — Evidence-Grounded Site Operations")
st.caption("Preliminary engineering & safety decision support — not a certified inspection.")


def fetch_health(base_url: str) -> tuple[bool, dict | str]:
    """Query the FastAPI /health endpoint and return status without crashing UI."""
    try:
        resp = httpx.get(f"{base_url}/health", timeout=3.0)
        resp.raise_for_status()
        return True, resp.json()
    except httpx.HTTPError as exc:
        return False, f"Backend unreachable at {base_url}: {exc}"


st.subheader("System Connection Check")
ok, payload = fetch_health(API_BASE_URL)
if ok and isinstance(payload, dict):
    st.success(f"Backend online — {payload['service']} v{payload['version']}")
    st.json(payload)
else:
    st.warning(str(payload))
    st.info("Start the backend with: python -m uvicorn backend.app.main:app --reload")
