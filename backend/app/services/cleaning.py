from io import BytesIO
from pathlib import Path

import numpy as np
import pandas as pd
from fastapi import HTTPException
from sqlalchemy.orm import Session

from ..models import Member, Order, OrderItem, Product
from ..core.config import get_settings

ALIASES = {
    "order_number": ["order_number", "order_id", "invoice", "invoice_no"],
    "order_date": ["order_date", "date", "transaction_date", "訂單日期"],
    "member_code": ["member_code", "member_id", "customer_id", "customer", "會員ID"],
    "member_name": ["member_name", "customer_name", "會員姓名"],
    "email": ["email", "customer_email"],
    "region": ["region", "city", "地區", "城市"],
    "sku": ["sku", "product_id", "product_code", "商品編號"],
    "product_name": ["product_name", "product", "商品名稱"],
    "category": ["category", "產品類別", "類別"],
    "quantity": ["quantity", "qty", "數量"],
    "unit_price": ["unit_price", "price", "單價"],
    "total_amount": ["total_amount", "amount", "total", "金額"],
    "channel": ["channel", "來源渠道"],
    "status": ["status", "狀態"],
    "current_stock": ["current_stock", "stock", "inventory", "庫存"],
}


def read_dataframe(filename: str, content: bytes) -> pd.DataFrame:
    suffix = Path(filename).suffix.lower()
    if suffix == ".csv":
        for encoding in ("utf-8-sig", "utf-8", "big5", "cp950"):
            try:
                return pd.read_csv(BytesIO(content), encoding=encoding)
            except UnicodeDecodeError:
                continue
        raise HTTPException(400, "Unable to decode CSV. Please use UTF-8 or Big5.")
    if suffix in (".xlsx", ".xls"):
        return pd.read_excel(BytesIO(content))
    raise HTTPException(400, "Only CSV and XLSX files are supported")


def clean_dataframe(filename: str, content: bytes) -> tuple[pd.DataFrame, dict]:
    df = read_dataframe(filename, content)
    rows_before = len(df)
    issues: list[dict] = []
    columns_fixed: list[str] = []
    if df.empty:
        raise HTTPException(400, "The uploaded file contains no rows")

    renamed: dict[str, str] = {}
    lower_map = {str(c).strip().lower(): c for c in df.columns}
    for canonical, aliases in ALIASES.items():
        for alias in aliases:
            actual = lower_map.get(alias.lower())
            if actual is not None:
                renamed[actual] = canonical
                break
    df = df.rename(columns=renamed)
    for required in ("order_number", "order_date", "sku", "quantity", "unit_price"):
        if required not in df.columns:
            raise HTTPException(400, f"Missing required column: {required}")

    duplicates = int(df.duplicated().sum())
    if duplicates:
        df = df.drop_duplicates()
        issues.append({"type": "duplicates", "count": duplicates, "action": "Dropped exact duplicate rows"})
    for col in df.columns:
        df[col] = df[col].replace(r"^\s*$", np.nan, regex=True)
        missing = int(df[col].isna().sum())
        if missing:
            issues.append({"type": "missing", "column": col, "count": missing})

    df["order_date"] = pd.to_datetime(df["order_date"], errors="coerce")
    invalid_dates = int(df["order_date"].isna().sum())
    if invalid_dates:
        df = df.dropna(subset=["order_date"])
        issues.append({"type": "invalid_date", "count": invalid_dates, "action": "Removed rows with invalid dates"})
        columns_fixed.append("order_date")
    for col in ("quantity", "unit_price"):
        df[col] = pd.to_numeric(df[col], errors="coerce")
        median = df[col].median()
        filled = int(df[col].isna().sum())
        if filled:
            df[col] = df[col].fillna(median if pd.notna(median) else 0)
            issues.append({"type": "imputed", "column": col, "count": filled, "value": float(median) if pd.notna(median) else 0})
        columns_fixed.append(col)

    for col in ("member_code", "member_name", "email", "region", "sku", "product_name", "category", "channel", "status"):
        if col not in df.columns:
            df[col] = ""
        mode = df[col].dropna().mode()
        fill = str(mode.iloc[0]) if len(mode) else ("Unknown" if col == "region" else "Uncategorized" if col == "category" else "0" if col in ("member_code", "sku") else "")
        filled = int(df[col].isna().sum())
        if filled:
            df[col] = df[col].fillna(fill)
            issues.append({"type": "imputed", "column": col, "count": filled, "value": fill})
        df[col] = df[col].astype(str).str.strip()
        columns_fixed.append(col)

    df["quantity"] = df["quantity"].round().astype(int).clip(lower=1)
    df["unit_price"] = df["unit_price"].clip(lower=0).round(2)
    for col in ("quantity", "unit_price"):
        q1, q3 = df[col].quantile([0.25, 0.75])
        iqr = q3 - q1
        if iqr > 0:
            mask = (df[col] < q1 - 1.5 * iqr) | (df[col] > q3 + 1.5 * iqr)
            count = int(mask.sum())
            if count:
                # Preserve valid bulk purchases: cap only clearly invalid negative quantities.
                if col == "quantity":
                    df.loc[mask & (df[col] > 0), col] = int(q3 + 1.5 * iqr)
                issues.append({"type": "outlier", "column": col, "count": count, "action": "Flagged with IQR; invalid values capped"})
                columns_fixed.append(col)
    if "total_amount" not in df.columns:
        df["total_amount"] = df["quantity"] * df["unit_price"]
    else:
        df["total_amount"] = pd.to_numeric(df["total_amount"], errors="coerce").fillna(df["quantity"] * df["unit_price"])
    if "current_stock" in df.columns:
        df["current_stock"] = pd.to_numeric(df["current_stock"], errors="coerce").fillna(0).round().clip(lower=0).astype(int)
        columns_fixed.append("current_stock")
    df["order_date"] = df["order_date"].dt.date
    report = {"rows_before": rows_before, "rows_after": len(df), "columns_fixed": sorted(set(columns_fixed)), "issues": issues}
    return df, report


