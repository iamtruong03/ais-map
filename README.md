# AIS-MAP Core v0.1

Windows-first foundation for AIS Mobile Automation Platform.

## Scope
- FastAPI backend
- Three logical iPhone simulators (not Apple's iOS Simulator)
- Device Gateway abstraction
- Device listing, details, action execution
- Task creation/status/history
- Physical iPhone Windows adapter placeholder (honestly reports unsupported UI automation)
- In-memory storage for the first PoC

## Requirements
- Windows 10/11 x64
- Python 3.11 or 3.12 recommended
- PowerShell
- Internet access for pip installation
- Docker Desktop is optional in v0.1

## 1. Check Python
Open PowerShell:

```powershell
py --version
py -0p
```

If `py` is not recognized, try:

```powershell
python --version
where.exe python
```

Install Python 3.12 x64 from https://www.python.org/downloads/windows/ if absent.
During installation, enable **Add python.exe to PATH** and install the Python Launcher.
Close and reopen PowerShell afterwards.

## 2. Install
Extract this folder to `D:\AIS-MAP` (or another location), then:

```powershell
cd D:\AIS-MAP
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\scripts\install.ps1
```

The script checks Python, creates `backend\.venv`, and installs requirements.

## 3. Run
```powershell
cd D:\AIS-MAP
.\scripts\run.ps1
```

Open:
- http://127.0.0.1:8000/health
- http://127.0.0.1:8000/api/v1/devices
- http://127.0.0.1:8000/docs

Stop server with `Ctrl+C`.

## 4. Test
Open a second PowerShell window:

```powershell
cd D:\AIS-MAP
.\scripts\test.ps1
```

Or run:
```powershell
cd D:\AIS-MAP\backend
.\.venv\Scripts\python.exe -m pytest -q
```

## 5. Try the API
List devices:
```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/v1/devices
```

Get one simulator:
```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/v1/devices/SIM-IP-001
```

Execute a simulated tap:
```powershell
$body = @{
  action = "tap"
  parameters = @{ x = 120; y = 300 }
} | ConvertTo-Json -Depth 5

Invoke-RestMethod -Method Post `
  -Uri http://127.0.0.1:8000/api/v1/devices/SIM-IP-001/actions `
  -ContentType "application/json" `
  -Body $body
```

Create a task:
```powershell
$body = @{
  device_id = "SIM-IP-001"
  action = "get_device_info"
  parameters = @{}
} | ConvertTo-Json -Depth 5

$result = Invoke-RestMethod -Method Post `
  -Uri http://127.0.0.1:8000/api/v1/tasks `
  -ContentType "application/json" `
  -Body $body

$result
Invoke-RestMethod "http://127.0.0.1:8000/api/v1/tasks/$($result.task_id)"
```

## 6. USB discovery PoC on Windows
1. Install Apple Devices from Microsoft Store (or Apple's supported device software).
2. Connect one iPhone with a known data-capable Lightning cable.
3. Unlock it and accept "Trust This Computer".
4. Confirm it appears in Apple Devices and Windows Device Manager.
5. Repeat for each phone, then connect all three through the hub.
6. Record each device model, iOS version and whether Windows detects it.

The v0.1 `ios_windows` adapter intentionally returns no physical devices until a verified discovery implementation is added. USB detection does not prove pairing, service access, screenshot capability, or UI automation support.

## Important architecture boundary
Windows can host AIS Control Server and Simulator. Full native iOS UI automation on physical iPhones generally requires macOS/Xcode with XCTest/XCUITest (for example, a Mac execution node). This project does not bypass iOS security, Activation Lock, passcodes, Face ID, or app permissions.

## Data persistence
v0.1 uses in-memory data. Restarting the server clears tasks and simulator action history. Do not expose this development server to the public internet. Authentication, PostgreSQL persistence, Redis queueing and audit hardening are planned for later versions.
