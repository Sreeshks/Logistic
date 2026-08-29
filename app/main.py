from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.v1.router import api_router
from app.core.config import get_settings
from app.core.database import SessionLocal
from app.services.auth_service import seed_initial_super_admin
from app.utils.response import error_response

settings = get_settings()
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    try:
        settings.upload_dir.mkdir(parents=True, exist_ok=True)
    except Exception as exc:
        logger.warning(f"Upload directory setup skipped: {exc}")

    try:
        db = SessionLocal()
        seed_initial_super_admin(db)
    except Exception as exc:
        logger.warning(f"Seed super admin skipped or failed during startup: {exc}")
    finally:
        try:
            db.close()
        except Exception:
            pass
    yield


app = FastAPI(
    title=settings.app_name,
    debug=settings.debug,
    version="0.1.0",
    description="Backend API for the logistics company website and admin panel.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

try:
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    if settings.upload_dir.exists():
        app.mount("/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")
except Exception as exc:
    logger.warning(f"Could not mount static uploads directory: {exc}")


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(_: Request, exc: StarletteHTTPException) -> JSONResponse:
    if exc.status_code == 404:
        return JSONResponse(status_code=404, content=error_response("Resource not found", "NOT_FOUND"))
    return JSONResponse(
        status_code=exc.status_code,
        content=error_response(str(exc.detail), "HTTP_ERROR"),
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_: Request, __: RequestValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content=error_response("Request validation failed", "VALIDATION_ERROR"),
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(_: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled application error", exc_info=exc)
    return JSONResponse(
        status_code=500,
        content=error_response("An unexpected server error occurred", "INTERNAL_SERVER_ERROR"),
    )


@app.get("/", summary="Root endpoint")
def root_endpoint() -> dict:
    return {
        "status": "online",
        "message": "Logistics API is running successfully",
        "docs": "/docs",
        "version": "1.0.0",
    }


app.include_router(api_router, prefix="/api/v1")
app.include_router(api_router, prefix="/v1")

