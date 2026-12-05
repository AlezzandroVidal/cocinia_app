from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, File, UploadFile
from pydantic import BaseModel, Field
from supabase import Client

from app.agent.llm.client import LLMClient, LLMUnavailableError, get_llm
from app.agent.rag.step1_chunk_menu import rebuild_menu_chunks
from app.agent.rag.step2_embed_chunks import embed_if_possible
from app.agent.vision.menu_photo import MAX_ITEMS, ImportedItem, read_menu_photo
from app.core.deps import Actor, require_roles
from app.core.errors import llm_unavailable
from app.core.photos import read_photo
from app.db.client import get_db, run_db
from app.modules.menu.importing import import_items

router = APIRouter(prefix="/menu", tags=["menu"])

Db = Annotated[Client, Depends(get_db)]
Admin = Annotated[Actor, Depends(require_roles("admin"))]
Llm = Annotated[LLMClient, Depends(get_llm)]


class ImportPreview(BaseModel):
    items: list[ImportedItem]


class ImportIn(BaseModel):
    items: list[ImportedItem] = Field(min_length=1, max_length=MAX_ITEMS)


class ImportResult(BaseModel):
    created: int
    skipped: list[str]


@router.post("/import-image")
async def preview_from_photo(
    actor: Admin, llm: Llm, file: Annotated[UploadFile, File()]
) -> ImportPreview:
    image = await read_photo(file)
    try:
        return ImportPreview(items=await read_menu_photo(llm, image, file.content_type))
    except LLMUnavailableError as exc:
        raise llm_unavailable() from exc


async def _reindex(db: Client, llm: LLMClient, restaurant_id: str) -> None:
    await run_db(lambda: rebuild_menu_chunks(db, restaurant_id))
    await embed_if_possible(db, llm, restaurant_id)


@router.post("/import", status_code=201)
async def save_import(
    body: ImportIn, actor: Admin, db: Db, llm: Llm, tasks: BackgroundTasks
) -> ImportResult:
    items = [i.model_dump(mode="json") for i in body.items]
    result = await run_db(lambda: import_items(db, actor.restaurant_id, items))
    tasks.add_task(_reindex, db, llm, actor.restaurant_id)
    return result
