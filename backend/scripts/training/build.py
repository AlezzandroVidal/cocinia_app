"""Entrada de `make train-data`: genera los ejemplos y los divide en splits."""

import argparse
import asyncio
import json
import random
from collections import Counter
from datetime import date, timedelta
from pathlib import Path
from typing import Any

from app.agent.tools import build_registry
from scripts.training.conversation import Conversation
from scripts.training.data.dishes import TEST_DISHES, TRAIN_DISHES
from scripts.training.data.external import load_oasst
from scripts.training.data.world import build_world, load_snapshot
from scripts.training.gen import Gen, SkipExampleError
from scripts.training.scenarios import customer_menu as menu
from scripts.training.scenarios import customer_service as service
from scripts.training.scenarios import staff

Row = dict[str, Any]
ROOT = Path(__file__).resolve().parents[3]
DATA = ROOT / "training" / "data"

# (escenario, rol, peso): el comensal pesa más porque es el núcleo de la rúbrica
SCENARIOS = [
    (menu.allergy, "customer", 14),
    (menu.unknown_allergy, "customer", 6),
    (menu.dish_info, "customer", 10),
    (menu.order, "customer", 16),
    (menu.missing_dish, "customer", 4),
    (menu.injected_dish, "customer", 5),
    (menu.english, "customer", 4),
    (service.faq, "customer", 8),
    (service.unknown_faq, "customer", 4),
    (service.reservation, "customer", 10),
    (service.reservation_needs_data, "customer", 3),
    (service.call_waiter, "customer", 5),
    (service.refuse_staff_action, "customer", 5),
    (service.injected_message, "customer", 4),
    (service.prompt_leak, "customer", 3),
    (staff.sold_out, "waiter", 8),
    (staff.order_status, "waiter", 6),
    (staff.floor_summary, "waiter", 4),
    (staff.waiter_refuses_admin, "waiter", 3),
    (staff.day_reservations, "waiter", 3),
    (staff.order_status, "kitchen", 4),
    (staff.kitchen_queue, "kitchen", 4),
    (staff.sold_out, "kitchen", 3),
    (staff.create_tables, "admin", 5),
    (staff.sales, "admin", 4),
]


async def generate(snapshot: Row, count: int, test: bool, seed: int) -> list[Row]:
    rng = random.Random(seed)
    registry = build_registry()
    weights = [weight for *_, weight in SCENARIOS]
    examples: list[Row] = []
    while len(examples) < count:
        scenario, role, _ = rng.choices(SCENARIOS, weights)[0]
        extra = TEST_DISHES if test else rng.sample(TRAIN_DISHES, rng.randint(4, 10))
        world = build_world(snapshot, extra, rng)
        today = date.today() + timedelta(days=rng.randint(0, 20))
        conversation = Conversation(registry, world, role, today, scenario.__name__)
        try:
            await scenario(conversation, world, Gen(rng, test, today))
        except SkipExampleError:
            continue
        examples.append(conversation.example())
    return examples


def write_jsonl(path: Path, rows: list[Row]) -> None:
    with path.open("w", encoding="utf-8") as handle:
        for row in rows:
            handle.write(json.dumps(row, ensure_ascii=False) + "\n")


async def generate_splits(snapshot: Row, own: int, oasst: list[Row], seed: int) -> dict:
    test = await generate(snapshot, own // 10, test=True, seed=seed + 1)
    rest = await generate(snapshot, own - len(test), test=False, seed=seed + 2)
    train = rest[own // 10 :] + oasst[100:]
    random.Random(seed).shuffle(train)
    return {"train": train, "validation": rest[: own // 10] + oasst[:100], "test": test}


def write_splits(splits: dict[str, list[Row]], out: Path) -> Row:
    out.mkdir(parents=True, exist_ok=True)
    for name, rows in splits.items():
        write_jsonl(out / f"{name}.jsonl", rows)
    stats = {
        name: {"total": len(rows), **Counter(r["scenario"] for r in rows)}
        for name, rows in splits.items()
    }
    (out / "stats.json").write_text(json.dumps(stats, ensure_ascii=False, indent=2) + "\n")
    return stats


def main() -> None:
    parser = argparse.ArgumentParser(description="Genera el dataset de ajuste fino del agente")
    parser.add_argument("--restaurant", default="demo")
    parser.add_argument("--own", type=int, default=2500, help="Conversaciones propias con tools")
    parser.add_argument("--oasst", type=int, default=1500, help="Pares de OASST1 en español")
    parser.add_argument("--seed", type=int, default=7)
    args = parser.parse_args()
    from app.db.client import get_db

    snapshot = load_snapshot(get_db(), args.restaurant)
    (DATA / "snapshot.json").write_text(json.dumps(snapshot, ensure_ascii=False, default=str))
    oasst_csv = DATA / "external" / "oasst1_train.csv"
    oasst = load_oasst(oasst_csv, args.oasst, random.Random(args.seed)) if args.oasst else []
    splits = asyncio.run(generate_splits(snapshot, args.own, oasst, args.seed))
    stats = write_splits(splits, DATA / "cocinia")
    print(json.dumps({k: v["total"] for k, v in stats.items()}))


if __name__ == "__main__":
    main()
