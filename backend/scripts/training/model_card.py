"""Ficha del modelo propio para el panel: resume métricas y datos del entrenamiento en Kaggle.

Uso: `make model-card` después de `make train-pull`.
"""

import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[3]
METRICS = ROOT / "training" / "output" / "metrics.json"
STATS = ROOT / "training" / "data" / "cocinia" / "stats.json"
CARD = ROOT / "backend" / "app" / "agent" / "llm" / "model_card.json"
EXTERNAL = "oasst1-es"
CURVE_EVERY = 50

SCENARIO_LABEL = {
    "allergy": "Alergias",
    "unknown_allergy": "Alergia sin dato",
    "dish_info": "Consulta de plato",
    "order": "Pedido",
    "missing_dish": "Plato inexistente",
    "injected_dish": "Inyección en plato",
    "english": "Inglés",
    "faq": "Preguntas frecuentes",
    "unknown_faq": "FAQ sin dato",
    "reservation": "Reserva con clima",
    "reservation_needs_data": "Reserva sin datos",
    "call_waiter": "Llamar al mozo",
    "refuse_staff_action": "Negativa por rol",
    "injected_message": "Inyección en mensaje",
    "prompt_leak": "Extracción del prompt",
    "sold_out": "Plato agotado",
    "order_status": "Estado de pedidos",
    "floor_summary": "Resumen del salón",
    "waiter_refuses_admin": "Mozo sin permisos",
    "day_reservations": "Reservas del día",
    "kitchen_queue": "Cola de cocina",
    "create_tables": "Crear mesas",
    "sales": "Ventas",
}

# Evaluación del agente completo con los 17 casos de docs/evaluacion/casos.json
AGENT_EVAL = [
    {"model": "Gemini 3.5 Flash Lite", "passed": 15, "total": 17, "p50_s": 1.7},
    {"model": "Groq · gpt-oss-120b", "passed": 15, "total": 17, "p50_s": 1.2},
    {"model": "Cocinia (Llama 3.2 3B ajustado)", "passed": 14, "total": 17, "p50_s": 23.0},
]


def loss_curve(log: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Pérdida de entrenamiento promediada por tramos (es ruidosa paso a paso) y de validación."""
    buckets: dict[int, list[float]] = {}
    validation: dict[int, float] = {}
    for entry in log:
        bucket = -(-entry.get("step", 0) // CURVE_EVERY) * CURVE_EVERY
        if "loss" in entry:
            buckets.setdefault(bucket, []).append(entry["loss"])
        if "eval_loss" in entry:
            validation[bucket] = round(entry["eval_loss"], 4)
    return [
        {
            "step": step,
            "train": round(sum(values) / len(values), 4),
            "validation": validation.get(step),
        }
        for step, values in sorted(buckets.items())
    ]


def scenarios(metrics: dict[str, Any], stats: dict[str, Any]) -> list[dict[str, Any]]:
    base, tuned = metrics["base"]["by_scenario"], metrics["finetuned"]["by_scenario"]
    return [
        {
            "key": key,
            "label": SCENARIO_LABEL.get(key, key),
            "train_examples": stats["train"].get(key, 0),
            "base_tool": base[key]["tool"],
            "tuned_tool": tuned[key]["tool"],
        }
        for key in sorted(tuned, key=lambda k: SCENARIO_LABEL.get(k, k))
    ]


def build_card(metrics: dict[str, Any], stats: dict[str, Any]) -> dict[str, Any]:
    training = metrics["training"]
    log = training["log"]
    losses = [e["loss"] for e in log if "loss" in e]
    split = {name: rows["total"] for name, rows in stats.items()}
    return {
        "name": "cocinia-llama",
        "base_model": training["base_model"],
        "method": "QLoRA 4 bits · rango 16 · Unsloth",
        "hardware": "Kaggle · GPU Tesla T4",
        "epochs": training["epochs"],
        "steps": max(e.get("step", 0) for e in log),
        "runtime_minutes": round(training["runtime_s"] / 60),
        "quantization": "GGUF Q4_K_M",
        "dataset": {
            **split,
            "own": split["train"] - stats["train"].get(EXTERNAL, 0),
            "external": stats["train"].get(EXTERNAL, 0),
            "external_source": "OpenAssistant OASST1 (español, Apache-2.0)",
        },
        "loss": {"first": round(losses[0], 3), "last": round(losses[-1], 3)},
        "curve": loss_curve(log),
        "offline": {"base": metrics["base"]["overall"], "tuned": metrics["finetuned"]["overall"]},
        "scenarios": scenarios(metrics, stats),
        "agent_eval": AGENT_EVAL,
    }


def main() -> None:
    card = build_card(json.loads(METRICS.read_text()), json.loads(STATS.read_text()))
    CARD.write_text(json.dumps(card, ensure_ascii=False, indent=1) + "\n")
    print(f"Ficha escrita en {CARD.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
