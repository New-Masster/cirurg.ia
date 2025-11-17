[CmdletBinding()]
param(
  [switch]$IncludeOptional,
  [switch]$ForceEnv,
  [switch]$ClearCA,
  [string]$Python,
  [switch]$NoInstall
)

Set-StrictMode -Version Latest
Write-Host "Starting development setup..." -ForegroundColor Cyan

# Resolve repo root (parent of the scripts directory)
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$repoRoot = Resolve-Path (Join-Path $scriptDir '..')
Push-Location $repoRoot

# Helper: find a usable python executable
function Find-Python {
  param([string]$fallback)
  if ($PSBoundParameters.ContainsKey('Python') -and $Python) {
    return $Python
  }
  $candidates = @('python', 'python3', 'py -3')
  foreach ($c in $candidates) {
    try {
      $p = Get-Command $c -ErrorAction SilentlyContinue
      if ($p) { return $p.Source }
    } catch { }
  }
  return $fallback
}

$systemPython = Find-Python -fallback $null
if (-not $systemPython) {
  Write-Host "ERROR: Python not found. Please install Python 3.8+ and ensure 'python' is on PATH." -ForegroundColor Red
  Pop-Location
  exit 1
}

# Create venv if missing using the system python
if (-not (Test-Path -Path ".venv")) {
  Write-Host "Creating virtual environment in .venv using: $systemPython" -ForegroundColor Cyan
  try {
    & $systemPython -m venv .venv
  } catch {
    Write-Host "Failed to create virtualenv with ${systemPython}: $_" -ForegroundColor Red
    Pop-Location
    exit 1
  }
} else {
  Write-Host ".venv already exists, using existing environment." -ForegroundColor Yellow
}

# Determine the venv python path (cross-platform)
$venvPython = Join-Path $repoRoot '.venv\Scripts\python.exe'
if (-not (Test-Path $venvPython)) {
  $venvPython = Join-Path $repoRoot '.venv/bin/python'
}
if (-not (Test-Path $venvPython)) {
  Write-Host "ERROR: python executable not found inside .venv. Please check virtualenv creation." -ForegroundColor Red
  Pop-Location
  exit 1
}

Write-Host "Using venv python: $venvPython" -ForegroundColor Cyan

# Optional: temporarily clear SSL CA env vars if requested (common Windows issues)
$savedCA = @{}
$caVars = 'CURL_CA_BUNDLE','SSL_CERT_FILE','REQUESTS_CA_BUNDLE'
if ($ClearCA) {
  foreach ($v in $caVars) {
    $savedCA[$v] = (Get-Item -Path "Env:$v" -ErrorAction SilentlyContinue).Value
    Set-Item -Path "Env:$v" -Value "" -Force
  }
  Write-Host "Cleared SSL CA env vars for this session to avoid pip TLS issues." -ForegroundColor Yellow
}

if (-not $NoInstall) {
  Write-Host "Upgrading pip and installing requirements..." -ForegroundColor Cyan
  try {
    & $venvPython -m pip install --upgrade pip setuptools wheel
  } catch {
    Write-Host "Warning: pip upgrade failed. If you see TLS/CA errors, try running the script with -ClearCA or configure SSL_CERT_FILE." -ForegroundColor Yellow
  }

  $reqFile = Join-Path $repoRoot 'backend\requirements.txt'
  if (Test-Path $reqFile) {
    try {
      & $venvPython -m pip install -r $reqFile
    } catch {
      Write-Host "Error installing requirements from ${reqFile}:" -ForegroundColor Red
      Write-Host $_.Exception.Message
      Write-Host "If the error mentions TLS CA certificate bundle, re-run with -ClearCA or fix your system CA config." -ForegroundColor Yellow
    }
  } else {
    Write-Host "ERROR: requirements file not found: ${reqFile}" -ForegroundColor Red
  }

  if ($IncludeOptional) {
    $optReq = Join-Path $repoRoot 'backend\requirements-optional.txt'
    if (Test-Path $optReq) {
      Write-Host "Installing optional requirements..." -ForegroundColor Cyan
      try {
        & $venvPython -m pip install -r $optReq
      } catch {
        Write-Host "Optional requirements installation failed: $_" -ForegroundColor Yellow
      }
    } else {
      Write-Host "Optional requirements file not found: ${optReq}" -ForegroundColor Yellow
    }
  }
} else {
  Write-Host "Skipping package installation (-NoInstall supplied)." -ForegroundColor Yellow
}

# Restore CA env vars from saved values (if we cleared them) — restore previous values
if ($ClearCA) {
  foreach ($k in $savedCA.Keys) {
    if ($null -ne $savedCA[$k] -and $savedCA[$k].Length -gt 0) {
      Set-Item -Path "Env:$k" -Value $savedCA[$k] -Force
    } else {
      Remove-Item -Path "Env:$k" -ErrorAction SilentlyContinue
    }
  }
  Write-Host "Restored previous SSL CA env vars." -ForegroundColor Cyan
}

# Copy .env.example -> .env if requested or missing
$envExample = Join-Path $repoRoot 'backend\.env.example'
$envTarget = Join-Path $repoRoot 'backend\.env'
if ((-not (Test-Path $envTarget)) -or $ForceEnv) {
  if (Test-Path $envExample) {
    Copy-Item -Path $envExample -Destination $envTarget -Force
    Write-Host "Copied ${envExample} -> ${envTarget}" -ForegroundColor Green
    Write-Host "Please edit 'backend/.env' and fill your credentials (ROBOFLOW_API_KEY, ROBOFLOW_MODEL_ID) before running the server." -ForegroundColor Yellow
  } else {
    Write-Host "Warning: ${envExample} not found; create backend/.env manually from the repo docs." -ForegroundColor Yellow
  }
} else {
  Write-Host "$envTarget already exists. Use -ForceEnv to overwrite." -ForegroundColor Yellow
}

Write-Host "Setup complete." -ForegroundColor Green
Write-Host "Activate the venv with: .\.venv\Scripts\Activate.ps1" -ForegroundColor Green
Write-Host "Start the backend: .\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload" -ForegroundColor Green
Pop-Location
