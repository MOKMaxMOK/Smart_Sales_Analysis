from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from ....models import Member
from ...deps import current_user_id, session_dep

router = APIRouter(prefix="/members", tags=["Members"])


@router.get("")
def list_members(group: str | None = None, search: str | None = None, limit: int = Query(25, ge=1, le=200), offset: int = Query(0, ge=0), user_id: int = Depends(current_user_id), db: Session = Depends(session_dep)):
    query = db.query(Member)
    if group:
        query = query.filter(Member.rfm_group == group)
    if search:
        term = f"%{search}%"
        query = query.filter(or_(Member.name.ilike(term), Member.member_code.ilike(term), Member.email.ilike(term)))
    total = query.count()
    members = query.order_by(Member.rfm_monetary.desc().nullslast()).offset(offset).limit(limit).all()
    return {"total": total, "limit": limit, "offset": offset, "items": [{"id": m.id, "member_code": m.member_code, "name": m.name, "email": m.email, "region": m.region, "rfm_recency": m.rfm_recency, "rfm_frequency": m.rfm_frequency, "rfm_monetary": float(m.rfm_monetary or 0), "rfm_group": m.rfm_group} for m in members]}
