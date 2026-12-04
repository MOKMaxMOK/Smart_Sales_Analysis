from datetime import date, datetime, timedelta

from sqlalchemy import case, func
from sqlalchemy.orm import Session

from ..models import Order, OrderItem, Product


def _period(column):
    return func.date_trunc("month", column).label("period")


def get_sales_analysis(db: Session, start_date: date | None, end_date: date | None, group_by: str) -> dict:
    end_date = end_date or date.today()
    start_date = start_date or end_date - timedelta(days=365)
    filters = [Order.order_date.between(start_date, end_date)]
    summary = db.query(func.coalesce(func.sum(Order.total_amount), 0), func.coalesce(func.avg(Order.total_amount), 0), func.count(Order.id)).filter(*filters).one()
    labels: list[str] = []
    values: list[float] = []
    if group_by == "month":
        rows = db.query(_period(Order.order_date), func.sum(Order.total_amount)).filter(*filters).group_by(func.date_trunc("month", Order.order_date)).order_by(func.date_trunc("month", Order.order_date)).all()
        labels = [r[0].strftime("%Y-%m") for r in rows]
        values = [float(r[1] or 0) for r in rows]
    elif group_by == "category":
        rows = db.query(Product.category, func.sum(OrderItem.line_total)).join(OrderItem, OrderItem.product_id == Product.id).join(Order, Order.id == OrderItem.order_id).filter(*filters).group_by(Product.category).order_by(func.sum(OrderItem.line_total).desc()).all()
        labels, values = [r[0] for r in rows], [float(r[1] or 0) for r in rows]
    else:
        rows = db.query(Order.region, func.sum(Order.total_amount)).filter(*filters).group_by(Order.region).order_by(func.sum(Order.total_amount).desc()).all()
        labels, values = [r[0] for r in rows], [float(r[1] or 0) for r in rows]
    total = float(summary[0] or 0)
    return {"labels": labels, "datasets": [{"name": "Revenue", "data": values}],
            "summary": {"total_revenue": round(total, 2), "avg_order_value": round(float(summary[1] or 0), 2), "total_orders": int(summary[2]), "start_date": start_date, "end_date": end_date}}
