import argparse

from supabase import Client
from supabase_auth.errors import AuthApiError

from app.db.client import get_db

ROLES = ("admin", "waiter", "kitchen")
USERS_PAGE_SIZE = 200


def _find_user_id(db: Client, email: str) -> str:
    users = db.auth.admin.list_users(per_page=USERS_PAGE_SIZE)
    match = next((u for u in users if (u.email or "").lower() == email.lower()), None)
    if match is None:
        raise LookupError(f"No se encontró el usuario {email}")
    return match.id


def _get_or_create_user(db: Client, email: str, password: str) -> str:
    try:
        attributes = {"email": email, "password": password, "email_confirm": True}
        return db.auth.admin.create_user(attributes).user.id
    except AuthApiError as exc:
        if exc.code != "email_exists":
            raise
        # «Crea o actualiza»: la contraseña indicada debe quedar vigente también si ya existía
        user_id = _find_user_id(db, email)
        db.auth.admin.update_user_by_id(user_id, {"password": password})
        return user_id


def ensure_staff(
    db: Client, email: str, password: str, role: str, name: str, restaurant: str
) -> str:
    restaurant_id = (
        db.table("restaurants").select("id").eq("slug", restaurant).single().execute().data["id"]
    )
    user_id = _get_or_create_user(db, email, password)
    profile = {"id": user_id, "restaurant_id": restaurant_id, "role": role, "full_name": name}
    db.table("profiles").upsert(profile).execute()
    return user_id


def main() -> None:
    parser = argparse.ArgumentParser(description="Crea o actualiza un usuario del personal")
    parser.add_argument("--email", required=True)
    parser.add_argument("--password", required=True)
    parser.add_argument("--role", required=True, choices=ROLES)
    parser.add_argument("--name", required=True)
    parser.add_argument("--restaurant", default="demo")
    args = parser.parse_args()
    user_id = ensure_staff(
        get_db(), args.email, args.password, args.role, args.name, args.restaurant
    )
    print(f"{args.email} → {args.role} ({user_id})")


if __name__ == "__main__":
    main()
