from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded
from starlette.exceptions import HTTPException as StarletteHTTPException


class DomainError(Exception):
    def __init__(self, code: str, detail: str, status_code: int = status.HTTP_400_BAD_REQUEST):
        super().__init__(detail)
        self.code = code
        self.detail = detail
        self.status_code = status_code


def not_found(detail: str = "No encontrado") -> DomainError:
    return DomainError("not_found", detail, status.HTTP_404_NOT_FOUND)


def conflict(code: str, detail: str) -> DomainError:
    return DomainError(code, detail, status.HTTP_409_CONFLICT)


def unauthorized(detail: str = "No autenticado") -> HTTPException:
    return HTTPException(status.HTTP_401_UNAUTHORIZED, {"detail": detail, "code": "unauthorized"})


def forbidden(detail: str = "Sin permiso") -> HTTPException:
    return HTTPException(status.HTTP_403_FORBIDDEN, {"detail": detail, "code": "forbidden"})


def llm_unavailable() -> HTTPException:
    return HTTPException(
        status.HTTP_503_SERVICE_UNAVAILABLE,
        {"detail": "El asistente no está disponible ahora", "code": "llm_unavailable"},
    )


def _body(detail: str, code: str) -> dict[str, str]:
    return {"detail": detail, "code": code}


async def _http_error(_: Request, exc: StarletteHTTPException) -> JSONResponse:
    body = exc.detail if isinstance(exc.detail, dict) else _body(str(exc.detail), "error")
    return JSONResponse(body, status_code=exc.status_code)


async def _domain_error(_: Request, exc: DomainError) -> JSONResponse:
    return JSONResponse(_body(exc.detail, exc.code), status_code=exc.status_code)


async def _validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
    first = exc.errors()[0] if exc.errors() else {}
    field = ".".join(str(part) for part in first.get("loc", [])[1:])
    detail = f"Dato inválido: {field}" if field else "Datos inválidos"
    return JSONResponse(_body(detail, "invalid_arguments"), status_code=422)


async def _rate_limited(_: Request, __: RateLimitExceeded) -> JSONResponse:
    return JSONResponse(_body("Demasiadas solicitudes, espera un momento", "rate_limited"), 429)


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(StarletteHTTPException, _http_error)
    app.add_exception_handler(DomainError, _domain_error)
    app.add_exception_handler(RequestValidationError, _validation_error)
    app.add_exception_handler(RateLimitExceeded, _rate_limited)
