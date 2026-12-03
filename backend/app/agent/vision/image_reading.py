import base64
import json
import re
from typing import Any

from app.agent.llm.client import LLMClient


def json_block(text: str) -> str:
    fenced = re.search(r"```(?:json)?\s*(\{.*\})\s*```", text, re.DOTALL)
    return fenced.group(1) if fenced else text[text.find("{") : text.rfind("}") + 1]


def load_json(text: str) -> dict[str, Any] | None:
    try:
        data = json.loads(json_block(text))
    except json.JSONDecodeError:
        return None
    return data if isinstance(data, dict) else None


async def describe_photo(llm: LLMClient, prompt: str, image: bytes, mime: str) -> str:
    data_url = f"data:{mime};base64,{base64.b64encode(image).decode()}"
    return await llm.describe_image(prompt, data_url)
