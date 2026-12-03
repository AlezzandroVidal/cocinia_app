import json

from app.agent.tools import build_registry
from scripts.training.kaggle_shared.offline_eval import first_step, parse_call, score, summarize
from scripts.training.kaggle_shared.prompt_format import go_json, render_prompt, segments, tool_text


def schema(name):
    return next(s for s in build_registry().schemas("customer") if s["function"]["name"] == name)


def test_go_json_matches_go_encoding():
    assert go_json({"a": 30.0, "b": "<ají & más>", "c": [1.5]}) == (
        '{"a":30,"b":"\\u003cají \\u0026 más\\u003e","c":[1.5]}'
    )


def test_tools_keep_only_the_fields_ollama_knows_in_its_order():
    tool = json.loads(tool_text(schema("search_menu")))
    max_price = tool["function"]["parameters"]["properties"]["max_price"]
    assert max_price == {"anyOf": [{"type": "number"}, {"type": "null"}]}
    query = tool["function"]["parameters"]["properties"]["query"]
    assert list(query) == ["type", "description"]
    properties = list(tool["function"]["parameters"]["properties"])
    assert properties == sorted(properties)
    item = json.loads(tool_text(schema("add_order_item")))["function"]["parameters"]
    assert list(item) == ["type", "required", "properties"]


def test_only_assistant_turns_are_trainable():
    messages = [
        {"role": "system", "content": "S"},
        {"role": "user", "content": "Hola"},
        {
            "role": "assistant",
            "content": "",
            "tool_calls": [
                {
                    "id": "c1",
                    "function": {
                        "name": "search_menu",
                        "arguments": '{"query": "lomo", "max_price": 40.0}',
                    },
                }
            ],
        },
        {"role": "tool", "tool_call_id": "c1", "content": '{"items": []}'},
        {"role": "assistant", "content": "No hay."},
    ]
    parts = segments(messages, [schema("search_menu")])
    trainable = [text for text, train in parts if train]
    assert trainable == [
        '{"name": "search_menu", "parameters": {"max_price":40,"query":"lomo"}}<|eot_id|>',
        "No hay.<|eot_id|>",
    ]
    assert "Herramientas disponibles" in parts[0][0] and "<|start_header_id|>ipython" in parts[4][0]
    prompt = render_prompt(messages[:2], [])
    assert prompt.endswith("<|start_header_id|>assistant<|end_header_id|>\n\n")
    assert "Herramientas" not in prompt


def test_offline_score_compares_first_decision():
    example = {
        "messages": [
            {"role": "system", "content": "S"},
            {"role": "user", "content": "Soy alérgico al maní"},
            {
                "role": "assistant",
                "content": "",
                "tool_calls": [
                    {
                        "function": {
                            "name": "search_menu",
                            "arguments": '{"exclude_allergens": ["mani"]}',
                        }
                    }
                ],
            },
        ]
    }
    context, expected = first_step(example)
    assert len(context) == 2
    exact = score(
        expected, '{"name": "search_menu", "parameters": {"exclude_allergens": ["mani"]}}'
    )
    assert exact == {"expects_tool": True, "decision_ok": True, "tool_ok": True, "args_ok": True}
    wrong = score(expected, "Te recomiendo el lomo.")
    assert not wrong["decision_ok"] and not wrong["tool_ok"]
    assert parse_call("texto {roto") is None
    assert score({"role": "assistant", "content": "Hola"}, "Hola")["decision_ok"]
    summary = summarize([("allergy", exact), ("allergy", wrong)])
    assert summary["overall"] == {"n": 2, "decision": 0.5, "tool": 0.5, "args_exact": 0.5}
