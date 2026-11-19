import pytest

from app.core.errors import DomainError
from app.modules.staff import service
from tests.fakes.auth import with_auth
from tests.fakes.data import OTHER_RESTAURANT, RESTAURANT, demo_db


def test_invite_creates_account_profile_and_one_time_password():
    db = with_auth(demo_db())
    invited = service.invite_staff(db, RESTAURANT, "nuevo@cocinia.test", "Ana", "waiter")
    assert invited["role"] == "waiter" and len(invited["temporary_password"]) >= 12
    [listed] = service.list_staff(db, RESTAURANT)
    assert listed["email"] == "nuevo@cocinia.test" and "temporary_password" not in listed


def test_existing_email_is_not_reused():
    db = with_auth(demo_db(), "ya@existe.test")
    with pytest.raises(DomainError) as exc:
        service.invite_staff(db, RESTAURANT, "ya@existe.test", "Otro", "kitchen")
    assert exc.value.code == "email_in_use"


def test_admin_cannot_change_self_and_updates_are_scoped():
    db = with_auth(demo_db())
    member = service.invite_staff(db, RESTAURANT, "m@c.test", "Mozo", "waiter")
    with pytest.raises(DomainError) as exc:
        service.update_staff(db, RESTAURANT, member["id"], member["id"], {"is_active": False})
    assert exc.value.code == "cannot_change_self"
    with pytest.raises(DomainError):
        service.update_staff(db, OTHER_RESTAURANT, "admin", member["id"], {"is_active": False})
    updated = service.update_staff(db, RESTAURANT, "admin", member["id"], {"is_active": False})
    assert updated["is_active"] is False
