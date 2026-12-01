@echo off
rem Double-click to run the WorkFusion UI locally on http://localhost:5173.
rem Installs packages on the first run, then starts the Vite dev server and opens the browser.
rem The API must be running too: double-click run-api.cmd in the WorkFusion-API folder.
setlocal
title WorkFusion UI
cd /d "%~dp0"

echo === WorkFusion UI ===
echo.

rem --- Node.js ------------------------------------------------------------------
where node >nul 2>&1
if errorlevel 1 (
  echo [X] Node.js was not found. Install Node.js 24 or later from https://nodejs.org
  goto :fail
)
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)"
if errorlevel 1 (
  for /f %%v in ('node --version') do echo [X] Node.js %%v is too old. This app needs Node.js 24 or later: https://nodejs.org
  goto :fail
)

rem --- Packages -----------------------------------------------------------------
if not exist "node_modules\" (
  echo Installing packages (first run only^)...
  call npm install
  if errorlevel 1 (
    echo [X] npm install failed. See the messages above.
    goto :fail
  )
)

rem --- Check the API ------------------------------------------------------------
curl.exe -sk -o nul --max-time 3 https://localhost:7180/openapi/v1.json
if errorlevel 1 (
  echo [!] The API is not answering at https://localhost:7180. Pages will show errors until it is running.
  echo     Start it by double-clicking run-api.cmd in the WorkFusion-API folder.
  echo.
)

rem --- Dev server ---------------------------------------------------------------
echo Starting the UI at http://localhost:5173 . Press Ctrl+C to stop it.
echo.
rem Open the browser a few seconds after the server starts.
start "" /b cmd /c "ping -n 6 127.0.0.1 >nul & start http://localhost:5173"
call npm run dev
if errorlevel 1 goto :fail
goto :eof

:fail
echo.
echo The UI did not start.
pause
exit /b 1
