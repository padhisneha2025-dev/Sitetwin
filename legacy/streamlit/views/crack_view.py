import base64
import streamlit as st

from legacy.streamlit.components.ui_helpers import call_api, render_finding


def render_crack() -> None:
    """Render Crack Observation image workspace, overlay comparison, and disclaimers."""
    st.subheader("4. Crack Observation (OpenCV Edge & Contour Pipeline)")
    st.info("**What it does:** Highlights candidate edge/crack regions (`OBSERVED` pixel metrics). **Cannot determine:** Structural safety, load-bearing integrity, or internal rebar corrosion.")

    uploaded = st.file_uploader("Upload surface photo (PNG/JPEG)", type=["png", "jpg", "jpeg"], key="crack_upload")
    if uploaded and st.button("Analyze Surface Edges", type="primary"):
        with st.spinner("Running OpenCV CLAHE + Canny + contour filter..."):
            ok, data = call_api("POST", "/api/v1/crack", files={"file": (uploaded.name, uploaded.getvalue(), uploaded.type or "image/png")})
        if not ok or not isinstance(data, dict):
            st.error(str(data))
            return
        c1, c2 = st.columns(2)
        c1.image(uploaded.getvalue(), caption="Original Image", use_container_width=True)
        c2.image(base64.b64decode(data["overlay_png_base64"]), caption=f"Detected Regions ({data['region_count']})", use_container_width=True)
        if data["regions"]:
            st.dataframe(data["regions"], use_container_width=True)
        st.warning(data["disclaimer"])
        render_finding(data["finding"])
