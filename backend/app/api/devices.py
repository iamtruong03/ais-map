from fastapi import APIRouter, HTTPException

from app.models.schemas import ActionRequest
from app.services.registry import simulator_gateway, physical_gateway, gateway_for

router = APIRouter(prefix="/devices", tags=["Devices"])


@router.get("")
async def list_devices():
    simulated = await simulator_gateway.list_devices()
    physical = await physical_gateway.list_devices()
    return {
        "total": len(simulated) + len(physical),
        "simulated_count": len(simulated),
        "physical_count": len(physical),
        "devices": simulated + physical,
        "note": "Simulator devices are logical test fixtures, not Apple's iOS Simulator.",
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
