# AIS-MAP Core v0.1

Windows-first foundation for AIS Mobile Automation Platform.

## Scope
- FastAPI backend
- Physical iPhone discovery over USB (usbmux, via pymobiledevice3)
- Device Gateway abstraction
- Device listing, details, action execution
- Task creation/status/history
- Screenshot and app launch/terminate on physical iPhones over a pymobiledevice3 tunnel; touch/keyboard input is not supported on Windows (HTTP 501)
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

Get one connected iPhone (use the UDID from the device list):
```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/v1/devices/<UDID>
```

Create a task:
```powershell
$body = @{
  device_id = "<UDID>"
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

The `ios_windows` adapter discovers USB-connected iPhones through Apple's usbmux service (Apple Mobile Device Service) using `pymobiledevice3`. A trusted phone is listed as `online` with its name, model and iOS version; an untrusted or locked phone is listed as `untrusted`. Physical devices report `automation_ready: false`, a `readiness_detail` explaining the current state, and the list of `supported_actions`.

To run actions on the real iPhone (iOS 17+):
1. Turn on Developer Mode on the iPhone (Settings > Privacy & Security > Developer Mode). If the menu is hidden, run `.\backend\.venv\Scripts\python.exe -m pymobiledevice3 amfi reveal-developer-mode`.
2. Mount the Developer Disk Image once per boot: `.\backend\.venv\Scripts\python.exe -m pymobiledevice3 mounter auto-mount`.
3. In an **Administrator** PowerShell, keep the tunnel running: `.\backend\.venv\Scripts\python.exe -m pymobiledevice3 remote tunneld`.

With the tunnel up, `get_screenshot`, `launch_app` and `terminate_app` run on the device (the UI shows **Partial**); the latest screenshot is served at `GET /api/v1/devices/<UDID>/screenshot`. Without the tunnel these actions return HTTP 503. `tap`, `swipe` and `input_text` return HTTP 501: they need XCUITest/WebDriverAgent on a Mac execution node.

## Important architecture boundary
Windows can host the AIS Control Server. Full native iOS UI automation on physical iPhones generally requires macOS/Xcode with XCTest/XCUITest (for example, a Mac execution node). This project does not bypass iOS security, Activation Lock, passcodes, Face ID, or app permissions.

## Data persistence
v0.1 uses in-memory data. Restarting the server clears task history. Do not expose this development server to the public internet. Authentication, PostgreSQL persistence, Redis queueing and audit hardening are planned for later versions.
