import streamlit as st

from legacy.streamlit.components.ui_helpers import call_api, render_finding


def render_chat() -> None:
    """Render Construction Chatbot view with session history and honest scope notice."""
    st.subheader("7. Construction Chatbot (General Info Only)")
    st.info("**What it does:** Answers general construction questions using centralized Gemini (`AI_PREDICTED`). **Cannot determine:** Private project documents (no RAG retrieval) or certified engineering designs.")

    if "chat_history" not in st.session_state:
        st.session_state.chat_history = []

    for msg in st.session_state.chat_history:
        with st.chat_message(msg["role"]):
            st.write(msg["content"])

    prompt = st.chat_input("Ask a general construction question...")
    if prompt:
        with st.chat_message("user"):
            st.write(prompt)
        with st.spinner("Thinking..."):
            ok, data = call_api("POST", "/api/v1/chat", json={"message": prompt, "history": st.session_state.chat_history})
        if not ok or not isinstance(data, dict):
            st.error(str(data))
            return
        st.session_state.chat_history.append({"role": "user", "content": prompt})
        st.session_state.chat_history.append({"role": "assistant", "content": data["reply"]})
        with st.chat_message("assistant"):
            st.write(data["reply"])
            st.caption(data["disclaimer"])
            render_finding(data["finding"])
