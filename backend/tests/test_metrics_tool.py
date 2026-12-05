import json

from app.agent.tools import build_registry
from app.agent.tools.context import ToolContext
from app.agent.tools.metrics import _change
from app.modules.orders import service as orders
from tests.fakes.data import CHICHA, LOMO, RESTAURANT, demo_db, demo_session

registry = build_registry()


async def chart(db, metric, period="today"):
    ctx = ToolContext(db=db, restaurant_id=RESTAURANT, role="admin", user_id="u-admin")
    return await registry.run(
        ctx, "metrics_chart", json.dumps({"metric": metric, "period": period})
    )


def sell(db, dish, quantity):
    draft = orders.add_item(db, RESTAURANT, demo_session(), dish, quantity, None)
    orders.confirm(db, RESTAURANT, draft["id"], None)


async def test_kpis_show_today_figures_for_the_chat():
    db = demo_db()
    sell(db, LOMO, 2)
    result = await chart(db, "kpis")
    kpis = {k["label"]: k for k in result["ui"]["data"]["kpis"]}
    assert result["ui"]["type"] == "chart" and result["ui"]["data"]["kind"] == "kpis"
    assert kpis["Pedidos"]["value"] == 1 and kpis["Plato estrella"]["value"] == "Lomo saltado"
    assert kpis["Ventas"]["change"] is None


async def test_bars_and_timeline_series():
    db = demo_db()
    sell(db, CHICHA, 3)
    top = await chart(db, "top_dishes")
    assert top["ui"]["data"]["kind"] == "bar"
    assert top["points"] == [{"label": "Chicha morada", "value": 3}]
    week = await chart(db, "sales_by_day", "week")
    assert week["ui"]["data"]["kind"] == "line" and len(week["points"]) == 7


def test_change_against_previous_period():
    assert _change(150, 100) == 50.0 and _change(5, 0) is None
