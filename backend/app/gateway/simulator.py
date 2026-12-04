from datetime import datetime, timezone
from typing import Any

from app.gateway.base import DeviceGateway


class SimulatorGateway(DeviceGateway):
    def __init__(self) -> None:
        # These are logical test fixtures, not Apple's iOS Simulator runtimes.
        self.devices: dict[str, dict[str, Any]] = {
            "SIM-IP-001": {
                "device_id": "SIM-IP-001",
                "name": "AIS iPhone Simulator 01",
                "platform": "iOS",
                "ios_version": "18.0 (simulated)",
                "model": "iPhone test fixture 01",
                "status": "online",
                "device_type": "simulator",
                "automation_ready": True,
            },
            "SIM-IP-002": {
                "device_id": "SIM-IP-002",
                "name": "AIS iPhone Simulator 02",
                "platform": "iOS",
                "ios_version": "17.0 (simulated)",
                "model": "iPhone test fixture 02",
                "status": "online",
                "device_type": "simulator",
                "automation_ready": True,
            },
            "SIM-IP-003": {
                "device_id": "SIM-IP-003",
                "name": "AIS iPhone Simulator 03",
                "platform": "iOS",
                "ios_version": "26.0 (simulated)",
                "model": "iPhone test fixture 03",
                "status": "online",
                "device_type": "simulator",
                "automation_ready": True,
            },
        }
        self.action_history: list[dict[str, Any]] = []

    async def list_devices(self) -> list[dict[str, Any]]:
        return list(self.devices.values())

    async def get_device_info(self, device_id: str) -> dict[str, Any]:
        device = self.devices.get(device_id)
        if device is None:
            raise KeyError(f"Device not found: {device_id}")
        return device

    async def execute_action(
        self, device_id: str, action: str, parameters: dict[str, Any]
    ) -> dict[str, Any]:
        device = await self.get_device_info(device_id)

        if action == "tap":
            x, y = parameters.get("x"), parameters.get("y")
            if not isinstance(x, (int, float)) or not isinstance(y, (int, float)):
                raise ValueError("tap requires numeric parameters x and y")
        elif action == "swipe":
            required = ("start_x", "start_y", "end_x", "end_y")
            if not all(isinstance(parameters.get(k), (int, float)) for k in required):
                raise ValueError(f"swipe requires numeric parameters: {', '.join(required)}")
        elif action == "input_text":
            if not isinstance(parameters.get("text"), str):
                raise ValueError("input_text requires a string parameter 'text'")

        record = {
            "device_id": device_id,
            "device_name": device["name"],
            "action": action,
            "parameters": parameters,
            "status": "success",
            "execution_mode": "simulation",
            "executed_at": datetime.now(timezone.utc).isoformat(),
        }
        self.action_history.append(record)
        return record
