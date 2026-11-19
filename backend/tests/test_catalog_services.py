import pytest

from app.core.errors import DomainError
from app.core.pagination import Page
from app.modules.calls import service as calls
from app.modules.menu import service as menu
from app.modules.tables import service as tables
from tests.fakes.data import LOMO, OTHER_RESTAURANT, QR, RESTAURANT, TABLE, demo_db, demo_session


def test_new_tables_continue_numbering():
    rows = tables.create_tables(demo_db(), RESTAURANT, 3, 2)
    assert [r["number"] for r in rows] == [5, 6, 7]


def test_cannot_deactivate_table_in_use():
    with pytest.raises(DomainError) as exc:
        tables.deactivate_table(demo_db(), RESTAURANT, TABLE)
    assert exc.value.code == "table_in_use"


def test_regenerate_qr_changes_token():
    db = demo_db()
    assert tables.regenerate_qr(db, RESTAURANT, TABLE)["qr_token"] != QR


def test_table_from_other_restaurant_is_not_found():
    with pytest.raises(DomainError):
        tables.regenerate_qr(demo_db(), OTHER_RESTAURANT, TABLE)


def test_public_menu_groups_by_category_and_keeps_loose_items():
    groups = menu.public_menu(demo_db(), RESTAURANT)
    assert [g["name"] for g in groups] == ["Platos", "Otros"]
    assert {i["name"] for i in groups[0]["items"]} == {"Lomo saltado", "Trucha"}


def test_set_availability_scoped_to_restaurant():
    with pytest.raises(DomainError):
        menu.set_availability(demo_db(), OTHER_RESTAURANT, LOMO, False)


def test_repeated_call_is_not_duplicated():
    db = demo_db()
    first = calls.create_call(db, RESTAURANT, demo_session(), "bill")
    second = calls.create_call(db, RESTAURANT, demo_session(), "bill")
    assert first["id"] == second["id"]
    open_calls = calls.list_open_calls(db, RESTAURANT, Page(50, 0))
    assert [(c["kind"], c["table_number"]) for c in open_calls] == [("bill", 4)]


def test_resolve_call_once():
    db = demo_db()
    call = calls.create_call(db, RESTAURANT, demo_session(), "waiter")
    calls.resolve_call(db, RESTAURANT, call["id"])
    with pytest.raises(DomainError):
        calls.resolve_call(db, RESTAURANT, call["id"])


def test_new_tables_get_a_free_grid_slot():
    rows = tables.create_tables(demo_db(), RESTAURANT, 2, 4)
    assert [(r["pos_x"], r["pos_y"]) for r in rows] == [(640, 40), (790, 40)]


def test_save_layout_moves_tables_of_the_restaurant_only():
    db = demo_db()
    layout = [
        {"id": TABLE, "pos_x": 300, "pos_y": 200, "width": 120, "height": 90, "shape": "round"}
    ]
    [table] = tables.save_layout(db, RESTAURANT, layout)
    assert (table["pos_x"], table["shape"]) == (300, "round")
    with pytest.raises(DomainError):
        tables.save_layout(db, OTHER_RESTAURANT, layout)
