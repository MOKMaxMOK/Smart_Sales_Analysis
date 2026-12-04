from celery import Celery

from ..core.config import get_settings

celery_app = Celery("salesai", broker=get_settings().redis_url, backend=get_settings().redis_url)
celery_app.conf.update(task_serializer="json", result_serializer="json", accept_content=["json"], task_track_started=True, result_expires=86400)
