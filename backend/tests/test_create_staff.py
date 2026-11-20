from types import SimpleNamespace
from unittest.mock import MagicMock

from supabase_auth.errors import AuthApiError

from scripts.create_staff import ensure_staff


def make_db() -> MagicMock:
    db = MagicMock()
    db.table.return_value.select.return_value.eq.return_value.single.return_value.execute.return_value.data = {  # noqa: E501
        "id": "rest-1"
    }
    return db


def upserted_profile(db: MagicMock) -> dict:
    return db.table.return_value.upsert.call_args.args[0]


def test_creates_user_and_profile():
    db = make_db()
    db.auth.admin.create_user.return_value = SimpleNamespace(user=SimpleNamespace(id="user-1"))

    user_id = ensure_staff(db, "a@cocinia.test", "secret1", "admin", "Admin", "demo")

    assert user_id == "user-1"
    assert upserted_profile(db) == {
        "id": "user-1",
        "restaurant_id": "rest-1",
        "role": "admin",
        "full_name": "Admin",
    }


def test_reuses_existing_user():
    db = make_db()
    db.auth.admin.create_user.side_effect = AuthApiError("exists", 422, "email_exists")
    db.auth.admin.list_users.return_value = [SimpleNamespace(id="user-9", email="M@cocinia.test")]

    user_id = ensure_staff(db, "m@cocinia.test", "secret1", "waiter", "Mozo", "demo")

    assert user_id == "user-9"
    assert upserted_profile(db)["role"] == "waiter"
    db.auth.admin.update_user_by_id.assert_called_once_with("user-9", {"password": "secret1"})
