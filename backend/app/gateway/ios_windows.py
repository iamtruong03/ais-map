import logging
from typing import Any

from app.gateway.base import DeviceGateway

logger = logging.getLogger(__name__)

try:  # Optional dependency: discovery is disabled if it is not installed.
    from pymobiledevice3 import usbmux
    from pymobiledevice3.lockdown import create_using_usbmux
except ImportError:  # pragma: no cover - depends on the environment
    usbmux = None
    create_using_usbmux = None


class WindowsIOSGateway(DeviceGateway):
    """Physical-iPhone adapter for Windows.

    Discovery goes through Apple's usbmux service (installed with Apple Devices /
    iTunes) via pymobiledevice3. Discovery only proves USB connection and, when
    the phone trusts this computer, lockdown access to basic device info.
    It does NOT provide UI automation; actions still raise NotImplementedError.
    """

    async def list_devices(self) -> list[dict[str, Any]]:
        if usbmux is None:
            logger.warning("pymobiledevice3 is not installed; physical discovery disabled")
            return []
        try:
            mux_devices = await usbmux.list_devices()
        except Exception as exc:  # usbmux service not running, etc.
            logger.warning("usbmux discovery failed: %s", exc)
            return []

        devices = []
        for mux in mux_devices:
            if not mux.is_usb:
                continue
            devices.append(await self._describe(mux.serial))
        return devices

    async def get_device_info(self, device_id: str) -> dict[str, Any]:
        for device in await self.list_devices():
            if device["device_id"] == device_id:
                return device
        raise KeyError(f"Device not found: {device_id}")

    async def execute_action(
        self, device_id: str, action: str, parameters: dict[str, Any]
    ) -> dict[str, Any]:
        await self.get_device_info(device_id)  # 404 if the phone is unplugged
        raise NotImplementedError(
            "Physical iPhone UI automation requires a supported execution node"
        )

    async def _describe(self, udid: str) -> dict[str, Any]:
        device: dict[str, Any] = {
            "device_id": udid,
            "name": "iPhone (untrusted)",
            "platform": "iOS",
            "ios_version": "unknown",
            "model": "unknown",
            "status": "untrusted",
            "device_type": "physical",
            "automation_ready": False,
            "readiness_detail": "iPhone is locked or has not trusted this computer.",
        }
        lockdown = None
        try:
            # autopair=False: never trigger a pairing prompt during a list call.
            lockdown = await create_using_usbmux(serial=udid, autopair=False)
            info = lockdown.short_info
            device.update(
                name=info.get("DeviceName") or "iPhone",
                ios_version=info.get("ProductVersion", "unknown"),
                model=info.get("ProductType", "unknown"),
                status="online" if lockdown.paired else "untrusted",
            )
            if lockdown.paired:
                device["readiness_detail"] = await self._readiness_detail(lockdown)
        except Exception as exc:  # locked / not trusted / lockdown error
            logger.info("Lockdown query failed for %s: %s", udid, exc)
        finally:
            close = getattr(lockdown, "close", None)
            if close is not None:
                try:
                    result = close()
                    if hasattr(result, "__await__"):
                        await result
                except Exception:
                    pass
        return device

    @staticmethod
    async def _readiness_detail(lockdown: Any) -> str:
        try:
            dev_mode = await lockdown.get_value(
                "com.apple.security.mac.amfi", "DeveloperModeStatus"
            )
        except Exception:
            dev_mode = None
        if dev_mode is False:
            return (
                "Connected. Developer Mode is off (Settings > Privacy & Security > "
                "Developer Mode); UI automation is not yet supported on Windows."
            )
        return "Connected. UI automation is not yet supported on Windows."
