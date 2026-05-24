#!/usr/bin/env pwsh
# ============================================================
#  Push-Db.ps1
#  Pushes the Drizzle schema to the database (dev only)
# ============================================================

param(
    [string]$DatabaseUrl = $env:DATABASE_URL
)

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not $DatabaseUrl) {
    Write-Host "ERROR: DATABASE_URL is not set." -ForegroundColor Red
    Write-Host "Set it in your environment or pass -DatabaseUrl <connection-string>"
    exit 1
}

$env:DATABASE_URL = $DatabaseUrl

Write-Host "Pushing DB schema..." -ForegroundColor Cyan
pnpm --filter @workspace/db run push

if ($LASTEXITCODE -eq 0) {
    Write-Host "Schema pushed successfully." -ForegroundColor Green
} else {
    Write-Host "Schema push failed." -ForegroundColor Red
    exit $LASTEXITCODE
}
