from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["system"] == "AIS-MAP"


def test_three_simulators():
    response = client.get("/api/v1/devices")
    assert response.status_code == 200
    body = response.json()
    assert body["simulated_count"] == 3
    assert body["physical_count"] == 0


def test_get_simulator():
    response = client.get("/api/v1/devices/SIM-IP-001")
    assert response.status_code == 200
    assert response.json()["device_id"] == "SIM-IP-001"


def test_simulated_tap():
    response = client.post(
        "/api/v1/devices/SIM-IP-001/actions",
        json={"action": "tap", "parameters": {"x": 10, "y": 20}},
    )
    assert response.status_code == 200
    assert response.json()["execution_mode"] == "simulation"


def test_invalid_tap():
    response = client.post(
        "/api/v1/devices/SIM-IP-001/actions",
        json={"action": "tap", "parameters": {"x": "left"}},
    )
    assert response.status_code == 422


def test_unknown_device():
    response = client.get("/api/v1/devices/DOES-NOT-EXIST")
    assert response.status_code == 501
