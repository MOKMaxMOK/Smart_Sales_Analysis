from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ....models import Product
from ....schemas.analytics import InventoryRequest
from ....services.forecast import predict_inventory
from ...deps import current_user_id, session_dep

router = APIRouter(prefix="/inventory", tags=["Inventory"])


@router.post("/predict")
def predict(payload: InventoryRequest, user_id: int = Depends(current_user_id), db: Session = Depends(session_dep)):
    return predict_inventory(db, payload.product_id, payload.forecast_days)


@router.get("/products")
def products(search: str | None = None, limit: int = Query(100, ge=1, le=500), user_id: int = Depends(current_user_id), db: Session = Depends(session_dep)):
    query = db.query(Product)
    if search:
        query = query.filter(Product.name.ilike(f"%{search}%"))
    items = query.order_by(Product.name).limit(limit).all()
    return {"items": [{"id": p.id, "name": p.name, "sku": p.sku, "category": p.category, "current_stock": p.current_stock} for p in items]}
