from app.gateway.ios_windows import WindowsIOSGateway

physical_gateway = WindowsIOSGateway()


def gateway_for(device_id: str):
    return physical_gateway
