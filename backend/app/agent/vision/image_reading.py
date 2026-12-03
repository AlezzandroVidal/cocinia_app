"""Utilidades comunes: enviar una foto al LLM y leer el JSON que responde."""

import base64
import json
import re
from typing import Any

from app.agent.llm.client import LLMClient


def json_block(text: str) -> str:
    """Extrae el bloque JSON de una respuesta del LLM."""
    fenced = re.search(r"```(?:json)?\s*(\{.*\})\s*```", text, re.DOTALL)
    return fenced.group(1) if fenced else text[text.find("{") : text.rfind("}") + 1]


def load_json(text: str) -> dict[str, Any] | None:
    """Lee el JSON de la respuesta o devuelve None."""
    try:
        data = json.loads(json_block(text))
    except json.JSONDecodeError:
        return None
    return data if isinstance(data, dict) else None


async def describe_photo(llm: LLMClient, prompt: str, image: bytes, mime: str) -> str:
    """Envía una foto al LLM con un prompt y devuelve su texto."""
    data_url = f"data:{mime};base64,{base64.b64encode(image).decode()}"
    return await llm.describe_image(prompt, data_url)
