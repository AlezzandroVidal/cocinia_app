from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, File, UploadFile
from pydantic import BaseModel, Field
from supabase import Client

from app.agent.llm import LLMClient, LLMUnavailableError, get_llm
from app.agent.vision import MAX_ITEMS, ImportedItem, read_menu_photo
from app.core.deps import Actor, require_roles
from app.core.errors import DomainError, llm_unavailable
from app.db.client import get_db, run_db
from app.modules.knowledge.indexing import embed_if_possible, rebuild_menu_chunks
from app.modules.menu.importing import import_items

router = APIRouter(prefix="/menu", tags=["menu"])

Db = Annotated[Client, Depends(get_db)]
Admin = Annotated[Actor, Depends(require_roles("admin"))]
Llm = Annotated[LLMClient, Depends(get_llm)]
MAX_PHOTO_BYTES = 5 * 1024 * 1024
PHOTO_TYPES = ("image/jpeg", "image/png", "image/webp")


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
    if file.content_type not in PHOTO_TYPES:
        raise DomainError("unsupported_file", "Sube una foto JPEG, PNG o WebP")
    image = await file.read(MAX_PHOTO_BYTES + 1)
    if len(image) > MAX_PHOTO_BYTES:
        raise DomainError("file_too_large", "La foto supera 5 MB")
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
