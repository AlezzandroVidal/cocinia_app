from typing import Annotated

from fastapi import APIRouter, Depends, File, UploadFile
from pydantic import BaseModel

from app.agent.llm.client import LLMClient, LLMUnavailableError, get_llm
from app.agent.vision.floor_photo import ProposedTable, read_floor_photo
from app.core.deps import Actor, require_roles
from app.core.errors import llm_unavailable
from app.core.photos import read_photo

router = APIRouter(prefix="/tables", tags=["tables"])

Admin = Annotated[Actor, Depends(require_roles("admin"))]
Llm = Annotated[LLMClient, Depends(get_llm)]


class LayoutProposal(BaseModel):
    tables: list[ProposedTable]


@router.post("/layout-from-photo")
async def propose_layout(
    actor: Admin, llm: Llm, file: Annotated[UploadFile, File()]
) -> LayoutProposal:
    image = await read_photo(file)
    try:
        return LayoutProposal(tables=await read_floor_photo(llm, image, file.content_type))
    except LLMUnavailableError as exc:
        raise llm_unavailable() from exc
