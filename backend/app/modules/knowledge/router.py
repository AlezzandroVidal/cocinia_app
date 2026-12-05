"""Endpoints del admin para la base de conocimiento del RAG.

Subir un documento = Paso 1 (extraer y fragmentar) + Paso 2 (vectorizar)."""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, Response, UploadFile
from supabase import Client

from app.agent.llm.client import LLMClient, get_llm
from app.agent.rag.reindex import reindex_menu
from app.agent.rag.step1_chunk_documents import SUPPORTED, extract_text
from app.agent.rag.step2_embed_chunks import embed_if_possible
from app.core.deps import Actor, require_roles
from app.core.errors import DomainError
from app.db.client import get_db, run_db
from app.modules.knowledge import service
from app.modules.knowledge.schemas import (
    AddedOut,
    DocumentIn,
    DocumentSource,
    KnowledgeOut,
    ReindexOut,
)

router = APIRouter(prefix="/knowledge", tags=["knowledge"])

Db = Annotated[Client, Depends(get_db)]
Admin = Annotated[Actor, Depends(require_roles("admin"))]
Llm = Annotated[LLMClient, Depends(get_llm)]
MAX_UPLOAD_BYTES = 5 * 1024 * 1024


@router.get("")
async def list_chunks(actor: Admin, db: Db) -> KnowledgeOut:
    return await run_db(lambda: service.list_chunks(db, actor.restaurant_id))


async def _add(
    db: Client, llm: LLMClient, rid: str, source: str, title: str, text: str
) -> AddedOut:
    """Fragmenta y guarda el texto (Paso 1) y luego lo vectoriza (Paso 2).

    Lo usan la subida de archivos y save_to_knowledge cuando el admin confirma."""
    count = await run_db(lambda: service.add_document(db, rid, source, title, text))
    return AddedOut(chunks=count, embedded=await embed_if_possible(db, llm, rid))


@router.post("", status_code=201)
async def add_document(body: DocumentIn, actor: Admin, db: Db, llm: Llm) -> AddedOut:
    return await _add(db, llm, actor.restaurant_id, body.source, body.title, body.text)


@router.post("/upload", status_code=201)
async def upload_document(
    actor: Admin,
    db: Db,
    llm: Llm,
    file: Annotated[UploadFile, File()],
    source: Annotated[DocumentSource, Form()] = "documento",
) -> AddedOut:
    name = file.filename or ""
    if not name.lower().endswith(SUPPORTED):
        raise DomainError("unsupported_file", "Sube un archivo .txt, .md o .pdf")
    # ── 1. Leer el archivo y extraer su texto ─────────────────────────
    content = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(content) > MAX_UPLOAD_BYTES:
        raise DomainError("file_too_large", "El archivo supera 5 MB")
    text = await run_db(lambda: extract_text(name, content))
    if not text.strip():
        raise DomainError("empty_file", "No se encontró texto en el archivo")
    # ── 2. Fragmentar, guardar y vectorizar ───────────────────────────
    title = name.rsplit(".", 1)[0]
    return await _add(db, llm, actor.restaurant_id, source, title, text)


@router.delete("/{chunk_id}", status_code=204)
async def delete_chunk(chunk_id: UUID, actor: Admin, db: Db) -> Response:
    await run_db(lambda: service.delete_chunk(db, actor.restaurant_id, str(chunk_id)))
    return Response(status_code=204)


@router.post("/reindex")
async def reindex(actor: Admin, db: Db, llm: Llm) -> ReindexOut:
    """Rehace los fragmentos de la carta y vectoriza todo lo pendiente."""
    rid = actor.restaurant_id
    menu = await reindex_menu(db, llm, rid)
    # Además vectoriza documentos que quedaron pendientes (p. ej. si Gemini no respondió)
    return ReindexOut(menu_chunks=menu, embedded=await embed_if_possible(db, llm, rid))
