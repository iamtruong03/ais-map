from typing import Any
from app.gateway.base import DeviceGateway


class WindowsIOSGateway(DeviceGateway):
    """Physical-iPhone adapter placeholder.

    Do not equate Windows USB enumeration with iOS service access or UI automation.
    Add a verified discovery/pairing implementation only after testing the actual
    Apple driver/library stack and the supported iOS versions.
    """

    async def list_devices(self) -> list[dict[str, Any]]:
        return []

    async def get_device_info(self, device_id: str) -> dict[str, Any]:
        raise NotImplementedError(
            "Physical iPhone info discovery is not configured in Core v0.1"
        )

    async def execute_action(
        self, device_id: str, action: str, parameters: dict[str, Any]
    ) -> dict[str, Any]:
        raise NotImplementedError(
            "Physical iPhone UI automation requires a supported execution node"
        )
