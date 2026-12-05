from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.core.money import Money

Actor = Literal["customer", "waiter", "kitchen", "admin", "visitor"]


class Performance(BaseModel):
    replies: int
    p50_ms: int | None
    p95_ms: int | None
    errors: int
    failovers: int
    tokens_in: int
    tokens_out: int
    thumbs_up: int
    thumbs_down: int


class DayPerformance(Performance):
    date: date


class ProviderPerformance(Performance):
    provider: str


class PromptPerformance(Performance):
    version: str


class Conversion(BaseModel):
    chat_sessions: int
    sessions_with_bot_order: int
    rate: float


class Ticket(BaseModel):
    source: Literal["menu", "agent", "staff"]
    orders: int
    total: Money
    average_ticket: Money


class ToolUsage(BaseModel):
    name: str
    calls: int
    errors: int


class AgentHealth(BaseModel):
    configured_providers: list[str]
    last_error_at: datetime | None
    last_reply_failed: bool


class InsightsSummary(BaseModel):
    days: int
    conversations: int
    by_actor: dict[str, int]
    conversion: Conversion
    tickets: list[Ticket]
    performance: Performance
    by_day: list[DayPerformance]
    providers: list[ProviderPerformance]
    prompt_versions: list[PromptPerformance]
    tools: list[ToolUsage]
    health: AgentHealth


class ConversationSummary(BaseModel):
    id: str
    actor: Actor
    table_number: int | None
    created_at: datetime
    first_message: str
    messages: int
    tools: int
    errors: int
    thumbs_up: int
    thumbs_down: int
    bot_order: bool


class ConversationItem(BaseModel):
    id: int
    role: Literal["user", "assistant", "tool"]
    content: str
    created_at: datetime
    tool_name: str | None = None
    args: str | None = None
    ok: bool | None = None
    result: str | None = None
    provider: str | None = None
    model: str | None = None
    latency_ms: int | None = None
    tokens_in: int | None = None
    tokens_out: int | None = None
    prompt_version: str | None = None
    rating: int | None = None
    error: str | None = None
    failover: bool | None = None


class ConversationDetail(ConversationSummary):
    items: list[ConversationItem]


class UnansweredOut(BaseModel):
    id: str
    question: str
    status: Literal["open", "answered", "dismissed"]
    created_at: datetime
    conversation_id: str | None


class AnswerIn(BaseModel):
    answer: str = Field(min_length=3, max_length=2000)
