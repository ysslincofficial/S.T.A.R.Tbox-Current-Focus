#!/usr/bin/env pwsh
# ============================================================
#  Start-App.ps1
#  Starts the full application (API server + frontend)
# ============================================================

param(
    [switch]$ApiOnly,
    [switch]$FrontendOnly
)

$root = Split-Path -Parent $PSScriptRoot

function Start-Service {
    param([string]$Name, [string]$Command, [string]$WorkDir = $root)
    Write-Host "Starting $Name..." -ForegroundColor Cyan
    $job = Start-Job -ScriptBlock {
        param($dir, $cmd)
        Set-Location $dir
        Invoke-Expression $cmd
    } -ArgumentList $WorkDir, $Command
    return $job
}

$jobs = @()

if (-not $FrontendOnly) {
    $jobs += Start-Service -Name "API Server (PowerShell)" `
        -Command "pwsh `"$root/artifacts/api-server/server.ps1`""
}

if (-not $ApiOnly) {
    $jobs += Start-Service -Name "Platform (Vite)" `
        -Command "pnpm --filter @workspace/platform run dev"
}

Write-Host ""
Write-Host "All services started. Press Ctrl+C to stop." -ForegroundColor Green
Write-Host ""

try {
    while ($true) {
        foreach ($job in $jobs) {
            $output = Receive-Job -Job $job
            if ($output) { Write-Host $output }
        }
        Start-Sleep -Milliseconds 500
    }
} finally {
    Write-Host "Stopping services..." -ForegroundColor Yellow
    $jobs | Stop-Job
    $jobs | Remove-Job
}
