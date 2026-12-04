import asyncio
import logging
from datetime import datetime, timezone
from typing import Any

from app.gateway.base import DeviceGateway, DeviceUnavailableError

logger = logging.getLogger(__name__)

try:  # Optional dependency: discovery is disabled if it is not installed.
    from pymobiledevice3 import usbmux
    from pymobiledevice3.lockdown import create_using_usbmux
    from pymobiledevice3.services.dvt.instruments.device_info import DeviceInfo
    from pymobiledevice3.services.dvt.instruments.dvt_provider import DvtProvider
    from pymobiledevice3.services.dvt.instruments.process_control import ProcessControl
    from pymobiledevice3.services.dvt.instruments.screenshot import Screenshot
    from pymobiledevice3.tunneld.api import get_tunneld_device_by_udid, get_tunneld_tunnels
except ImportError:  # pragma: no cover - depends on the environment
    usbmux = None
    create_using_usbmux = None

# Actions that work on Windows through a pymobiledevice3 tunnel (iOS 17+).
TUNNEL_ACTIONS = ("get_screenshot", "launch_app", "terminate_app")
# Actions that need no device service at all.
LOCAL_ACTIONS = ("get_device_info", "wait")
# Touch/keyboard input needs XCUITest/WebDriverAgent, i.e. a Mac execution node.
UNSUPPORTED_ACTIONS = ("tap", "swipe", "input_text")

MAX_WAIT_SECONDS = 30

TUNNEL_HINT = (
    "Start the tunnel in an Administrator PowerShell: "
    "backend\\.venv\\Scripts\\python.exe -m pymobiledevice3 remote tunneld"
)


