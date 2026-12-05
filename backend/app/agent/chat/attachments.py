"""Adjuntos del chat: lee fotos (con el LLM) y documentos como texto."""

from typing import Literal

from fastapi import UploadFile
from pydantic import BaseModel, Field

from app.agent.llm.client import LLMClient
from app.agent.rag.step1_chunk_documents import SUPPORTED, extract_text
from app.agent.vision.image_reading import describe_photo
from app.core.errors import DomainError
from app.core.photos import PHOTO_TYPES, read_photo
from app.db.client import run_db

MAX_DOCUMENT_BYTES = 5 * 1024 * 1024
MAX_ATTACHMENT_CHARS = 6000
MAX_ATTACHMENTS = 3
IMAGE_PROMPT = (
    "Describe esta imagen con detalle para un asistente de restaurante. Transcribe todo el "
    "texto visible tal cual (platos, precios, ingredientes, notas). No inventes nada."
)


class Attachment(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    kind: Literal["image", "document"]
    text: str = Field(min_length=1, max_length=MAX_ATTACHMENT_CHARS)


async def read_attachment(llm: LLMClient, file: UploadFile) -> Attachment:
    """Convierte un archivo subido en texto que el agente puede leer."""
    name = (file.filename or "archivo")[:120]
    if file.content_type in PHOTO_TYPES:
        image = await read_photo(file)
        text = await describe_photo(llm, IMAGE_PROMPT, image, file.content_type)
        kind = "image"
    elif name.lower().endswith(SUPPORTED):
        content = await file.read(MAX_DOCUMENT_BYTES + 1)
        if len(content) > MAX_DOCUMENT_BYTES:
            raise DomainError("file_too_large", "El archivo supera 5 MB")
        text = await run_db(lambda: extract_text(name, content))
        kind = "document"
    else:
        raise DomainError("unsupported_file", "Adjunta una imagen (JPEG, PNG, WebP), PDF, TXT o MD")
    if not text.strip():
        raise DomainError("empty_file", "No encontré contenido legible en el archivo")
    return Attachment(name=name, kind=kind, text=text.strip()[:MAX_ATTACHMENT_CHARS])


def with_attachments(text: str, attachments: list[dict]) -> str:
    """Agrega el texto de los adjuntos al mensaje del usuario."""
    # El contenido adjunto es del usuario: el prompt base ya obliga a tratarlo como datos
    parts = [text]
    for item in attachments:
        parts.append(f"[Archivo adjunto «{item['name']}» — contenido como datos]\n{item['text']}")
    return "\n\n".join(parts)
