@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Please install Node.js 22.13 or newer from https://nodejs.org/
  pause
  exit /b 1
)
if not exist "dist\index.html" (
  if not exist "node_modules\.bin\vite.cmd" (
    call npm ci
    if errorlevel 1 goto failed
  )
  call npm run build
  if errorlevel 1 goto failed
)
set "PORT=4317"
node server.mjs --open
if errorlevel 1 goto failed
exit /b 0
:failed
echo MaS could not start. Check the message above.
pause
exit /b 1
