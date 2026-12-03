import sys
from pathlib import Path

import streamlit as st

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from legacy.streamlit.components.ui_helpers import API_BASE_URL, call_api
from legacy.streamlit.views.chat_view import render_chat
from legacy.streamlit.views.crack_view import render_crack
from legacy.streamlit.views.daily_view import render_daily
from legacy.streamlit.views.planner_view import render_planner
from legacy.streamlit.views.safety_view import render_safety
from legacy.streamlit.views.valuation_view import render_valuation
from legacy.streamlit.views.weather_view import render_weather

st.set_page_config(page_title="SiteTwin — Site Risk Operations", layout="wide")
st.title("SiteTwin — Evidence-Grounded Site Operations")
st.caption("Preliminary engineering & safety decision support — not a certified inspection.")

with st.sidebar:
    st.header("System Status")
    ok, payload = call_api("GET", "/health")
    if ok and isinstance(payload, dict):
        st.success(f"API Online (v{payload['version']})")
    else:
        st.warning(f"Backend unreachable at {API_BASE_URL}")
    tool = st.radio(
        "Workspace",
        [
            "Construction Planner",
            "Property Valuation",
            "Weather Advisory",
            "Crack Observation",
            "Safety Check",
            "Daily Site Assistant",
            "Construction Chatbot",
            "Evidence Ledger",
        ],
    )

if tool == "Construction Planner":
    render_planner()
elif tool == "Property Valuation":
    render_valuation()
elif tool == "Weather Advisory":
    render_weather()
elif tool == "Crack Observation":
    render_crack()
elif tool == "Safety Check":
    render_safety()
elif tool == "Daily Site Assistant":
    render_daily()
elif tool == "Construction Chatbot":
    render_chat()
elif tool == "Evidence Ledger":
    st.subheader("Evidence Ledger (Recent Findings)")
    ok, rows = call_api("GET", "/api/v1/ledger", params={"limit": 20})
    if ok and isinstance(rows, list):
        st.json(rows) if rows else st.info("No findings recorded yet.")
    else:
        st.error(str(rows))
