from motor.motor_asyncio import AsyncIOMotorClient

from ..core.config import get_settings

client = AsyncIOMotorClient(get_settings().mongo_url, serverSelectionTimeoutMS=3000)
db = client.salesai
dashboard_layouts = db.dashboard_layouts
report_configs = db.report_configs
ai_insights_cache = db.ai_insights_cache
