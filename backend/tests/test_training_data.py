import json

from scripts.training import model_card
from scripts.training.build import generate, write_splits
from scripts.training.data.external import spanish_pairs
from tests.fakes.data import RESTAURANT, demo_db

KNOWLEDGE = [
    "Pagos: aceptamos efectivo, tarjetas y Yape.",
    "Mascotas: se admiten mascotas pequeñas solo en la terraza.",
    "Estacionamiento: no tenemos estacionamiento propio.",
    "Delivery: no hacemos delivery.",
    "Horario: martes a domingo de 12:00 a 23:00.",
]


def snapshot():
    tables = demo_db().tables
    data = {
        name: tables.get(name, [])
        for name in ("restaurants", "menu_categories", "menu_items", "dining_tables")
    }
    data["restaurants"] = [r for r in data["restaurants"] if r["id"] == RESTAURANT]
    data["dining_tables"] = [t for t in data["dining_tables"] if t["restaurant_id"] == RESTAURANT]
    data["knowledge_chunks"] = [
        {
            "id": f"k{i}",
            "restaurant_id": RESTAURANT,
            "source": "faq",
            "content": text,
            "metadata": {},
        }
        for i, text in enumerate(KNOWLEDGE)
    ]
    return data


async def test_examples_mirror_the_runner_and_only_use_allowed_tools():
    examples = await generate(snapshot(), 80, test=False, seed=3)
    assert len(examples) == 80
    for example in examples:
        allowed = {t["function"]["name"] for t in example["tools"]}
        messages = example["messages"]
        assert messages[0]["role"] == "system" and messages[1]["role"] == "user"
        assert messages[-1]["role"] == "assistant" and messages[-1]["content"]
        pending = None
        for message in messages[1:]:
            if message.get("tool_calls"):
                call = message["tool_calls"][0]
                assert call["function"]["name"] in allowed
                json.loads(call["function"]["arguments"])
                pending = call["id"]
            elif message["role"] == "tool":
                assert message["tool_call_id"] == pending
                assert "ui" not in json.loads(message["content"])


async def test_generation_is_reproducible_and_test_split_differs():
    first = await generate(snapshot(), 20, test=False, seed=5)
    again = await generate(snapshot(), 20, test=False, seed=5)
    held_out = await generate(snapshot(), 20, test=True, seed=5)
    assert [e["messages"][1] for e in first] == [e["messages"][1] for e in again]
    train_questions = {e["messages"][1]["content"] for e in first}
    assert not train_questions & {e["messages"][1]["content"] for e in held_out}


def test_splits_are_written_with_stats(tmp_path):
    rows = [{"scenario": "faq", "messages": [], "tools": []}]
    stats = write_splits({"train": rows, "validation": [], "test": rows}, tmp_path)
    assert stats["train"] == {"total": 1, "faq": 1}
    assert (tmp_path / "test.jsonl").read_text().count("\n") == 1


def test_oasst_keeps_best_spanish_answer_only():
    base = {"deleted": "False", "review_result": "True", "lang": "es", "parent_id": ""}
    rows = [
        {**base, "message_id": "p1", "role": "prompter", "text": "¿Qué es un ceviche?", "rank": ""},
        {
            **base,
            "message_id": "a1",
            "parent_id": "p1",
            "role": "assistant",
            "text": "Un plato de pescado.",
            "rank": "0.0",
        },
        {
            **base,
            "message_id": "a2",
            "parent_id": "p1",
            "role": "assistant",
            "text": "Peor respuesta",
            "rank": "1.0",
        },
        {**base, "message_id": "p2", "role": "prompter", "text": "What?", "lang": "en", "rank": ""},
    ]
    [example] = spanish_pairs(rows)
    assert example["messages"][2]["content"] == "Un plato de pescado."


def test_model_card_averages_the_curve_and_compares_scenarios():
    log = [
        {"loss": 1.0, "step": 10},
        {"loss": 0.5, "step": 50},
        {"eval_loss": 0.02, "step": 50},
        {"loss": 0.3, "step": 60},
    ]
    assert model_card.loss_curve(log) == [
        {"step": 50, "train": 0.75, "validation": 0.02},
        {"step": 100, "train": 0.3, "validation": None},
    ]
    overall = {"n": 1, "decision": 1.0, "tool": 1.0, "args_exact": 1.0}
    metrics = {
        "base": {"overall": overall, "by_scenario": {"faq": {"tool": 0.5}}},
        "finetuned": {"overall": overall, "by_scenario": {"faq": {"tool": 1.0}}},
        "training": {"base_model": "llama", "epochs": 2, "runtime_s": 600, "log": log},
    }
    stats = {"train": {"total": 10, "faq": 4, "oasst1-es": 6}, "test": {"total": 2}}
    card = model_card.build_card(metrics, stats)
    assert card["dataset"]["own"] == 4 and card["dataset"]["external"] == 6
    assert card["scenarios"] == [
        {
            "key": "faq",
            "label": "Preguntas frecuentes",
            "train_examples": 4,
            "base_tool": 0.5,
            "tuned_tool": 1.0,
        }
    ]
    assert card["runtime_minutes"] == 10 and card["steps"] == 60
