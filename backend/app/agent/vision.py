import base64
import json
import re
from decimal import Decimal

from pydantic import BaseModel, Field, ValidationError, field_validator

from app.agent.llm import LLMClient
from app.core.errors import DomainError
from app.core.money import Money
from app.modules.menu.schemas import ALLERGENS

MAX_ITEMS = 80

PROMPT = (
    "Lee la foto de esta carta de restaurante y devuelve SOLO un JSON con la forma "
    '{"items": [{"name": str, "category": str, "price": number, "description": str, '
    '"ingredients": [str], "allergens": [str]}]}. '
    "Precio en número sin símbolo. Usa la categoría que aparece en la carta. "
    f"Alérgenos solo de esta lista y solo si se deducen con seguridad: {', '.join(ALLERGENS)}. "
    "Si un dato no aparece, deja el texto vacío o la lista vacía; no inventes."
)


class ImportedItem(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    category: str = Field(default="", max_length=60)
    price: Money = Field(ge=0, max_digits=10, decimal_places=2)
    description: str = Field(default="", max_length=500)
    ingredients: list[str] = Field(default_factory=list, max_length=40)
    allergens: list[str] = Field(default_factory=list)

    @field_validator("price", mode="before")
    @classmethod
    def round_price(cls, value: object) -> Decimal:
        return Decimal(str(value)).quantize(Decimal("0.01"))

    @field_validator("allergens")
    @classmethod
    def known_allergens(cls, value: list[str]) -> list[str]:
        # Un alérgeno fuera del vocabulario rompería el filtro exacto del agente
        return [a for a in value if a in ALLERGENS]


class ImportedMenu(BaseModel):
    items: list[ImportedItem] = Field(max_length=MAX_ITEMS)


def _json_block(text: str) -> str:
    fenced = re.search(r"```(?:json)?\s*(\{.*\})\s*```", text, re.DOTALL)
    return fenced.group(1) if fenced else text[text.find("{") : text.rfind("}") + 1]


def parse_menu(text: str) -> list[ImportedItem]:
    try:
        raw = json.loads(_json_block(text))
    except json.JSONDecodeError as exc:
        raise DomainError(
            "unreadable_menu", "No pude leer la carta; prueba con una foto más nítida"
        ) from exc
    valid = []
    for item in raw.get("items", [])[:MAX_ITEMS]:
        try:
            valid.append(ImportedItem.model_validate(item))
        except ValidationError:
            continue
    if not valid:
        raise DomainError("unreadable_menu", "No encontré platos con nombre y precio en la foto")
    return valid


async def read_menu_photo(llm: LLMClient, image: bytes, mime: str) -> list[ImportedItem]:
    data_url = f"data:{mime};base64,{base64.b64encode(image).decode()}"
    return parse_menu(await llm.describe_image(PROMPT, data_url))
