from datetime import date, timedelta

import numpy as np
from sklearn.linear_model import LinearRegression
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..models import Order, OrderItem, Product


def predict_inventory(db: Session, product_id: int, forecast_days: int) -> dict:
    product = db.get(Product, product_id)
    if not product:
        from fastapi import HTTPException
        raise HTTPException(404, "Product not found")
    start = date.today() - timedelta(days=89)
    rows = db.query(Order.order_date, func.sum(OrderItem.quantity)).join(OrderItem, OrderItem.order_id == Order.id).filter(OrderItem.product_id == product_id, Order.order_date >= start).group_by(Order.order_date).all()
    sales = {d: int(q) for d, q in rows}
    y = np.array([sales.get(start + timedelta(days=i), 0) for i in range(90)], dtype=float)
    x = np.arange(90).reshape(-1, 1)
    model = LinearRegression().fit(x, y)
    avg_daily = float(y.mean())
    # Trend is bounded to avoid unrealistic negative or explosive forecasts.
    trend = max(0.0, min(float(model.coef_[0]), avg_daily * 0.2 if avg_daily else 2.0))
    predicted = sum(max(0.0, avg_daily + trend * (90 + i - 44.5)) for i in range(forecast_days))
    safety_stock = avg_daily * 7
    current = int(product.current_stock)
    projected = current - predicted
    warning = projected < safety_stock
    return {"product_id": product.id, "product_name": product.name, "current_stock": current,
            "predicted_30d": round(predicted, 1), "projected_stock": round(projected, 1),
            "safety_stock": round(safety_stock, 1), "warning": warning,
            "suggested_restock": max(0, int(np.ceil(safety_stock + max(0, predicted - current)))) if warning else 0,
            "model": "LinearRegression (90-day local)"}