class WindowsIOSGateway(DeviceGateway):
    """Physical-iPhone adapter for Windows.

    Discovery goes through Apple's usbmux service (installed with Apple Devices /
    iTunes) via pymobiledevice3. With Developer Mode on and `pymobiledevice3
    remote tunneld` running as Administrator, screenshots and app launch/terminate
    run on the real device over the DVT instruments service. Touch and keyboard
    input are not available on Windows.
    """

    def __init__(self) -> None:
        # Latest screenshot per device, served by GET /devices/{id}/screenshot.
        self.screenshots: dict[str, bytes] = {}

    async def list_devices(self) -> list[dict[str, Any]]:
        if usbmux is None:
            logger.warning("pymobiledevice3 is not installed; physical discovery disabled")
            return []
        try:
            mux_devices = await usbmux.list_devices()
        except Exception as exc:  # usbmux service not running, etc.
            logger.warning("usbmux discovery failed: %s", exc)
            return []

        tunnels = await self._tunnels()
        devices = []
        for mux in mux_devices:
            if not mux.is_usb:
                continue
            devices.append(await self._describe(mux.serial, mux.serial in tunnels))
        return devices

    async def get_device_info(self, device_id: str) -> dict[str, Any]:
        for device in await self.list_devices():
            if device["device_id"] == device_id:
                return device
        raise KeyError(f"Device not found: {device_id}")

    async def execute_action(
        self, device_id: str, action: str, parameters: dict[str, Any]
    ) -> dict[str, Any]:
        device = await self.get_device_info(device_id)  # 404 if the phone is unplugged

        if action in UNSUPPORTED_ACTIONS:
            raise NotImplementedError(
                f"'{action}' on a physical iPhone needs XCUITest/WebDriverAgent "
                "(a Mac execution node); it is not available on Windows"
            )

        if action == "get_device_info":
            result: dict[str, Any] = {"device": device}
        elif action == "wait":
            seconds = parameters.get("seconds", 1)
            if not isinstance(seconds, (int, float)) or seconds < 0:
                raise ValueError("wait requires a non-negative numeric parameter 'seconds'")
            seconds = min(float(seconds), MAX_WAIT_SECONDS)
            await asyncio.sleep(seconds)
            result = {"waited_seconds": seconds}
        else:
            result = await self._run_dvt(device_id, action, parameters)

        return {
            "device_id": device_id,
            "device_name": device["name"],
            "action": action,
            "parameters": parameters,
            "status": "success",
            "execution_mode": "physical",
            "executed_at": datetime.now(timezone.utc).isoformat(),
            "result": result,
        }

    async def _run_dvt(
        self, device_id: str, action: str, parameters: dict[str, Any]
    ) -> dict[str, Any]:
        bundle_id = parameters.get("bundle_id")
        if action in ("launch_app", "terminate_app") and (
            not isinstance(bundle_id, str) or not bundle_id.strip()
        ):
            raise ValueError(f"{action} requires a string parameter 'bundle_id'")

        rsd = await self._connect(device_id)
        try:
            async with DvtProvider(rsd) as dvt:
                if action == "get_screenshot":
                    async with Screenshot(dvt) as screenshot:
                        png = await screenshot.get_screenshot()
                    self.screenshots[device_id] = png
                    return {
                        "screenshot_url": f"/api/v1/devices/{device_id}/screenshot",
                        "bytes": len(png),
                    }
                if action == "launch_app":
                    async with ProcessControl(dvt) as process_control:
                        pid = await process_control.launch(
                            bundle_id=bundle_id,
                            arguments=[],
                            kill_existing=True,
                            start_suspended=False,
                            environment={},
                        )
                    return {"bundle_id": bundle_id, "pid": pid}
                if action == "terminate_app":
                    async with DeviceInfo(dvt) as device_info:
                        processes = await device_info.proclist()
                    pids = [
                        p["pid"] for p in processes if p.get("bundleIdentifier") == bundle_id
                    ]
                    async with ProcessControl(dvt) as process_control:
                        for pid in pids:
                            await process_control.kill(pid)
                    return {"bundle_id": bundle_id, "killed_pids": pids}
        finally:
            await rsd.close()
        raise ValueError(f"Unsupported action: {action}")

    async def _connect(self, device_id: str):
        try:
            rsd = await get_tunneld_device_by_udid(device_id)
        except Exception as exc:
            raise DeviceUnavailableError(f"Tunnel service is not running. {TUNNEL_HINT}") from exc
        if rsd is None:
            raise DeviceUnavailableError(f"No tunnel for this iPhone. {TUNNEL_HINT}")
        return rsd

    @staticmethod
    async def _tunnels() -> dict[str, Any]:
        if usbmux is None:
            return {}
        try:
            return await get_tunneld_tunnels()
        except Exception:
            return {}

    async def _describe(self, udid: str, has_tunnel: bool) -> dict[str, Any]:
        device: dict[str, Any] = {
            "device_id": udid,
            "name": "iPhone (untrusted)",
            "platform": "iOS",
            "ios_version": "unknown",
            "model": "unknown",
            "status": "untrusted",
            "device_type": "physical",
            "automation_ready": False,
            "supported_actions": list(LOCAL_ACTIONS),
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
                dev_mode = await self._developer_mode(lockdown)
                if dev_mode is False:
                    device["readiness_detail"] = (
                        "Connected. Developer Mode is off (Settings > Privacy & Security > "
                        "Developer Mode)."
                    )
                elif not has_tunnel:
                    device["readiness_detail"] = f"Connected. No tunnel yet. {TUNNEL_HINT}"
                else:
                    device["supported_actions"] = list(LOCAL_ACTIONS + TUNNEL_ACTIONS)
                    device["readiness_detail"] = (
                        "Tunnel active: screenshot and launch/terminate app run on the "
                        "device. tap/swipe/input_text need a Mac execution node."
                    )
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
    async def _developer_mode(lockdown: Any) -> bool | None:
        try:
            return await lockdown.get_value(
                "com.apple.security.mac.amfi", "DeveloperModeStatus"
            )
        except Exception:
            return None
