from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, Request, Response
from supabase import Client

from app.agent.llm.client import LLMClient, get_llm
from app.agent.rag.reindex import reindex_menu, reindex_menu_item
from app.core.deps import STAFF, Actor, require_roles
from app.core.rate_limit import limiter, public_limit
from app.db.client import get_db, run_db
from app.modules.menu import service
from app.modules.menu.schemas import (
    AvailabilityIn,
    CategoryIn,
    CategoryOut,
    CategoryUpdate,
    ItemIn,
    ItemOut,
    ItemUpdate,
    PublicCategory,
)

router = APIRouter(tags=["menu"])

Db = Annotated[Client, Depends(get_db)]
Staff = Annotated[Actor, Depends(require_roles(*STAFF))]
Admin = Annotated[Actor, Depends(require_roles("admin"))]
Guest = Annotated[Actor, Depends(require_roles("customer", "visitor"))]
Llm = Annotated[LLMClient, Depends(get_llm)]


@router.get("/menu/categories")
async def list_categories(actor: Staff, db: Db) -> list[CategoryOut]:
    return await run_db(lambda: service.list_categories(db, actor.restaurant_id))


@router.post("/menu/categories", status_code=201)
async def create_category(body: CategoryIn, actor: Admin, db: Db) -> CategoryOut:
    data = body.model_dump(mode="json")
    return await run_db(lambda: service.create_category(db, actor.restaurant_id, data))


@router.patch("/menu/categories/{category_id}")
async def update_category(
    category_id: UUID, body: CategoryUpdate, actor: Admin, db: Db, llm: Llm, tasks: BackgroundTasks
) -> CategoryOut:
    data = body.model_dump(mode="json", exclude_unset=True)
    rid = actor.restaurant_id
    category = await run_db(lambda: service.update_category(db, rid, str(category_id), data))
    # RAG: cada fragmento de plato lleva el nombre de su categoría
    tasks.add_task(reindex_menu, db, llm, rid)
    return category


@router.delete("/menu/categories/{category_id}", status_code=204)
async def delete_category(
    category_id: UUID, actor: Admin, db: Db, llm: Llm, tasks: BackgroundTasks
) -> Response:
    await run_db(lambda: service.delete_category(db, actor.restaurant_id, str(category_id)))
    # RAG: sus platos quedan «sin categoría» y sus fragmentos deben decirlo
    tasks.add_task(reindex_menu, db, llm, actor.restaurant_id)
    return Response(status_code=204)


@router.get("/menu/items")
async def list_items(actor: Staff, db: Db) -> list[ItemOut]:
    return await run_db(lambda: service.list_items(db, actor.restaurant_id))


@router.post("/menu/items", status_code=201)
async def create_item(
    body: ItemIn, actor: Admin, db: Db, llm: Llm, tasks: BackgroundTasks
) -> ItemOut:
    data = body.model_dump(mode="json")
    item = await run_db(lambda: service.create_item(db, actor.restaurant_id, data))
    # RAG: pasos 1 + 2 para este plato, sin hacer esperar al admin
    tasks.add_task(reindex_menu_item, db, llm, actor.restaurant_id, item["id"])
    return item


@router.patch("/menu/items/{item_id}")
async def update_item(
    item_id: UUID, body: ItemUpdate, actor: Admin, db: Db, llm: Llm, tasks: BackgroundTasks
) -> ItemOut:
    data = body.model_dump(mode="json", exclude_unset=True)
    item = await run_db(lambda: service.update_item(db, actor.restaurant_id, str(item_id), data))
    # RAG: pasos 1 + 2 para este plato, sin hacer esperar al admin
    tasks.add_task(reindex_menu_item, db, llm, actor.restaurant_id, str(item_id))
    return item


@router.delete("/menu/items/{item_id}", status_code=204)
async def delete_item(
    item_id: UUID, actor: Admin, db: Db, llm: Llm, tasks: BackgroundTasks
) -> Response:
    await run_db(lambda: service.delete_item(db, actor.restaurant_id, str(item_id)))
    # RAG: pasos 1 + 2 para este plato, sin hacer esperar al admin
    tasks.add_task(reindex_menu_item, db, llm, actor.restaurant_id, str(item_id))
    return Response(status_code=204)


@router.patch("/menu/items/{item_id}/availability")
async def set_availability(item_id: UUID, body: AvailabilityIn, actor: Staff, db: Db) -> ItemOut:
    rid = actor.restaurant_id
    return await run_db(lambda: service.set_availability(db, rid, str(item_id), body.available))


@router.get("/public/menu")
@limiter.limit(public_limit)
async def public_menu(request: Request, actor: Guest, db: Db) -> list[PublicCategory]:
    return await run_db(lambda: service.public_menu(db, actor.restaurant_id))
