from typing import Any, TypeVar

from google import genai
from google.genai import types
from pydantic import BaseModel, ValidationError

from backend.app.core.config import get_settings, load_assumptions
from backend.app.core.errors import AppError

T = TypeVar("T", bound=BaseModel)


def _get_client(client: Any | None = None) -> tuple[Any, dict[str, Any]]:
    """Return an AI client and central AI config without exposing secrets."""
    ai_cfg = load_assumptions()["ai"]
    if client is not None:
        return client, ai_cfg
    api_key = get_settings().gemini_api_key.strip()
    if not api_key or api_key.startswith("your_"):
        raise AppError("AI_NOT_CONFIGURED", "Gemini API key is not configured.", status_code=503)
    timeout_ms = int(ai_cfg["timeout_seconds"]) * 1000
    return genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=timeout_ms)), ai_cfg


def generate_structured(
    prompt: str,
    response_schema: type[T],
    image_bytes: bytes | None = None,
    mime_type: str | None = None,
    client: Any | None = None,
) -> T:
    """Call centralized Gemini model and enforce strict Pydantic JSON output with retry."""
    active_client, ai_cfg = _get_client(client)
    contents: list[Any] | str = prompt
    if image_bytes is not None:
        contents = [types.Part.from_bytes(data=image_bytes, mime_type=mime_type or "image/jpeg"), prompt]

    config = types.GenerateContentConfig(
        response_mime_type="application/json",
        response_schema=response_schema,
    )
    attempts = int(ai_cfg["max_retries"]) + 1
    last_err: Exception | None = None
    for _ in range(attempts):
        try:
            resp = active_client.models.generate_content(
                model=ai_cfg["model_id"], contents=contents, config=config
            )
            return response_schema.model_validate_json((resp.text or "").strip())
        except (ValidationError, ValueError) as exc:
            last_err = exc
        except Exception as exc:
            raise AppError("AI_UPSTREAM_ERROR", "AI service request failed.", 502, str(exc)) from exc
    raise AppError("AI_INVALID_JSON", "AI output failed schema validation.", 502, str(last_err))


def generate_text(
    prompt: str,
    system_instruction: str | None = None,
    client: Any | None = None,
) -> str:
    """Call centralized Gemini model for plain-text responses (Chatbot & Daily Summary)."""
    active_client, ai_cfg = _get_client(client)
    cfg = types.GenerateContentConfig(system_instruction=system_instruction) if system_instruction else None
    try:
        resp = active_client.models.generate_content(
            model=ai_cfg["model_id"], contents=prompt, config=cfg
        )
        text = (resp.text or "").strip()
        if not text:
            raise AppError("AI_EMPTY_RESPONSE", "AI returned an empty text response.", 502)
        return text
    except AppError:
        raise
    except Exception as exc:
        raise AppError("AI_UPSTREAM_ERROR", "AI text generation failed.", 502, str(exc)) from exc
