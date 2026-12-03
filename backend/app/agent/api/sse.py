"""Formato Server-Sent Events: cada evento del agente viaja como una línea al navegador."""

import json
from typing import Any


def sse(event: str, data: dict[str, Any]) -> str:
    """Serializa un evento en formato SSE."""
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False, default=str)}\n\n"
