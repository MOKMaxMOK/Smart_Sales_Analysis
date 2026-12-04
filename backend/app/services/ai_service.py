from datetime import datetime, timedelta, timezone

import httpx
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..core.config import get_settings
from ..db.mongo import ai_insights_cache
from ..models import Member, Order, OrderItem, Product


def basket_rules(db: Session) -> list[dict]:
    import pandas as pd
    from mlxtend.frequent_patterns import apriori, association_rules
    rows = db.query(Order.id, Product.name).join(OrderItem, OrderItem.order_id == Order.id).join(Product, Product.id == OrderItem.product_id).all()
    if not rows:
        return []
    frame = pd.DataFrame(rows, columns=["order_id", "product"]).drop_duplicates()
    matrix = pd.crosstab(frame.order_id, frame.product).gt(0)
    frequent = apriori(matrix, min_support=0.01, use_colnames=True, max_len=3)
    if frequent.empty:
        return []
    rules = association_rules(frequent, metric="lift", min_threshold=1.1)
    if rules.empty:
        return []
    return [
        {"antecedents": ", ".join(map(str, r.antecedents)), "consequents": ", ".join(map(str, r.consequents)),
         "support": round(float(r.support), 4), "confidence": round(float(r.confidence), 4), "lift": round(float(r.lift), 2)}
        for r in rules.sort_values("lift", ascending=False).head(8).itertuples()
    ]


def business_metrics(db: Session, analysis_type: str) -> dict:
    last30 = func.date(Order.order_date) >= datetime.utcnow().date() - timedelta(days=30)
    prev30 = func.date(Order.order_date).between(datetime.utcnow().date() - timedelta(days=60), datetime.utcnow().date() - timedelta(days=31))
    current = db.query(func.coalesce(func.sum(Order.total_amount), 0)).filter(last30).scalar() or 0
    previous = db.query(func.coalesce(func.sum(Order.total_amount), 0)).filter(prev30).scalar() or 0
    metrics = {"revenue_last_30d": round(float(current), 2), "revenue_previous_30d": round(float(previous), 2),
               "revenue_change_pct": round((float(current) - float(previous)) / float(previous) * 100, 2) if previous else 0,
               "total_orders": db.query(func.count(Order.id)).scalar(), "members": db.query(func.count(Member.id)).scalar()}
    if analysis_type == "member_churn":
        metrics["at_risk_members"] = db.query(func.count(Member.id)).filter(Member.rfm_group == "At-Risk").scalar() or 0
    if analysis_type == "basket":
        metrics["basket_rules"] = basket_rules(db)
    return metrics


async def get_recommendation(db: Session, analysis_type: str, regenerate: bool = False) -> dict:
    cache_key = f"{analysis_type}:{datetime.utcnow().date().isoformat()}"
    if not regenerate:
        cached = await ai_insights_cache.find_one({"cache_key": cache_key, "expires_at": {"$gt": datetime.now(timezone.utc)}})
        if cached:
            return {"recommendation_text": cached["recommendation_text"], "confidence": cached["confidence"], "generated_at": cached["generated_at"], "cached": True}
    metrics = business_metrics(db, analysis_type)
    prompt = f"""You are a senior e-commerce retail analyst. Give concise, actionable recommendations in English Markdown for a Hong Kong e-commerce business. Use HKD where currency is mentioned.
Analysis type: {analysis_type}. Local business metrics: {metrics}.
Rules: Ground every claim in these metrics. Do not invent data. Prioritize revenue impact, include 3 specific actions, owners and 14-day success measures. Flag data limitations."""
    settings = get_settings()
    provider = settings.ai_provider.lower()
    text = ""
    if provider == "deepseek" and settings.deepseek_api_key:
        async with httpx.AsyncClient(timeout=25) as client:
            response = await client.post("https://api.deepseek.com/chat/completions", headers={"Authorization": f"Bearer {settings.deepseek_api_key}"},
                json={"model": "deepseek-chat", "messages": [{"role": "user", "content": prompt}], "temperature": 0.3})
            response.raise_for_status()
            text = response.json()["choices"][0]["message"]["content"]
    elif provider == "gemini" and settings.gemini_api_key:
        async with httpx.AsyncClient(timeout=25) as client:
            response = await client.post(f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={settings.gemini_api_key}",
                json={"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0.3}})
            response.raise_for_status()
            text = response.json()["candidates"][0]["content"]["parts"][0]["text"]
    else:
        raise ValueError("AI provider is not configured. Set DEEPSEEK_API_KEY or GEMINI_API_KEY and AI_PROVIDER in .env.")
    generated_at = datetime.now(timezone.utc)
    result = {"recommendation_text": text, "confidence": 0.86 if metrics.get("total_orders", 0) > 100 else 0.65, "generated_at": generated_at.isoformat(), "cached": False}
    await ai_insights_cache.update_one({"cache_key": cache_key}, {"$set": {**result, "expires_at": generated_at + timedelta(hours=24)}}, upsert=True)
    return result
