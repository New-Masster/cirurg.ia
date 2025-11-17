Set-StrictMode -Version Latest
Write-Host "Stopping postgres via docker-compose..." -ForegroundColor Cyan
$compose = Join-Path (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path 'docker-compose.yml'
if (-not (Test-Path $compose)) {
    Write-Host "docker-compose.yml not found at repo root." -ForegroundColor Red
    exit 1
}

docker compose down
Write-Host "Stopped postgres containers." -ForegroundColor Green
