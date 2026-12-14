@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (
  echo Please install Node.js 24 LTS first.
  pause
  exit /b 1
)
if not exist "dist\index.html" (
  if not exist "node_modules\.bin\vite.cmd" (
    call npm ci --no-audit --no-fund || goto :failed
  )
  call npm run build || goto :failed
)
node tools\launch.mjs
if errorlevel 1 goto :failed
exit /b 0
:failed
echo Failed to start JR Station Walk.
pause
exit /b 1
