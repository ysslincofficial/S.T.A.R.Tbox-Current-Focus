#!/usr/bin/env pwsh
# ============================================================
#  Test-Api.ps1
#  Smoke-tests the API endpoints
#  Usage: .\scripts\Test-Api.ps1 [-BaseUrl http://localhost:8080]
# ============================================================

param([string]$BaseUrl = "http://localhost:8080")

$pass = 0
$fail = 0

function Test-Endpoint {
    param([string]$Name, [scriptblock]$Test)
    try {
        & $Test
        Write-Host "  PASS  $Name" -ForegroundColor Green
        $script:pass++
    } catch {
        Write-Host "  FAIL  $Name — $($_.Exception.Message)" -ForegroundColor Red
        $script:fail++
    }
}

Write-Host ""
Write-Host "Testing API at $BaseUrl" -ForegroundColor Cyan
Write-Host ""

Test-Endpoint "GET /api/healthz returns status ok" {
    $r = Invoke-RestMethod "$BaseUrl/api/healthz"
    if ($r.status -ne "ok") { throw "Expected status=ok, got $($r.status)" }
}

Test-Endpoint "GET /api/frameworks returns array" {
    $r = Invoke-RestMethod "$BaseUrl/api/frameworks"
    if ($r.frameworks.Count -eq 0) { throw "Expected non-empty frameworks array" }
    Write-Host "    ($($r.frameworks.Count) frameworks)" -ForegroundColor DarkGray
}

Test-Endpoint "POST /api/synthesize rejects missing body" {
    try {
        Invoke-RestMethod "$BaseUrl/api/synthesize" -Method Post `
            -ContentType "application/json" -Body '{}'
        throw "Expected 400 error"
    } catch {
        if ($_.Exception.Message -notmatch "400") { throw }
    }
}

Write-Host ""
Write-Host "Results: $pass passed, $fail failed" -ForegroundColor $(if ($fail -gt 0) { "Red" } else { "Green" })
if ($fail -gt 0) { exit 1 }
