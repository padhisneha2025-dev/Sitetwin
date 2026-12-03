import streamlit as st

from legacy.streamlit.components.ui_helpers import call_api, render_finding


def render_planner() -> None:
    """Render Construction Planner form, deterministic results, and boundaries."""
    st.subheader("1. Construction Planner (Deterministic)")
    st.info("**What it does:** Calculates preliminary material quantities & baseline cost from `assumptions.yaml`. **Cannot determine:** Structural load capacity or contractor bids.")

    col1, col2, col3 = st.columns(3)
    area = col1.number_input("Floor Area (sq ft)", min_value=100.0, max_value=100000.0, value=1000.0, step=50.0)
    floors = col2.number_input("Floors", min_value=1, max_value=50, value=1, step=1)
    tier = col3.selectbox("Quality Tier", ["economy", "standard", "premium"], index=1)

    if st.button("Calculate Plan", type="primary"):
        with st.spinner("Calculating deterministic estimate..."):
            ok, data = call_api("POST", "/api/v1/planner", json={"area_sqft": area, "floors": int(floors), "quality_tier": tier})
        if not ok or not isinstance(data, dict):
            st.error(str(data))
            return
        m1, m2, m3 = st.columns(3)
        m1.metric("Built-up Area", f"{data['total_built_up_sqft']:,.0f} sq ft")
        m2.metric("Cement (bags)", f"{data['cement_bags']:,.1f}")
        m3.metric("Estimated Cost", f"₹{data['estimated_cost_inr']:,.0f}")
        m4, m5, m6 = st.columns(3)
        m4.metric("Steel (kg)", f"{data['steel_kg']:,.1f}")
        m5.metric("Sand (cft)", f"{data['sand_cft']:,.1f}")
        m6.metric("Aggregate (cft)", f"{data['aggregate_cft']:,.1f}")
        st.caption(data["disclaimer"])
        render_finding(data["finding"])
