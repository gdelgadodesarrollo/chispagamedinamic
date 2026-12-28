@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Falta Node.js: https://nodejs.org & pause & exit /b 1)
if not exist servicio\node_modules (echo Preparando por primera vez... & pushd servicio & call npm install --no-audit --no-fund & popd)
node servicio\iniciar.js
pause
