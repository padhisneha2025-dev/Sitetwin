import json
import streamlit as st

from legacy.streamlit.components.ui_helpers import call_api, render_finding

_DEMO_TASKS = json.dumps(
    [
        {"id": "T1", "name": "Formwork & Rebar Check", "depends_on": [], "required_resources": {"workers": 4, "mixer": 1}},
        {"id": "T2", "name": "Column Concrete Pour", "depends_on": ["T1"], "required_resources": {"workers": 6, "mixer": 1}},
    ],
    indent=2,
)


def render_daily() -> None:
    """Render Daily Site Assistant task timeline, shortages, and AI briefing."""
    st.subheader("6. Daily Site Assistant (Dependency & Resource Gap Check)")
    st.info("**What it does:** Checks task prerequisites & resource shortages deterministically (`CALCULATED`), then optionally summarizes via Gemini (`AI_PREDICTED`). **Cannot determine:** Dynamic multi-crew scheduling collisions across simultaneous tasks.")

    tasks_raw = st.text_area("Tasks JSON (DEMO DATA example)", value=_DEMO_TASKS, height=180)
    c1, c2 = st.columns(2)
    completed_raw = c1.text_input("Completed Task IDs (comma-separated)", value="")
    workers = c2.number_input("Available Workers", min_value=0, max_value=500, value=4)
    mixers = c2.number_input("Available Mixers", min_value=0, max_value=50, value=1)
    use_ai = st.checkbox("Generate Gemini Briefing", value=True)

    if st.button("Analyze Daily Plan", type="primary"):
        try:
            tasks = json.loads(tasks_raw)
        except json.JSONDecodeError as exc:
            st.error(f"Invalid Tasks JSON: {exc}")
            return
        completed = [x.strip() for x in completed_raw.split(",") if x.strip()]
        payload = {"tasks": tasks, "completed_ids": completed, "available_resources": {"workers": int(workers), "mixer": int(mixers)}, "include_ai_summary": use_ai}
        with st.spinner("Checking dependencies & shortages..."):
            ok, data = call_api("POST", "/api/v1/daily-assistant", json=payload)
        if not ok or not isinstance(data, dict):
            st.error(str(data))
            return
        st.dataframe(data["task_details"], use_container_width=True)
        if data.get("ai_summary"):
            st.markdown("**Daily Briefing:**")
            st.write(data["ai_summary"])
        render_finding(data["rule_finding"])
