@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install it from https://nodejs.org and run this file again.
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo npm is not installed. Install Node.js from https://nodejs.org and run this file again.
  pause
  exit /b 1
)
if not exist "node_modules\vite\package.json" (
  echo Installing packages...
  call npm install
  if errorlevel 1 (
    echo The package install failed. Check your internet connection and run this file again.
    pause
    exit /b 1
  )
)
echo Building the app...
call npm run build
if errorlevel 1 (
  echo The build failed. The app did not start. Read the messages above.
  pause
  exit /b 1
)
echo.
echo The app opens in your browser. The address is printed below.
echo Close this window to stop the app.
echo.
call npm run preview -- --open
pause
