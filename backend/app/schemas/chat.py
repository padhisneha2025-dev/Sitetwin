from typing import Literal

from pydantic import BaseModel, Field

from backend.app.schemas.common import Finding


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    history: list[ChatMessage] = Field(default_factory=list)


class ChatResponse(BaseModel):
    reply: str
    trimmed_history_count: int
    disclaimer: str
    finding: Finding
