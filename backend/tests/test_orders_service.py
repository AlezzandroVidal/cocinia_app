import pytest

from app.core.errors import DomainError
from app.core.pagination import Page
from app.modules.orders import service
from tests.fakes.data import (
    CHICHA,
    LOMO,
    OTHER_RESTAURANT,
    RESTAURANT,
    SOLD_OUT,
    demo_db,
    demo_session,
)


def test_adding_same_dish_and_note_merges_quantity():
    db = demo_db()
    service.add_item(db, RESTAURANT, demo_session(), LOMO, 1, None)
    view = service.add_item(db, RESTAURANT, demo_session(), LOMO, 1, None)
    assert [(i["name"], i["quantity"]) for i in view["items"]] == [("Lomo saltado", 2)]
    assert float(view["total"]) == 84.0


def test_different_note_is_a_new_line():
    db = demo_db()
    service.add_item(db, RESTAURANT, demo_session(), LOMO, 1, None)
    view = service.add_item(db, RESTAURANT, demo_session(), LOMO, 1, "sin cebolla")
    assert len(view["items"]) == 2


def test_order_note_is_kept_on_the_draft_and_sent_with_it():
    db = demo_db()
    service.add_item(db, RESTAURANT, demo_session(), LOMO, 1, None)
    view = service.set_draft_notes(db, RESTAURANT, demo_session(), "Es un cumpleaños")
    assert view["notes"] == "Es un cumpleaños"
    sent = service.confirm(db, RESTAURANT, view["id"], demo_session()["id"])
    assert sent["notes"] == "Es un cumpleaños"


def test_price_is_copied_from_menu():
    db = demo_db()
    service.add_item(db, RESTAURANT, demo_session(), CHICHA, 1, None)
    db.rows("menu_items")[1]["price"] = 99.0
    assert db.rows("order_items")[0]["unit_price"] == "12.00"


def test_sold_out_dish_is_rejected():
    with pytest.raises(DomainError) as exc:
        service.add_item(demo_db(), RESTAURANT, demo_session(), SOLD_OUT, 1, None)
    assert exc.value.code == "item_unavailable"


def test_dish_from_other_restaurant_is_not_found():
    with pytest.raises(DomainError) as exc:
        service.add_item(demo_db(), OTHER_RESTAURANT, demo_session(), LOMO, 1, None)
    assert exc.value.code == "not_found"


def test_confirm_is_idempotent():
    db = demo_db()
    draft = service.add_item(db, RESTAURANT, demo_session(), LOMO, 2, None)
    first = service.confirm(db, RESTAURANT, draft["id"], demo_session()["id"])
    second = service.confirm(db, RESTAURANT, draft["id"], demo_session()["id"])
    assert first["status"] == second["status"] == "pending"
    assert len(db.rows("orders")) == 1


def test_confirm_empty_order_fails():
    db = demo_db()
    draft = service.add_item(db, RESTAURANT, demo_session(), LOMO, 1, None)
    service.remove_item(db, demo_session(), draft["items"][0]["id"])
    with pytest.raises(DomainError) as exc:
        service.confirm(db, RESTAURANT, draft["id"], None)
    assert exc.value.code == "empty_order"


def test_customer_cannot_confirm_other_session_order():
    db = demo_db()
    draft = service.add_item(db, RESTAURANT, demo_session(), LOMO, 1, None)
    with pytest.raises(DomainError):
        service.confirm(db, RESTAURANT, draft["id"], "otra-sesion")


def test_kitchen_flow_and_invalid_transition():
    db = demo_db()
    draft = service.add_item(db, RESTAURANT, demo_session(), LOMO, 1, None)
    service.confirm(db, RESTAURANT, draft["id"], None)
    service.change_status(db, RESTAURANT, draft["id"], "preparing", "kitchen")
    with pytest.raises(DomainError) as exc:
        service.change_status(db, RESTAURANT, draft["id"], "served", "kitchen")
    assert exc.value.code == "invalid_transition"


def test_list_filters_by_status_and_restaurant():
    db = demo_db()
    draft = service.add_item(db, RESTAURANT, demo_session(), LOMO, 1, None)
    service.confirm(db, RESTAURANT, draft["id"], None)
    page = Page(limit=50, offset=0)
    assert len(service.list_orders(db, RESTAURANT, ["pending"], page)) == 1
    assert service.list_orders(db, RESTAURANT, ["ready"], page) == []
    assert service.list_orders(db, OTHER_RESTAURANT, [], page) == []
    assert service.list_orders(db, RESTAURANT, [], page)[0]["table_number"] == 4


def test_order_lines_carry_the_dish_photo_for_the_kitchen():
    db = demo_db()
    db.rows("menu_items")[0]["image_url"] = "https://img/lomo.jpg"
    draft = service.add_item(db, RESTAURANT, demo_session(), LOMO, 1, None)
    service.confirm(db, RESTAURANT, draft["id"], None)
    line = service.list_orders(db, RESTAURANT, ["pending"], Page(limit=5, offset=0))[0]["items"][0]
    assert (line["name"], line["image_url"]) == ("Lomo saltado", "https://img/lomo.jpg")
