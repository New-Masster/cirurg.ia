<#
.SYNOPSIS
  Inicia o backend em uma nova janela do PowerShell usando o Python da venv local.

.DESCRIPTION
  Este script abre uma nova janela do PowerShell e executa o comando
  `.venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port <port>`.
  Opcionalmente limpa variáveis CA que podem atrapalhar `pip`/`requests` (use -ClearCA).

.PARAMETER Port
  Porta para o uvicorn (padrão 8000).

.PARAMETER ClearCA
  Se fornecido, limpa temporariamente `REQUESTS_CA_BUNDLE`, `CURL_CA_BUNDLE` e `SSL_CERT_FILE`.

EXAMPLE
  .\scripts\start-backend-dev.ps1 -Port 8000 -ClearCA
#>
<#
.SYNOPSIS
  Inicia o backend em uma nova janela do PowerShell usando o Python da venv local.

.DESCRIPTION
  Este script abre uma nova janela do PowerShell e executa o comando
  `.venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port <port>`.
  Opcionalmente limpa variáveis CA que podem atrapalhar `pip`/`requests` (use -ClearCA).

.PARAMETER Port
  Porta para o uvicorn (padrão 8000).

.PARAMETER ClearCA
  Se fornecido, limpa temporariamente `REQUESTS_CA_BUNDLE`, `CURL_CA_BUNDLE` e `SSL_CERT_FILE`.

EXAMPLE
  .\scripts\start-backend-dev.ps1 -Port 8000 -ClearCA
#>

param(
  [int]$Port = 8000,
  [switch]$ClearCA,
  [switch]$NewWindow
)

function Resolve-VenvPython {
  $cwd = (Get-Location).Path
  $p1 = Join-Path $cwd '.venv\Scripts\python.exe'
  $p2 = Join-Path $cwd '..\.venv\Scripts\python.exe'
  if (Test-Path $p1) { return (Resolve-Path $p1).Path }
  if (Test-Path $p2) { return (Resolve-Path $p2).Path }
  return $null
}

$venvPython = Resolve-VenvPython
if (-not $venvPython) {
  Write-Warning "Não foi encontrado `.venv\Scripts\python.exe` no diretório atual. Verifique se a venv existe e ative-a manualmente." 
}

if ($NewWindow) {
  # comport. legado: abre nova janela
  $uvicornCmd = if ($venvPython) { "& `"$venvPython`" -m uvicorn backend.main:app --host 0.0.0.0 --port $Port" } else { "python -m uvicorn backend.main:app --host 0.0.0.0 --port $Port" }
  if ($ClearCA) {
    $pre = '$env:REQUESTS_CA_BUNDLE=""; $env:CURL_CA_BUNDLE=""; $env:SSL_CERT_FILE=""; '
    $command = $pre + $uvicornCmd
  } else {
    $command = $uvicornCmd
  }
  Start-Process -FilePath powershell -ArgumentList '-NoExit', '-Command', $command
  Write-Host "Iniciando backend em nova janela do PowerShell (porta $Port)." -ForegroundColor Green
  return
}

# Execução no terminal atual (padrão)
$oldRequests = $env:REQUESTS_CA_BUNDLE
$oldCurl = $env:CURL_CA_BUNDLE
$oldSSL = $env:SSL_CERT_FILE
if ($ClearCA) {
  $env:REQUESTS_CA_BUNDLE = ""
  $env:CURL_CA_BUNDLE = ""
  $env:SSL_CERT_FILE = ""
  Write-Host "Variáveis CA temporariamente limpas para esta sessão." -ForegroundColor Yellow
}

try {
  if ($venvPython) {
    & $venvPython -m uvicorn backend.main:app --host 0.0.0.0 --port $Port
  } else {
    & python -m uvicorn backend.main:app --host 0.0.0.0 --port $Port
  }
} finally {
  if ($ClearCA) {
    if ($null -ne $oldRequests) { $env:REQUESTS_CA_BUNDLE = $oldRequests } else { Remove-Item Env:REQUESTS_CA_BUNDLE -ErrorAction SilentlyContinue }
    if ($null -ne $oldCurl) { $env:CURL_CA_BUNDLE = $oldCurl } else { Remove-Item Env:CURL_CA_BUNDLE -ErrorAction SilentlyContinue }
    if ($null -ne $oldSSL) { $env:SSL_CERT_FILE = $oldSSL } else { Remove-Item Env:SSL_CERT_FILE -ErrorAction SilentlyContinue }
    Write-Host "Variáveis CA restauradas (se existiam)." -ForegroundColor Green
  }
}
