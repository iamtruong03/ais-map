from fastapi import APIRouter, HTTPException

from app.models.schemas import TaskCreate
from app.services.task_manager import task_manager
from app.services.registry import gateway_for

router = APIRouter(prefix="/tasks", tags=["Tasks"])


@router.post("", status_code=202)
async def create_task(request: TaskCreate):
    # Validate device existence/readiness before accepting the task.
    try:
        await gateway_for(request.device_id).get_device_info(request.device_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except NotImplementedError as exc:
        raise HTTPException(status_code=501, detail=str(exc))

    return await task_manager.create(
        request.device_id, request.action, request.parameters
    )


@router.get("")
async def list_tasks():
    tasks = task_manager.list()
    return {"total": len(tasks), "tasks": tasks}


@router.get("/{task_id}")
async def get_task(task_id: str):
    task = task_manager.get(task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return task
