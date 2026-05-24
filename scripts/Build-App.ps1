#!/usr/bin/env pwsh
# ============================================================
#  Build-App.ps1
#  Typechecks and builds all workspace packages
# ============================================================

param(
    [switch]$TypecheckOnly,
    [switch]$SkipTypecheck
)

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Invoke-Step {
    param([string]$Label, [string]$Command)
    Write-Host ""
    Write-Host "── $Label" -ForegroundColor Cyan
    $result = Invoke-Expression $Command
    if ($LASTEXITCODE -ne 0) {
        Write-Host "FAILED: $Label" -ForegroundColor Red
        exit $LASTEXITCODE
    }
    Write-Host "OK" -ForegroundColor Green
    return $result
}

if (-not $SkipTypecheck) {
    Invoke-Step -Label "Typecheck (libs)" -Command "pnpm run typecheck:libs"
    Invoke-Step -Label "Typecheck (all)" -Command "pnpm run typecheck"
}

if (-not $TypecheckOnly) {
    Invoke-Step -Label "Build all packages" -Command "pnpm run build"
}

Write-Host ""
Write-Host "Build complete." -ForegroundColor Green
