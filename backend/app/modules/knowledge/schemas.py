"""Esquemas de entrada y salida de la base de conocimiento."""

from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field

DocumentSource = Literal["faq", "politicas", "documento"]


class DocumentIn(BaseModel):
    source: DocumentSource = "faq"
    title: str = Field(default="", max_length=120)
    text: str = Field(min_length=3, max_length=50_000)


class ChunkOut(BaseModel):
    id: UUID
    source: str
    content: str
    metadata: dict[str, Any]
    created_at: datetime
    embedded: bool


class KnowledgeOut(BaseModel):
    chunks: list[ChunkOut]
    total: int
    embedded: int


class AddedOut(BaseModel):
    chunks: int
    embedded: int | None


class ReindexOut(BaseModel):
    menu_chunks: int
    embedded: int | None
