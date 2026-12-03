"""Pares en español de OASST1 para mantener la fluidez general."""

import csv
import random
import sys
from pathlib import Path
from typing import Any

Row = dict[str, Any]
MAX_ANSWER_CHARS = 1500
GENERIC_SYSTEM = "Eres un asistente útil. Responde en español, claro y breve."


def _accepted(row: Row) -> bool:
    return row["deleted"] == "False" and row["review_result"] == "True"


def spanish_pairs(rows: list[Row]) -> list[Row]:
    """Pregunta inicial en español + la respuesta mejor valorada de OASST1."""
    prompts = {
        r["message_id"]: r["text"]
        for r in rows
        if r["lang"] == "es" and r["role"] == "prompter" and not r["parent_id"] and _accepted(r)
    }
    examples = []
    for r in rows:
        if (
            r["role"] == "assistant"
            and r["parent_id"] in prompts
            and r["rank"] in ("0", "0.0")
            and _accepted(r)
            and len(r["text"]) <= MAX_ANSWER_CHARS
        ):
            examples.append(
                {
                    "scenario": "oasst1-es",
                    "messages": [
                        {"role": "system", "content": GENERIC_SYSTEM},
                        {"role": "user", "content": prompts[r["parent_id"]]},
                        {"role": "assistant", "content": r["text"]},
                    ],
                    "tools": [],
                }
            )
    return examples


def load_oasst(path: Path, limit: int, rng: random.Random) -> list[Row]:
    csv.field_size_limit(sys.maxsize)
    with path.open(encoding="utf-8") as handle:
        examples = spanish_pairs(list(csv.DictReader(handle)))
    return rng.sample(examples, min(limit, len(examples)))
