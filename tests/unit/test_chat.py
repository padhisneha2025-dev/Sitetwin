from pathlib import Path
from types import SimpleNamespace

from backend.app.db.database import init_db
from backend.app.schemas.chat import ChatMessage, ChatRequest
from backend.app.schemas.common import Provenance
from backend.app.services.chat_service import run_chat, trim_chat_history


def test_trim_chat_history_keeps_most_recent_turns_in_order() -> None:
    history = [
        {"role": "user", "content": f"Turn {i} {r}"}
        for i in (1, 2, 3)
        for r in ("user", "assistant")
    ]
    result = trim_chat_history(history, max_turns=2)
    assert len(result) == 4
    assert result == history[2:]


def test_trim_chat_history_zero_turns_and_blank_messages() -> None:
    history = [
        {"role": "user", "content": "   "},
        {"role": "assistant", "content": ""},
        {"role": "user", "content": "Valid question"},
        {"role": "assistant", "content": "Valid answer"},
    ]
    assert trim_chat_history(history, max_turns=0) == []
    assert trim_chat_history(history, max_turns=2) == history[2:]


def test_run_chat_mocked_and_safe_fallback(tmp_path: Path) -> None:
    db = tmp_path / "chat.db"
    init_db(db)
    req = ChatRequest(
        message="What is curing?",
        history=[ChatMessage(role="user", content="Hi"), ChatMessage(role="assistant", content="Hello")],
    )
    fake_client = SimpleNamespace(models=SimpleNamespace(generate_content=lambda **_kw: SimpleNamespace(text="Curing keeps concrete moist.")))
    ok = run_chat(req, client=fake_client, db_path=db)
    assert ok.trimmed_history_count == 2
    assert ok.finding.provenance == Provenance.AI_PREDICTED
    assert "no rag" in ok.disclaimer.lower()

    def _boom(**_kw):
        raise RuntimeError("timeout")

    fb = run_chat(req, client=SimpleNamespace(models=SimpleNamespace(generate_content=_boom)), db_path=db)
    assert fb.finding.provenance == Provenance.UNCERTAIN
