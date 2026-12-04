from fastapi import APIRouter, HTTPException, Response

from app.gateway.base import DeviceUnavailableError

from app.models.schemas import ActionRequest
from app.services.registry import physical_gateway, gateway_for

router = APIRouter(prefix="/devices", tags=["Devices"])


@router.get("")
async def list_devices():
    physical = await physical_gateway.list_devices()
    return {
        "total": len(physical),
        "physical_count": len(physical),
        "devices": physical,
    }


@router.get("/{device_id}")
async def get_device(device_id: str):
    gateway = gateway_for(device_id)
    try:
        return await gateway.get_device_info(device_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except NotImplementedError as exc:
        raise HTTPException(status_code=501, detail=str(exc))
    except DeviceUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc))


@router.get("/{device_id}/screenshot")
async def get_screenshot(device_id: str):
    png = physical_gateway.screenshots.get(device_id)
    if png is None:
        raise HTTPException(status_code=404, detail="No screenshot yet; run get_screenshot first")
    return Response(content=png, media_type="image/png", headers={"Cache-Control": "no-store"})


@router.post("/{device_id}/actions")
async def execute_action(device_id: str, request: ActionRequest):
    gateway = gateway_for(device_id)
    try:
        return await gateway.execute_action(
            device_id, request.action, request.parameters
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except NotImplementedError as exc:
        raise HTTPException(status_code=501, detail=str(exc))
    except DeviceUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
