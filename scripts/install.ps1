$ErrorActionPreference = "Stop"

Write-Host "=== AIS-MAP Core v0.1 installer ===" -ForegroundColor Cyan

$PythonLauncher = Get-Command py -ErrorAction SilentlyContinue
$PythonCommand = Get-Command python -ErrorAction SilentlyContinue

if ($PythonLauncher) {
    $VersionOutput = & py -3 --version 2>&1
    Write-Host "Detected: $VersionOutput"
    $PyExe = "py"
    $PyArgs = @("-3")
} elseif ($PythonCommand) {
    $VersionOutput = & python --version 2>&1
    Write-Host "Detected: $VersionOutput"
    $PyExe = "python"
    $PyArgs = @()
} else {
    Write-Host "Python was not found." -ForegroundColor Yellow
    Write-Host "Install Python 3.11 or 3.12 x64 from https://www.python.org/downloads/windows/"
    Write-Host "Enable 'Add python.exe to PATH', then reopen PowerShell and rerun this script."
    exit 1
}

$Backend = Join-Path $PSScriptRoot "..\backend"
$Backend = (Resolve-Path $Backend).Path
$VenvPython = Join-Path $Backend ".venv\Scripts\python.exe"

if (-not (Test-Path $VenvPython)) {
    Write-Host "Creating virtual environment..."
    & $PyExe @PyArgs -m venv (Join-Path $Backend ".venv")
    if ($LASTEXITCODE -ne 0) { throw "Could not create Python virtual environment." }
}

Write-Host "Upgrading pip..."
& $VenvPython -m pip install --upgrade pip
if ($LASTEXITCODE -ne 0) { throw "pip upgrade failed." }

Write-Host "Installing dependencies..."
& $VenvPython -m pip install -r (Join-Path $Backend "requirements.txt")
if ($LASTEXITCODE -ne 0) { throw "Dependency installation failed." }

Write-Host "Installation complete." -ForegroundColor Green
Write-Host "Run: .\scripts\run.ps1"
