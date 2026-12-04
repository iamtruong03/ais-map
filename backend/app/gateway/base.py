from abc import ABC, abstractmethod
from typing import Any


class DeviceGateway(ABC):
    @abstractmethod
    async def list_devices(self) -> list[dict[str, Any]]:
        raise NotImplementedError

    @abstractmethod
    async def get_device_info(self, device_id: str) -> dict[str, Any]:
        raise NotImplementedError

    @abstractmethod
    async def execute_action(
        self, device_id: str, action: str, parameters: dict[str, Any]
    ) -> dict[str, Any]:
        raise NotImplementedError


class DeviceUnavailableError(RuntimeError):
    """The device exists but a required service (e.g. the tunnel) is not reachable."""
