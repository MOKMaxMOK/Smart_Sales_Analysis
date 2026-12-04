from fastapi import APIRouter

from .endpoints import ai, analysis, auth, inventory, members, upload

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(upload.router)
api_router.include_router(analysis.router)
api_router.include_router(members.router)
api_router.include_router(inventory.router)
api_router.include_router(ai.router)
