from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


class SalesQuery(BaseModel):
    start_date: date | None = None
    end_date: date | None = None
    group_by: Literal["category", "region", "month"] = "month"
    limit: int = Field(default=100, ge=1, le=500)
    offset: int = Field(default=0, ge=0)


class RFMResponse(BaseModel):
    groups: list[dict]
    member_samples: list[dict]
    total_members: int


class InventoryRequest(BaseModel):
    product_id: int
    forecast_days: int = Field(default=30, ge=1, le=180)


class AIRequest(BaseModel):
    analysis_type: Literal["sales_drop", "member_churn", "basket"]
    regenerate: bool = False