def persist_dataframe(session: Session, df: pd.DataFrame) -> int:
    members_by_code = {m.member_code: m for m in session.query(Member).filter(Member.member_code.in_(df.member_code.unique().tolist())).all()}
    products_by_sku = {p.sku: p for p in session.query(Product).filter(Product.sku.in_(df.sku.unique().tolist())).all()}
    for code, group in df.groupby("member_code", sort=False):
        row = group.iloc[0]
        member = members_by_code.get(code)
        if member is None:
            member = Member(member_code=code, name=row.member_name, email=row.email, region=row.region)
            session.add(member)
            members_by_code[code] = member
        else:
            member.name = row.member_name or member.name
            member.email = row.email or member.email
            member.region = row.region or member.region
    for sku, group in df.groupby("sku", sort=False):
        row = group.iloc[0]
        product = products_by_sku.get(sku)
        if product is None:
            product = Product(sku=sku, name=row.product_name or sku, category=row.category, price=float(row.unit_price), current_stock=int(row.current_stock) if "current_stock" in df.columns else 0)
            session.add(product)
            products_by_sku[sku] = product
        else:
            product.name = row.product_name or product.name
            product.category = row.category or product.category
            if "current_stock" in df.columns:
                product.current_stock = int(row.current_stock)
    session.flush()

    order_numbers = df.order_number.astype(str).str.strip().unique().tolist()
    existing = {o.order_number for o in session.query(Order.order_number).filter(Order.order_number.in_(order_numbers)).all()}
    order_map: dict[str, Order] = {}
    order_totals: dict[str, float] = {}
    for row in df.itertuples(index=False):
        number = str(row.order_number).strip()
        if number in existing:
            continue
        order = order_map.get(number)
        if order is None:
            order = Order(order_number=number, order_date=row.order_date, member_id=members_by_code[row.member_code].id,
                          region=row.region, channel=row.channel or "Online", status=row.status or "completed", total_amount=float(row.total_amount))
            session.add(order)
            order_map[number] = order
        session.flush()
        line_total = float(row.quantity * row.unit_price)
        session.add(OrderItem(order_id=order.id, product_id=products_by_sku[row.sku].id, quantity=int(row.quantity),
                              unit_price=float(row.unit_price), line_total=line_total))
        order_totals[number] = order_totals.get(number, 0.0) + line_total
    for number, order in order_map.items():
        order.total_amount = round(order_totals[number], 2)
    session.commit()
    return len(order_map)


def process_upload(filename: str, content: bytes) -> dict:
    from ..db.database import SessionLocal
    df, report = clean_dataframe(filename, content)
    with SessionLocal() as session:
        report["orders_imported"] = persist_dataframe(session, df)
    return report
