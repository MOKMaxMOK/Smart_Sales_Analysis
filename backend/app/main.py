from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError

from .api.v1.router import api_router
from .core.config import get_settings

settings = get_settings()
app = FastAPI(title="SalesAI Analytics Platform", version="1.0.0", description="Local-first e-commerce analytics with optional AI recommendations")
app.add_middleware(CORSMiddleware, allow_origins=[x.strip() for x in settings.cors_origins.split(",")], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
app.include_router(api_router, prefix="/api/v1")


@app.exception_handler(RequestValidationError)
async def validation_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(status_code=422, content={"detail": "Request validation failed", "code": "VALIDATION_ERROR", "errors": exc.errors()})


@app.exception_handler(Exception)
async def unexpected_handler(request: Request, exc: Exception):
    return JSONResponse(status_code=500, content={"detail": "An unexpected server error occurred", "code": "INTERNAL_ERROR"})


@app.get("/health", tags=["System"])
def health():
    return {"status": "ok", "service": "SalesAI Analytics Platform"}


@app.get("/", tags=["System"])
def root():
    return {"name": "SalesAI Analytics Platform", "docs": "/docs", "version": "1.0.0"}
