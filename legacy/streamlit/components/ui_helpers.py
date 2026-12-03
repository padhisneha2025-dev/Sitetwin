import os
import httpx
import streamlit as st

API_BASE_URL = os.getenv("API_BASE_URL", "http://127.0.0.1:8000")


def call_api(method: str, path: str, **kwargs) -> tuple[bool, dict | list | str]:
    """Call FastAPI endpoint and return (ok, parsed_json_or_error_message)."""
    try:
        resp = httpx.request(method, f"{API_BASE_URL}{path}", timeout=25.0, **kwargs)
        if resp.status_code >= 400:
            try:
                err = resp.json()
                return False, f"[{err.get('error_code', resp.status_code)}] {err.get('message', resp.text)}"
            except ValueError:
                return False, f"HTTP {resp.status_code}: {resp.text}"
        return True, resp.json()
    except httpx.HTTPError as exc:
        return False, f"API request failed: {exc}"


def render_finding(finding: dict) -> None:
    """Render a Finding card with Provenance badge, evidence, and warnings."""
    prov = finding.get("provenance", "UNCERTAIN")
    st.markdown(f"**Provenance:** `{prov}` | **Claim:** {finding.get('claim', '')}")
    for warn in finding.get("warnings", []):
        st.warning(f"[{warn.get('code')}] {warn.get('message')}")
    with st.expander("Evidence & Assumptions Used"):
        st.json({"evidence": finding.get("evidence", []), "assumptions": finding.get("assumptions_used", [])})
