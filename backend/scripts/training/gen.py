"""Azar reproducible y vocabulario para variar las frases de los ejemplos."""

import random
import re
from dataclasses import dataclass
from datetime import date
from typing import Any, TypeVar

T = TypeVar("T")
Row = dict[str, Any]


@dataclass
class Gen:
    rng: random.Random
    test: bool
    today: date

    def say(self, options: list[T]) -> T:
        # La última variante de cada lista solo aparece en la prueba: mide generalización
        return options[-1] if self.test else self.rng.choice(options[:-1])

    def pick(self, options: list[T]) -> T:
        return self.rng.choice(options)

    def sample(self, options: list[T], k: int) -> list[T]:
        return self.rng.sample(options, min(k, len(options)))


def query_for(dish: Row) -> str:
    return re.sub(r"\(.*?\)", "", dish["name"]).strip().lower()


def money(value: Any) -> str:
    return f"S/ {float(value):.2f}"


def listing(items: list[Row], limit: int = 3) -> str:
    return "\n".join(f"- {i['name']} ({money(i['price'])})" for i in items[:limit])


class SkipExampleError(Exception):
    """El escenario no aplica a este mundo: el ejemplo se descarta."""


def find(result: Row, dish: Row) -> Row:
    for item in result["items"]:
        if item["name"] == dish["name"]:
            return item
    raise SkipExampleError(f"{dish['name']} no aparece en la búsqueda")


ALLERGEN_WORDS = {
    "mani": "maní",
    "gluten": "gluten",
    "lacteos": "lácteos",
    "huevo": "huevo",
    "pescado": "pescado",
    "soya": "soya",
    "frutos_secos": "frutos secos",
    "crustaceos": "crustáceos",
    "moluscos": "moluscos",
    "sesamo": "ajonjolí",
    "sulfitos": "sulfitos",
    "mostaza": "mostaza",
}
# Fuera del vocabulario: la tool responde unknown_allergens y el agente deriva al personal
UNKNOWN_ALLERGENS = ["kiwi", "fresa", "durazno", "canela", "ajo", "maíz", "mango"]

NAMES = ["Lucía", "Carlos", "Ana", "Jorge", "María", "Diego", "Rosa", "Pedro", "Valeria", "Luis"]
