Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
Write-Host 'WorkflowProof 0.15.0' -ForegroundColor Green
& node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)"
if ($LASTEXITCODE -ne 0) { throw 'Se requiere Node.js 22 o superior.' }
if (-not (Test-Path -LiteralPath '.env.local')) { Copy-Item -LiteralPath '.env.example' -Destination '.env.local' }
Write-Host 'Instalando las versiones del lockfile...'
& npm.cmd ci
if ($LASTEXITCODE -ne 0) { throw 'npm ci fallo. Revisa Node.js y la conexion a npm.' }
& npm.cmd run dev
if ($LASTEXITCODE -ne 0) { throw 'No se pudo iniciar el servidor local.' }
