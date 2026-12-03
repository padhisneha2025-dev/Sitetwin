import streamlit as st

from legacy.streamlit.components.ui_helpers import call_api, render_finding


def render_safety() -> None:
    """Render Safety Check photo upload, AI-screened hazards, and verifier badges."""
    st.subheader("5. Safety Check (Gemini Vision + Claim Verifier)")
    st.info("**What it does:** Screens site photos for visible PPE/housekeeping hazards (`AI_PREDICTED` / `UNCERTAIN`). **Cannot determine:** Certified OSHA/IS compliance or hidden structural defects.")

    uploaded = st.file_uploader("Upload site photo (PNG/JPEG)", type=["png", "jpg", "jpeg"], key="safety_upload")
    if uploaded and st.button("Run Safety Screen", type="primary"):
        with st.spinner("Running Gemini Vision + deterministic Claim Verifier..."):
            ok, data = call_api("POST", "/api/v1/safety", files={"file": (uploaded.name, uploaded.getvalue(), uploaded.type or "image/png")})
        if not ok or not isinstance(data, dict):
            st.error(str(data))
            return
        st.image(uploaded.getvalue(), caption=f"Image Clarity: {data['image_clarity']}", width=420)
        st.write(f"**Summary:** {data['summary']}")
        for f in data["findings"]:
            render_finding(f)
        if not data["findings"]:
            st.success("No hazards flagged in visible regions.")
        st.warning(data["disclaimer"])
