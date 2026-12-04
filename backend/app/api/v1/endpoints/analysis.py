from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ....schemas.analytics import SalesQuery
from ....services.rfm import calculate_rfm
from ....services.sales import get_sales_analysis
from ...deps import current_user_id, session_dep

router = APIRouter(prefix="/analysis", tags=["Analytics"])


@router.get("/sales")
def sales(query: SalesQuery = Depends(), user_id: int = Depends(current_user_id), db: Session = Depends(session_dep)):
    if query.start_date and query.end_date and query.start_date > query.end_date:
        from fastapi import HTTPException
        raise HTTPException(400, "start_date must be before end_date")
    return get_sales_analysis(db, query.start_date, query.end_date, query.group_by)


@router.post("/rfm")
def rfm(user_id: int = Depends(current_user_id), db: Session = Depends(session_dep)):
    return calculate_rfm(db)
