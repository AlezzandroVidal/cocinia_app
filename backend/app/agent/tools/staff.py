"""Tools del admin para gestionar personal: listar, invitar y desactivar."""

from typing import Any, Literal

from pydantic import BaseModel, EmailStr, Field

from app.agent.tools.context import ToolContext
from app.agent.tools.registry import Tool
from app.agent.tools.shared import ADMIN, confirm_action
from app.core.errors import not_found
from app.db.client import run_db
from app.modules.staff import service as staff

ROLE_LABEL = {"admin": "administrador", "waiter": "mozo", "kitchen": "cocina"}


class NoArgs(BaseModel):
    pass


# admin · lista el personal · sin confirmación
async def list_staff(ctx: ToolContext, _: NoArgs) -> dict[str, Any]:
    people = await run_db(lambda: staff.list_staff(ctx.db, ctx.restaurant_id))
    return {
        "staff": [
            {
                "name": p["full_name"],
                "email": p["email"],
                "role": p["role"],
                "active": p["is_active"],
            }
            for p in people
        ]
    }


class InviteArgs(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=80)
    role: Literal["admin", "waiter", "kitchen"]


# admin · invita a una persona · confirma el admin
async def invite_staff(ctx: ToolContext, args: InviteArgs) -> dict[str, Any]:
    # La contraseña temporal solo la ve quien confirma: no pasa por el chat ni por el historial
    return confirm_action(
        f"Invitar a {args.full_name} como {ROLE_LABEL[args.role]}",
        f"Se crea la cuenta {args.email} con una contraseña temporal.",
        "POST",
        "/staff",
        args.model_dump(mode="json"),
    )


class DeactivateArgs(BaseModel):
    email: EmailStr


# admin · desactiva a una persona · confirma el admin
async def deactivate_staff(ctx: ToolContext, args: DeactivateArgs) -> dict[str, Any]:
    people = await run_db(lambda: staff.list_staff(ctx.db, ctx.restaurant_id))
    person = next((p for p in people if (p["email"] or "").lower() == args.email.lower()), None)
    if person is None:
        raise not_found("No hay nadie del personal con ese correo")
    return confirm_action(
        f"Desactivar a {person['full_name']}",
        "Ya no podrá ingresar; su historial se conserva y puedes reactivarlo luego.",
        "PATCH",
        f"/staff/{person['id']}",
        {"is_active": False},
    )


TOOLS = [
    Tool(
        "list_staff",
        "Lista al personal con rol y estado.",
        NoArgs,
        list_staff,
        ADMIN,
        "Revisando el personal…",
    ),
    Tool(
        "invite_staff",
        "Prepara la invitación de una persona al personal; el admin la confirma.",
        InviteArgs,
        invite_staff,
        ADMIN,
        "Preparando la invitación…",
    ),
    Tool(
        "deactivate_staff",
        "Prepara la desactivación de una persona por su correo; el admin la confirma.",
        DeactivateArgs,
        deactivate_staff,
        ADMIN,
        "Preparando el cambio…",
    ),
]
