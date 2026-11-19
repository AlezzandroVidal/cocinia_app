import secrets
from typing import Any

from supabase import Client
from supabase_auth.errors import AuthApiError

from app.core.errors import conflict, not_found

Row = dict[str, Any]
COLUMNS = "id, full_name, role, is_active, created_at"
USERS_PAGE_SIZE = 200


def _emails(db: Client) -> dict[str, str]:
    return {u.id: u.email for u in db.auth.admin.list_users(per_page=USERS_PAGE_SIZE)}


def list_staff(db: Client, restaurant_id: str) -> list[Row]:
    profiles = (
        db.table("profiles")
        .select(COLUMNS)
        .eq("restaurant_id", restaurant_id)
        .order("full_name")
        .execute()
        .data
    )
    emails = _emails(db) if profiles else {}
    return [{**p, "email": emails.get(p["id"])} for p in profiles]


def invite_staff(db: Client, restaurant_id: str, email: str, full_name: str, role: str) -> Row:
    password = secrets.token_urlsafe(9)
    try:
        attributes = {"email": email, "password": password, "email_confirm": True}
        user = db.auth.admin.create_user(attributes).user
    except AuthApiError as exc:
        # No se reutilizan cuentas existentes: podría mover a alguien de otro restaurante
        if exc.code == "email_exists":
            raise conflict("email_in_use", "Ese correo ya tiene una cuenta") from exc
        raise
    profile = {"id": user.id, "restaurant_id": restaurant_id, "role": role, "full_name": full_name}
    row = db.table("profiles").insert(profile).execute().data[0]
    return {**row, "email": email, "temporary_password": password}


def update_staff(db: Client, restaurant_id: str, actor_id: str, staff_id: str, changes: Row) -> Row:
    if staff_id == actor_id:
        raise conflict("cannot_change_self", "No puedes cambiar tu propio rol ni desactivarte")
    rows = (
        db.table("profiles")
        .update(changes)
        .eq("id", staff_id)
        .eq("restaurant_id", restaurant_id)
        .execute()
        .data
    )
    if not rows:
        raise not_found("Persona no encontrada")
    return {**rows[0], "email": _emails(db).get(staff_id)}
