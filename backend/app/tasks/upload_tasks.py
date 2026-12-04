from pathlib import Path

from .celery_app import celery_app


@celery_app.task(name="salesai.import_file")
def import_file_task(path: str, filename: str) -> dict:
    from ..services.cleaning import process_upload
    result = process_upload(filename, Path(path).read_bytes())
    Path(path).unlink(missing_ok=True)
    return result
