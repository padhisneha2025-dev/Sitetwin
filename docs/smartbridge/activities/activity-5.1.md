# Activity 5.1 — Construction Chatbot

- **Objective:** Deliver a general construction Q&A assistant backed by the centralized Gemini service with bounded context history.
- **Requirement:** Trim conversation history, handle AI failures safely, and avoid unverified RAG claims.
- **Implementation Approach:** Built `trim_chat_history` keeping `max_chat_history_turns * 2` non-blank messages, wrapped `generate_text` with graceful `UNCERTAIN` fallback on `AppError`, and added explicit *"no RAG retrieval"* notice in API & Streamlit chat UI.
- **Source Files:** `backend/app/schemas/chat.py`, `backend/app/services/chat_service.py`, `frontend/src/pages/WeatherAndChatPages.tsx` (`ChatbotPage`)
- **Tests Performed:** `tests/unit/test_chat.py` + `tests/api/test_remaining_apis.py` + `frontend/src/pages/AllModules.test.tsx`.
- **Actual Verification Result:** All chat tests PASSED (`51 passed in 1.89s`); median mocked endpoint latency `12.65 ms`.
- **Evidence:** [chat_service.py](file:///c:/Users/padhi/Desktop/SiteTwin/backend/app/services/chat_service.py), [test_chat.py](file:///c:/Users/padhi/Desktop/SiteTwin/tests/unit/test_chat.py)
- **Limitations:** General information only — no document retrieval / RAG pipeline is present.
- **Repository Path:** `docs/smartbridge/activities/activity-5.1.md`
- **Completion Status:** Completed
