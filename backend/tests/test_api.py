import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.registry import physical_gateway

client = TestClient(app)

FAKE_IPHONE = {
    "device_id": "00008030-FAKE",
    "name": "iPhone",
    "platform": "iOS",
    "ios_version": "18.0",
    "model": "iPhone12,1",
    "status": "online",
    "device_type": "physical",
    "automation_ready": False,
    "readiness_detail": "Connected.",
}


@pytest.fixture(autouse=True)
def one_physical_device(monkeypatch):
    """Keep tests independent of whatever iPhone is plugged into this machine."""

    async def fake_list():
        return [FAKE_IPHONE]

    monkeypatch.setattr(physical_gateway, "list_devices", fake_list)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["system"] == "AIS-MAP"


def test_list_devices_has_no_simulators():
    response = client.get("/api/v1/devices")
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert body["physical_count"] == 1
    assert "simulated_count" not in body
    assert all(d["device_type"] == "physical" for d in body["devices"])


def test_get_physical_device():
    response = client.get(f"/api/v1/devices/{FAKE_IPHONE['device_id']}")
    assert response.status_code == 200
    assert response.json()["device_id"] == FAKE_IPHONE["device_id"]


def test_tap_not_implemented():
    response = client.post(
        f"/api/v1/devices/{FAKE_IPHONE['device_id']}/actions",
        json={"action": "tap", "parameters": {"x": 10, "y": 20}},
    )
    assert response.status_code == 501


def test_old_simulator_id_is_gone():
    response = client.get("/api/v1/devices/SIM-IP-001")
    assert response.status_code == 404


def test_unknown_device():
    response = client.get("/api/v1/devices/DOES-NOT-EXIST")
    assert response.status_code == 404


def test_tap_not_supported_on_windows():
    response = client.post(
        f"/api/v1/devices/{FAKE_IPHONE['device_id']}/actions",
        json={"action": "swipe", "parameters": {}},
    )
    assert response.status_code == 501


def test_wait_runs_locally():
    response = client.post(
        f"/api/v1/devices/{FAKE_IPHONE['device_id']}/actions",
        json={"action": "wait", "parameters": {"seconds": 0}},
    )
    assert response.status_code == 200
    assert response.json()["execution_mode"] == "physical"


def test_launch_without_tunnel_is_503(monkeypatch):
    async def no_tunnel(device_id):
        from app.gateway.base import DeviceUnavailableError

        raise DeviceUnavailableError("No tunnel")

    monkeypatch.setattr(physical_gateway, "_connect", no_tunnel)
    response = client.post(
        f"/api/v1/devices/{FAKE_IPHONE['device_id']}/actions",
        json={"action": "launch_app", "parameters": {"bundle_id": "com.apple.mobilenotes"}},
    )
    assert response.status_code == 503


def test_launch_requires_bundle_id():
    response = client.post(
        f"/api/v1/devices/{FAKE_IPHONE['device_id']}/actions",
        json={"action": "launch_app", "parameters": {}},
    )
    assert response.status_code == 422


def test_screenshot_missing_is_404():
    response = client.get(f"/api/v1/devices/{FAKE_IPHONE['device_id']}/screenshot")
    assert response.status_code == 404
