from pathlib import Path
from typing import Any

from backend.app.core.config import load_assumptions
from backend.app.core.errors import AppError
from backend.app.db.ledger import save_finding
from backend.app.schemas.chat import ChatRequest, ChatResponse
from backend.app.schemas.common import Evidence, Finding, Provenance, WarningItem
from backend.app.services.ai_service import generate_text

DISCLAIMER = "General construction information only — not verified project data (no RAG document retrieval)."
CHAT_SYSTEM_PROMPT = (
    "You are a concise construction-operations assistant. Give general industry information only. "
    "Do not claim access to private project files, live site drawings, or certified structural approvals."
)


def trim_chat_history(history: list[dict[str, str]], max_turns: int) -> list[dict[str, str]]:
    """Drop blank messages and keep only the most recent max_turns conversation pairs."""
    if max_turns <= 0:
        return []
    cleaned = [msg for msg in history if msg.get("content", "").strip()]
    return cleaned[-(max_turns * 2) :]


def run_chat(
    req: ChatRequest,
    client: Any | None = None,
    db_path: Path | None = None,
    user_id: str | None = None,
    project_id: str | None = None,
) -> ChatResponse:
    """Trim chat history, call centralized Gemini service, and emit Evidence Ledger Finding."""
    ai_cfg = load_assumptions()["ai"]
    trimmed = trim_chat_history([m.model_dump() for m in req.history], int(ai_cfg["max_chat_history_turns"]))
    history_block = "\n".join(f"{m['role'].upper()}: {m['content'].strip()}" for m in trimmed)
    prompt = f"{history_block}\nUSER: {req.message.strip()}".strip()

    try:
        reply = generate_text(prompt, system_instruction=CHAT_SYSTEM_PROMPT, client=client)
        finding = Finding(
            module="chatbot",
            claim=reply,
            provenance=Provenance.AI_PREDICTED,
            evidence=[Evidence(source_type="llm_general", reference=str(ai_cfg["model_id"]), detail=f"history_msgs={len(trimmed)}")],
            warnings=[WarningItem(code="GENERAL_INFO_ONLY", message=DISCLAIMER, severity="info")],
        )
    except AppError as exc:
        reply = f"Assistant temporarily unavailable ({exc.error_code}). Please check API configuration or retry shortly."
        finding = Finding(
            module="chatbot",
            claim=reply,
            provenance=Provenance.UNCERTAIN,
            warnings=[WarningItem(code=exc.error_code, message=exc.message)],
        )

    save_finding(finding, db_path=db_path, user_id=user_id, project_id=project_id)
    return ChatResponse(reply=reply, trimmed_history_count=len(trimmed), disclaimer=DISCLAIMER, finding=finding)
