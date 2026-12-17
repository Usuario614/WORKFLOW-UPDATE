@echo off
setlocal
cd /d "%~dp0"
echo WorkflowProof 0.15.0
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)"
if errorlevel 1 goto :node_error
if not exist .env.local copy /y .env.example .env.local >nul
if errorlevel 1 goto :error
call npm ci
if errorlevel 1 goto :error
call npm run dev
if errorlevel 1 goto :error
exit /b 0
:node_error
echo Se requiere Node.js 22 o superior.
pause
exit /b 1
:error
echo No se pudo completar el inicio. Revisa la conexion a npm y los mensajes anteriores.
pause
exit /b 1
