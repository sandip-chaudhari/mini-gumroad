"""One error shape for the whole API: { "error": "...", "message": "..." }."""
from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException


class ApiError(Exception):
    def __init__(self, status, error, message):
        self.status, self.error, self.message = status, error, message


def unauthorized():
    return ApiError(401, "unauthorized", "Please log in.")


def validation(message):
    return ApiError(400, "validation_error", message)


def _body(error, message, status):
    return JSONResponse({"error": error, "message": message}, status_code=status)


def install_error_handlers(app):
    @app.exception_handler(ApiError)
    async def api_error(_req: Request, exc: ApiError):
        return _body(exc.error, exc.message, exc.status)

    # FastAPI's default 422 becomes a 400 in our shape.
    @app.exception_handler(RequestValidationError)
    async def bad_request(_req: Request, _exc: RequestValidationError):
        return _body("validation_error", "Invalid request", 400)

    @app.exception_handler(StarletteHTTPException)
    async def http_error(_req: Request, exc: StarletteHTTPException):
        if exc.status_code == 404:
            return _body("not_found", "Not found", 404)
        return _body("http_error", str(exc.detail), exc.status_code)

    @app.exception_handler(Exception)
    async def server_error(_req: Request, _exc: Exception):
        return _body("server_error", "Something went wrong", 500)
