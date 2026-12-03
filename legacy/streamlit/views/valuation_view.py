import streamlit as st

from legacy.streamlit.components.ui_helpers import call_api, render_finding


def render_valuation() -> None:
    """Render Property Valuation form, rate-table result, and data-source disclosure."""
    st.subheader("2. Property Valuation (Rate Table + Age Adjustment)")
    st.info("**What it does:** Estimates range from seeded SQLite rates (`DEMO DATA`). **Cannot determine:** Certified legal market appraisal or unseeded cities.")

    col1, col2, col3 = st.columns(3)
    location = col1.text_input("City / Location", value="Bengaluru")
    area = col2.number_input("Property Area (sq ft)", min_value=100.0, max_value=100000.0, value=1200.0, step=50.0)
    age = col3.number_input("Building Age (years)", min_value=0, max_value=150, value=5, step=1)

    if st.button("Estimate Valuation", type="primary"):
        with st.spinner("Looking up regional rate..."):
            ok, data = call_api("POST", "/api/v1/valuation", json={"location": location, "area_sqft": area, "age_years": int(age)})
        if not ok or not isinstance(data, dict):
            st.error(str(data))
            return
        if data["status"] == "INSUFFICIENT_DATA":
            st.warning(f"No verified rate in database for '{data['location']}'. Valuation withheld.")
        else:
            c1, c2, c3 = st.columns(3)
            c1.metric("Low Estimate", f"₹{data['low_value']:,.0f}")
            c2.metric("Mid Estimate", f"₹{data['mid_value']:,.0f}")
            c3.metric("High Estimate", f"₹{data['high_value']:,.0f}")
            ds = data.get("data_source") or {}
            st.caption(f"Source: {ds.get('name')} | Effective: {ds.get('effective_date')} | Demo: {ds.get('is_demo')}")
        st.caption(data["disclaimer"])
        render_finding(data["finding"])
