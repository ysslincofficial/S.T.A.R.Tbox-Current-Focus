#!/usr/bin/env pwsh
# ============================================================
#  Codegen.ps1
#  Regenerates API hooks and Zod schemas from the OpenAPI spec
# ============================================================

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "Running API codegen..." -ForegroundColor Cyan
pnpm --filter @workspace/api-spec run codegen

if ($LASTEXITCODE -eq 0) {
    Write-Host "Codegen complete." -ForegroundColor Green
} else {
    Write-Host "Codegen failed." -ForegroundColor Red
    exit $LASTEXITCODE
}
