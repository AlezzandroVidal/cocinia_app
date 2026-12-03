"""Eventos que el runner emite hacia el frontend (texto, tool, confirmación…)."""

from dataclasses import dataclass, field
from typing import Any, Literal

EventType = Literal["delta", "tool", "items", "confirm", "cart", "usage", "final"]


@dataclass(frozen=True)
class AgentEvent:
    type: EventType
    data: dict[str, Any] = field(default_factory=dict)
