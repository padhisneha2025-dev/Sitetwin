import streamlit as st

from legacy.streamlit.components.ui_helpers import call_api, render_finding


def render_weather() -> None:
    """Render Weather Advisory decision card with live Open-Meteo data."""
    st.subheader("3. Weather Advisory (Open-Meteo + Activity Rules)")
    st.info("**What it does:** Fetches live Open-Meteo weather and evaluates activity GO/CAUTION/NO-GO rules. **Cannot determine:** Micro-climate gusts inside sheltered shafts.")

    col1, col2 = st.columns(2)
    location = col1.text_input("Site City", value="Bengaluru")
    activity = col2.selectbox("Site Activity", ["concrete_pour", "crane_lift", "exterior_painting"])

    if st.button("Check Weather Decision", type="primary"):
        with st.spinner("Querying Open-Meteo & evaluating thresholds..."):
            ok, data = call_api("POST", "/api/v1/weather", json={"location": location, "activity": activity})
        if not ok or not isinstance(data, dict):
            st.error(str(data))
            return
        dec = data["decision"]
        banner = st.success if dec == "GO" else (st.warning if dec == "CAUTION" else st.error)
        banner(f"Decision for {data['activity']}: **{dec}**")
        obs = data["observation"]
        c1, c2, c3, c4 = st.columns(4)
        c1.metric("Temp (°C)", f"{obs['temperature_c']}")
        c2.metric("Wind (km/h)", f"{obs['wind_kmh']}")
        c3.metric("Rain (mm)", f"{obs['rain_mm']}")
        c4.metric("Obs Age (min)", f"{obs['age_minutes']}")
        st.caption(f"Location: {obs['resolved_location']} | Observed: {obs['observed_at']} UTC | Source: {data['data_source']['name']}")
        for r in data["reasons"]:
            st.write(f"- {r}")
        render_finding(data["rule_finding"])
