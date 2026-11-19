from types import SimpleNamespace
from uuid import uuid4

from supabase_auth.errors import AuthApiError


class FakeAuthAdmin:
    def __init__(self, *emails: str) -> None:
        self.users = [SimpleNamespace(id=str(uuid4()), email=e) for e in emails]

    def create_user(self, attributes):
        if any(u.email == attributes["email"] for u in self.users):
            raise AuthApiError("exists", 422, "email_exists")
        user = SimpleNamespace(id=str(uuid4()), email=attributes["email"])
        self.users.append(user)
        return SimpleNamespace(user=user)

    def list_users(self, **_):
        return self.users


def with_auth(db, *emails: str):
    db.auth = SimpleNamespace(admin=FakeAuthAdmin(*emails))
    return db
