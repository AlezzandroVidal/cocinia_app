from datetime import UTC, datetime, timedelta

from app.modules.orders import timing
from tests.fakes.data import CHICHA, LOMO, RESTAURANT, SOLD_OUT, TABLE, demo_db

NOW = datetime(2026, 12, 5, 20, 0, tzinfo=UTC)


def served(db, item, minutes, days_ago=1):
    sent = NOW - timedelta(days=days_ago)
    order_id = f"h-{len(db.rows('orders'))}"
    db.table("orders").insert(
        {"id": order_id, "restaurant_id": RESTAURANT, "table_id": TABLE, "status": "served",
         "created_at": sent.isoformat(), "ready_at": (sent + timedelta(minutes=minutes)).isoformat()}
    ).execute()  # fmt: skip
    db.table("order_items").insert(
        {"order_id": order_id, "restaurant_id": RESTAURANT, "menu_item_id": item, "quantity": 1}
    ).execute()


def test_menu_times_without_enough_history():
    db = demo_db()
    served(db, LOMO, 40)
    typical = timing.dish_minutes(db, RESTAURANT, NOW)
    assert typical[LOMO] == {"minutes": 18, "basis": "carta"}
    assert typical[SOLD_OUT] == {"minutes": timing.DEFAULT_MINUTES, "basis": "estimado"}


def test_history_scales_every_dish_by_kitchen_pace():
    db = demo_db()
    # La cocina tarda 1,5 veces lo de la carta (lomo: 18 → 27); la chicha no se contagia del lomo
    for _ in range(timing.MIN_SAMPLES):
        served(db, LOMO, 27)
    served(db, CHICHA, 30, days_ago=40)
    typical = timing.dish_minutes(db, RESTAURANT, NOW)
    assert typical[LOMO] == {"minutes": 27, "basis": "historial"}
    assert typical[CHICHA] == {"minutes": 3, "basis": "historial"}


def test_pace_is_clamped():
    db = demo_db()
    for _ in range(timing.MIN_SAMPLES):
        served(db, LOMO, 300)
    assert timing.dish_minutes(db, RESTAURANT, NOW)[LOMO]["minutes"] == 36


def test_estimate_uses_slowest_dish_queue_and_elapsed_time():
    typical = {LOMO: {"minutes": 18, "basis": "carta"}, CHICHA: {"minutes": 2, "basis": "carta"}}
    order = {
        "status": "pending",
        "created_at": (NOW - timedelta(minutes=6)).isoformat(),
        "items": [{"menu_item_id": LOMO}, {"menu_item_id": CHICHA}],
    }
    # 18 del lomo + 2 pedidos por delante × 2 − 6 ya esperados = 16
    result = timing.estimate(order, typical, 2, NOW)
    assert (result["remaining_min"], result["remaining_max"]) == (13, 21)
    assert result["minutes_since_sent"] == 6 and not result["running_late"]


def test_late_orders_and_finished_orders():
    typical = {LOMO: {"minutes": 18, "basis": "carta"}}
    late = {"status": "preparing", "created_at": (NOW - timedelta(minutes=40)).isoformat(),
            "items": [{"menu_item_id": LOMO}]}  # fmt: skip
    assert timing.estimate(late, typical, 0, NOW)["running_late"] is True
    assert timing.estimate({**late, "status": "ready"}, typical, 0, NOW)["remaining"] is None


def test_kitchen_load_is_described_in_words():
    assert [timing.kitchen_load(n) for n in (0, 3, 9)] == ["baja", "media", "alta"]
