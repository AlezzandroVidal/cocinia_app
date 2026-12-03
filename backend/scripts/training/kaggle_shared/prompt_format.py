"""Texto de entrenamiento idéntico al que arma la plantilla de training/Modelfile en Ollama.

Sin dependencias: se sube junto al dataset y lo importa el script de Kaggle.
"""

import json
from typing import Any

Row = dict[str, Any]
TOOLS_HEADER = (
    "Herramientas disponibles. Para usar una responde solo con "
    '{"name": nombre, "parameters": argumentos}:'
)


def _go_value(value: Any) -> Any:
    # Go decodifica los números como float64 y escribe 30.0 como 30
    if isinstance(value, float) and value.is_integer():
        return int(value)
    if isinstance(value, dict):
        return {k: _go_value(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_go_value(v) for v in value]
    return value


def go_json(value: Any) -> str:
    # Ollama serializa con encoding/json de Go: compacto y escapando <, > y &
    text = json.dumps(_go_value(value), ensure_ascii=False, separators=(",", ":"))
    return text.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")


def _property(schema: Row) -> Row:
    # Campos de api.ToolProperty en Ollama 0.40; el resto (title, default, format) se pierde
    prop: Row = {}
    if schema.get("anyOf"):
        prop["anyOf"] = [_property(option) for option in schema["anyOf"]]
    for key in ("type", "items", "description", "enum"):
        if schema.get(key):
            prop[key] = schema[key]
    if schema.get("properties"):
        prop["properties"] = _properties(schema["properties"])
    if schema.get("required"):
        prop["required"] = schema["required"]
    return prop


def _properties(properties: Row) -> Row:
    # El chat de Ollama pasa las propiedades por un mapa de Go: quedan en orden alfabético
    return {name: _property(properties[name]) for name in sorted(properties)}


def _sorted(value: Any) -> Any:
    if isinstance(value, dict):
        return {k: _sorted(value[k]) for k in sorted(value)}
    if isinstance(value, list):
        return [_sorted(v) for v in value]
    return value


def tool_text(tool: Row) -> str:
    """Una tool tal como la imprime Ollama: solo los campos que conoce, en su orden."""
    function = tool["function"]
    params = function["parameters"]
    parameters: Row = {"type": params.get("type", "object")}
    if params.get("required"):
        parameters["required"] = params["required"]
    parameters["properties"] = _properties(params.get("properties", {}))
    body: Row = {"name": function["name"]}
    if function.get("description"):
        body["description"] = function["description"]
    body["parameters"] = parameters
    return go_json({"type": "function", "function": body})


def _arguments(raw: str | Row) -> str:
    # Igual que las propiedades: Ollama los reescribe con las claves ordenadas
    return go_json(_sorted(json.loads(raw) if isinstance(raw, str) else raw))


def _header(role: str) -> str:
    return f"<|start_header_id|>{role}<|end_header_id|>\n\n"


def segments(messages: list[Row], tools: list[Row]) -> list[tuple[str, bool]]:
    """Trozos de texto y si cuentan para la pérdida (solo lo que escribe el asistente)."""
    parts: list[tuple[str, bool]] = []
    for message in messages:
        role = message["role"]
        if role == "system":
            text = message["content"]
            if tools:
                listed = "\n".join(tool_text(t) for t in tools)
                text += f"\n\n{TOOLS_HEADER}\n{listed}"
            parts.append((_header("system") + text + "<|eot_id|>", False))
        elif role == "user":
            parts.append((_header("user") + message["content"] + "<|eot_id|>", False))
        elif role == "tool":
            parts.append((_header("ipython") + message["content"] + "<|eot_id|>", False))
        else:
            parts.append((_header("assistant"), False))
            calls = message.get("tool_calls") or []
            text = "".join(
                f'{{"name": "{c["function"]["name"]}", "parameters": '
                f"{_arguments(c['function']['arguments'])}}}"
                for c in calls
            )
            parts.append(((text or message["content"]) + "<|eot_id|>", True))
    return parts


def render_prompt(messages: list[Row], tools: list[Row]) -> str:
    """Prompt para generar la siguiente respuesta del asistente."""
    return "".join(text for text, _ in segments(messages, tools)) + _header("assistant")
