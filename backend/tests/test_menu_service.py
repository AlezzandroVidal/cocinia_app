import pytest
from postgrest.exceptions import APIError

from app.core.errors import DomainError
from app.modules.menu import service as menu
from tests.fakes.data import LOMO, OTHER_RESTAURANT, RESTAURANT, demo_db


def test_category_crud_is_scoped_to_restaurant():
    db = demo_db()
    created = menu.create_category(db, RESTAURANT, {"name": "Postres", "sort_order": 3})
    assert (
        menu.update_category(db, RESTAURANT, created["id"], {"name": "Dulces"})["name"] == "Dulces"
    )
    with pytest.raises(DomainError):
        menu.update_category(db, OTHER_RESTAURANT, created["id"], {"name": "Robado"})
    menu.delete_category(db, RESTAURANT, created["id"])
    with pytest.raises(DomainError):
        menu.delete_category(db, RESTAURANT, created["id"])


def test_item_lookup_listing_and_delete():
    db = demo_db()
    assert menu.get_item(db, RESTAURANT, LOMO)["name"] == "Lomo saltado"
    with pytest.raises(DomainError):
        menu.get_item(db, OTHER_RESTAURANT, LOMO)
    menu.set_availability(db, RESTAURANT, LOMO, False)
    assert LOMO not in {i["id"] for i in menu.list_items(db, RESTAURANT, only_available=True)}
    menu.delete_item(db, RESTAURANT, LOMO)
    with pytest.raises(DomainError):
        menu.delete_item(db, RESTAURANT, LOMO)


class FailingQuery:
    def __init__(self, code):
        self.code = code

    def execute(self):
        raise APIError({"code": self.code, "message": "boom"})


@pytest.mark.parametrize(("code", "expected"), [("23505", "duplicate_name"), ("23503", "in_use")])
def test_database_constraints_become_friendly_conflicts(code, expected):
    with pytest.raises(DomainError) as error:
        menu._write(lambda: FailingQuery(code))
    assert error.value.code == expected


def test_unknown_database_errors_are_not_hidden():
    with pytest.raises(APIError):
        menu._write(lambda: FailingQuery("XX000"))
