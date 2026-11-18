from dataclasses import dataclass
from typing import Annotated

from fastapi import Query

MAX_PAGE_SIZE = 100


@dataclass(frozen=True)
class Page:
    limit: int
    offset: int

    @property
    def last(self) -> int:
        return self.offset + self.limit - 1


def page_params(
    limit: Annotated[int, Query(ge=1, le=MAX_PAGE_SIZE)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> Page:
    return Page(limit, offset)
