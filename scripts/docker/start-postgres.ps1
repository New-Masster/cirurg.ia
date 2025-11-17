param(
    [switch]$Detach = $true
)

Set-StrictMode -Version Latest
Write-Host "Starting postgres via docker-compose..." -ForegroundColor Cyan
$compose = Join-Path (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path 'docker-compose.yml'
if (-not (Test-Path $compose)) {
    Write-Host "docker-compose.yml not found at repo root." -ForegroundColor Red
    exit 1
}

if ($Detach) {
    docker compose up -d --remove-orphans
} else {
    docker compose up --remove-orphans
}

Write-Host "Postgres container requested. Check status with: docker ps or docker compose ps" -ForegroundColor Green
