"""Paso 1 del RAG · Extrae el texto de un archivo y lo corta en fragmentos de ~300 palabras."""

from io import BytesIO

from pypdf import PdfReader
from pypdf.errors import PdfReadError

from app.core.errors import DomainError

# ~300 palabras ≈ 400 tokens; el solapamiento evita cortar una idea entre dos fragmentos
CHUNK_WORDS = 300
OVERLAP_WORDS = 40
SUPPORTED = (".txt", ".md", ".pdf")


def chunk_text(text: str, size: int = CHUNK_WORDS, overlap: int = OVERLAP_WORDS) -> list[str]:
    """Corta un texto en fragmentos con solapamiento."""
    words = text.split()
    if len(words) <= size:
        return [" ".join(words)] if words else []
    step = size - overlap
    return [" ".join(words[i : i + size]) for i in range(0, len(words) - overlap, step)]


def extract_text(filename: str, content: bytes) -> str:
    """Texto plano de un PDF, TXT o MD."""
    if filename.lower().endswith(".pdf"):
        try:
            reader = PdfReader(BytesIO(content))
            return "\n".join(page.extract_text() or "" for page in reader.pages)
        except PdfReadError as exc:
            raise DomainError("invalid_file", "No se pudo leer el PDF") from exc
    return content.decode("utf-8", errors="replace")
