from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ....schemas.analytics import AIRequest
from ....services.ai_service import get_recommendation
from ...deps import current_user_id, session_dep

router = APIRouter(prefix="/ai", tags=["AI recommendations"])


@router.post("/recommend")
async def recommend(payload: AIRequest, user_id: int = Depends(current_user_id), db: Session = Depends(session_dep)):
    try:
        return await get_recommendation(db, payload.analysis_type, payload.regenerate)
    except ValueError as exc:
        raise HTTPException(503, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(502, f"AI provider request failed: {exc}") from exc
