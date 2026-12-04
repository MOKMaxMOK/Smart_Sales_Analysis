from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from ....core.config import get_settings
from ....schemas.auth import TokenResponse
from ....services.cleaning import process_upload
from ....tasks.upload_tasks import import_file_task
from ...deps import current_user_id, session_dep

router = APIRouter(tags=["Data ingestion"])
MAX_SIZE = 50 * 1024 * 1024


@router.post("/upload")
async def upload_data(file: UploadFile = File(...), user_id: int = Depends(current_user_id), db: Session = Depends(session_dep)):
    content = await file.read(MAX_SIZE + 1)
    if len(content) > MAX_SIZE:
        raise HTTPException(413, "File exceeds the 50 MB limit")
    if len(content) > 5 * 1024 * 1024:
        folder = Path(get_settings().upload_dir)
        folder.mkdir(parents=True, exist_ok=True)
        path = folder / f"{user_id}-{Path(file.filename or 'upload.csv').name}"
        path.write_bytes(content)
        job = import_file_task.delay(str(path), file.filename)
        return {"status": "queued", "task_id": job.id, "message": "Large file is being processed by the local Celery worker"}
    report = process_upload(file.filename or "upload.csv", content)
    return {"status": "completed", **report}


@router.get("/upload/tasks/{task_id}")
def upload_status(task_id: str, user_id: int = Depends(current_user_id)):
    from celery.result import AsyncResult
    from ....tasks.celery_app import celery_app
    result = AsyncResult(task_id, app=celery_app)
    return {"task_id": task_id, "state": result.state, "result": result.result if result.successful() else None, "error": str(result.result) if result.failed() else None}
