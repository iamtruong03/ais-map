from app.gateway.simulator import SimulatorGateway
from app.gateway.ios_windows import WindowsIOSGateway

simulator_gateway = SimulatorGateway()
physical_gateway = WindowsIOSGateway()


def gateway_for(device_id: str):
    if device_id.startswith("SIM-"):
        return simulator_gateway
    return physical_gateway
