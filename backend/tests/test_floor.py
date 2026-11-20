import pytest

from app.core.errors import DomainError
from app.modules.tables import floor
from tests.fakes.data import OTHER_RESTAURANT, RESTAURANT, SESSION, TABLE, demo_db

BOX = {"pos_x": 100, "pos_y": 100, "width": 90, "height": 90, "rotation": 0}
GROUND = {"key": "p1", "name": "Primer piso", "level": 0}


def table(number: int, floor_key: str = "p1", **extra):
    base = {"number": number, "seats": 4, "shape": "square", "area": "indoor", "floor": floor_key}
    return base | BOX | extra


def plan(tables, elements=(), floors=(GROUND,)):
    return {"floors": list(floors), "tables": list(tables), "elements": list(elements)}


def close_session(db):
    next(s for s in db.rows("table_sessions") if s["id"] == SESSION)["closed_at"] = "2026-11-18"


def test_a_new_restaurant_starts_with_one_floor_holding_its_tables():
    result = floor.get_floor(demo_db(), RESTAURANT)
    [first] = result["floors"]
    assert first["name"] == "Primer piso"
    assert {t["floor_id"] for t in result["tables"]} == {first["id"]}


def test_saves_floors_tables_and_elements_and_removes_empty_floors():
    db = demo_db()
    ground = floor.get_floor(db, RESTAURANT)["floors"][0]["id"]
    upstairs = {"key": "nuevo", "name": "Segundo piso", "level": 1}
    bar = {"kind": "bar", "label": "Barra", "floor": "nuevo"} | BOX | {"width": 300}
    result = floor.save_floor(
        db,
        RESTAURANT,
        plan(
            [table(1, ground, id=TABLE, seats=6, rotation=90), table(4, "nuevo", shape="round")],
            [bar],
            [GROUND | {"key": ground}, upstairs],
        ),
    )
    names = {f["id"]: f["name"] for f in result["floors"]}
    by_number = {t["number"]: t for t in result["tables"]}
    assert sorted(names.values()) == ["Primer piso", "Segundo piso"]
    assert (by_number[1]["seats"], by_number[1]["rotation"]) == (6, 90)
    assert names[by_number[4]["floor_id"]] == "Segundo piso"
    assert names[result["elements"][0]["floor_id"]] == "Segundo piso"

    again = floor.save_floor(
        db, RESTAURANT, plan([table(1, ground, id=TABLE)], [], [GROUND | {"key": ground}])
    )
    assert len(again["floors"]) == 1 and again["elements"] == []
    other = [t for t in db.rows("dining_tables") if t["restaurant_id"] == OTHER_RESTAURANT]
    assert other and all(t["is_active"] for t in other)


def test_removing_a_table_deactivates_it_unless_it_has_guests():
    db = demo_db()
    with pytest.raises(DomainError) as error:
        floor.save_floor(db, RESTAURANT, plan([table(9)]))
    assert error.value.code == "table_in_use"
    close_session(db)
    result = floor.save_floor(db, RESTAURANT, plan([table(4)]))
    old = next(t for t in db.rows("dining_tables") if t["id"] == TABLE)
    assert old["is_active"] is False and old["number"] != 4
    assert [t["number"] for t in result["tables"]] == [4]


def test_rejects_repeated_numbers_unknown_floors_and_foreign_tables():
    db = demo_db()
    with pytest.raises(DomainError):
        floor.save_floor(db, RESTAURANT, plan([table(1), table(1)]))
    with pytest.raises(DomainError):
        floor.save_floor(db, RESTAURANT, plan([table(1, "otro")]))
    with pytest.raises(DomainError):
        floor.save_floor(db, OTHER_RESTAURANT, plan([table(1, id=TABLE)]))
