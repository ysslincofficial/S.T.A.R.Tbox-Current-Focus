#!/usr/bin/env pwsh
# ============================================================
#  Invoke-ApiServer.ps1
#  Runs the PowerShell API server directly
#  Usage: .\scripts\Invoke-ApiServer.ps1 [-Port 8080]
# ============================================================

param([int]$Port = 8080)

$root   = Split-Path -Parent $PSScriptRoot
$script = Join-Path $root "artifacts/api-server/server.ps1"

if (-not (Test-Path $script)) {
    Write-Host "ERROR: server.ps1 not found at $script" -ForegroundColor Red
    exit 1
}

if (-not $env:GROQ_API_KEY) {
    Write-Host "WARNING: GROQ_API_KEY is not set — synthesize endpoint will fail." -ForegroundColor Yellow
}

$env:PORT = $Port
& $script -Port $Port
