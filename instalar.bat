@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Falta Node 22.13 o mas nuevo. Instalalo desde https://nodejs.org y vuelve a ejecutar este archivo.
  pause
  exit /b 1
)
node scripts\instalar.mjs
echo.
pause
