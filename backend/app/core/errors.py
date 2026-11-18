from fastapi import HTTPException, Request, status
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException


def unauthorized(detail: str = "No autenticado") -> HTTPException:
    return HTTPException(status.HTTP_401_UNAUTHORIZED, {"detail": detail, "code": "unauthorized"})


def forbidden(detail: str = "Sin permiso") -> HTTPException:
    return HTTPException(status.HTTP_403_FORBIDDEN, {"detail": detail, "code": "forbidden"})


async def http_error_handler(_: Request, exc: StarletteHTTPException) -> JSONResponse:
    body = exc.detail if isinstance(exc.detail, dict) else {"detail": exc.detail, "code": "error"}
    return JSONResponse(body, status_code=exc.status_code)


def llm_unavailable() -> HTTPException:
    return HTTPException(
        status.HTTP_503_SERVICE_UNAVAILABLE,
        {"detail": "El asistente no está disponible ahora", "code": "llm_unavailable"},
    )
