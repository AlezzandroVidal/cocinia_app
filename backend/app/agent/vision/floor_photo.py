"""Lee el plano del salón desde una foto y propone mesas numeradas."""

from typing import Literal

from pydantic import BaseModel, Field, ValidationError

from app.agent.llm.client import LLMClient
from app.agent.vision.image_reading import describe_photo, load_json
from app.core.errors import DomainError
from app.modules.tables.schemas import PLAN_HEIGHT, PLAN_WIDTH

MAX_TABLES = 60
MIN_SIDE, MAX_SIDE = 40, 300
# Mesas cuya altura difiere menos que esto se leen como una misma fila
ROW_BAND = 80

PROMPT = (
    "Mira esta foto o plano de un salón de restaurante y ubica cada mesa vista desde arriba. "
    'Devuelve SOLO un JSON {"tables": [{"x": number, "y": number, "width": number, '
    '"height": number, "shape": "square" | "round"}]}. '
    "x, y son la esquina superior izquierda; width y height el tamaño; todo normalizado de 0 a 1 "
    "respecto a la imagen. Ignora sillas, barras y muebles que no sean mesas. "
    'Si no ves mesas devuelve {"tables": []}.'
)


class SeenTable(BaseModel):
    x: float = Field(ge=0, le=1)
    y: float = Field(ge=0, le=1)
    width: float = Field(gt=0, le=1)
    height: float = Field(gt=0, le=1)
    shape: Literal["square", "round"] = "square"


class ProposedTable(BaseModel):
    pos_x: float
    pos_y: float
    width: float
    height: float
    shape: Literal["square", "round"]


def _clamp(value: float, low: float, high: float) -> float:
    return round(min(max(value, low), high))


def to_plan(seen: SeenTable) -> ProposedTable:
    """Pasa una mesa vista en la foto a coordenadas del plano."""
    width = _clamp(seen.width * PLAN_WIDTH, MIN_SIDE, MAX_SIDE)
    height = _clamp(seen.height * PLAN_HEIGHT, MIN_SIDE, MAX_SIDE)
    if seen.shape == "round":
        width = height = max(width, height)
    return ProposedTable(
        pos_x=_clamp(seen.x * PLAN_WIDTH, 0, PLAN_WIDTH - width),
        pos_y=_clamp(seen.y * PLAN_HEIGHT, 0, PLAN_HEIGHT - height),
        width=width,
        height=height,
        shape=seen.shape,
    )


def reading_order(tables: list[ProposedTable]) -> list[ProposedTable]:
    """Ordena las mesas por filas, de izquierda a derecha."""
    # Así la mesa 1 queda arriba a la izquierda y la numeración sigue las filas del salón
    rows: list[list[ProposedTable]] = []
    for table in sorted(tables, key=lambda t: t.pos_y):
        if rows and table.pos_y - rows[-1][0].pos_y < ROW_BAND:
            rows[-1].append(table)
        else:
            rows.append([table])
    return [t for row in rows for t in sorted(row, key=lambda t: t.pos_x)]


def parse_floor(text: str) -> list[ProposedTable]:
    """Valida las mesas que devolvió el LLM."""
    raw = load_json(text)
    if raw is None:
        raise DomainError("unreadable_floor", "No pude leer el salón; prueba con otra foto")
    seen = []
    for item in raw.get("tables", [])[:MAX_TABLES]:
        try:
            seen.append(SeenTable.model_validate(item))
        except ValidationError:
            continue
    if not seen:
        raise DomainError("unreadable_floor", "No encontré mesas en la foto")
    return reading_order([to_plan(s) for s in seen])


async def read_floor_photo(llm: LLMClient, image: bytes, mime: str) -> list[ProposedTable]:
    """Mesas propuestas a partir de una foto del salón."""
    return parse_floor(await describe_photo(llm, PROMPT, image, mime))
