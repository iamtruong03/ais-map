$ErrorActionPreference = "Stop"
$Root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$Frontend = Join-Path $Root "frontend"

if (-not (Test-Path (Join-Path $Frontend "node_modules"))) {
    Write-Host "Installing frontend dependencies..." -ForegroundColor Cyan
    Set-Location $Frontend
    npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install failed." }
}

Set-Location $Frontend
npm run dev
