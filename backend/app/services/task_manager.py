import asyncio
from datetime import datetime, timezone
from uuid import uuid4
from typing import Any

from app.services.registry import gateway_for


class TaskManager:
    def __init__(self) -> None:
        self.tasks: dict[str, dict[str, Any]] = {}

    async def create(self, device_id: str, action: str, parameters: dict[str, Any]):
        task_id = str(uuid4())
        task = {
            "task_id": task_id,
            "device_id": device_id,
            "action": action,
            "parameters": parameters,
            "status": "queued",
            "result": None,
            "error": None,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "finished_at": None,
        }
        self.tasks[task_id] = task
        asyncio.create_task(self._run(task_id))
        return task

    async def _run(self, task_id: str) -> None:
        task = self.tasks[task_id]
        task["status"] = "running"
        try:
            gateway = gateway_for(task["device_id"])
            result = await gateway.execute_action(
                task["device_id"], task["action"], task["parameters"]
            )
            task["result"] = result
            task["status"] = "succeeded"
        except Exception as exc:
            task["error"] = str(exc)
            task["status"] = "failed"
        finally:
            task["finished_at"] = datetime.now(timezone.utc).isoformat()

    def get(self, task_id: str):
        return self.tasks.get(task_id)

    def list(self):
        return list(self.tasks.values())


task_manager = TaskManager()
