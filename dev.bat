@echo off
echo ========================================
echo Cogni - AI Second Brain
echo Development Script for Windows
echo ========================================
echo.

echo Starting development environment...
echo.
echo This will start:
echo   1. Python backend server (port 8000)
echo   2. Vite development server (port 1420)
echo   3. Tauri development window
echo.
echo Press Ctrl+C to stop all servers.
echo.

echo [1/2] Starting Python backend...
start "Cogni Backend" cmd /c "cd python-sidecar && python -m uvicorn src.main:app --host 127.0.0.1 --port 8000 --reload"
echo Python backend starting on http://127.0.0.1:8000
echo.

echo [2/2] Starting Tauri development...
call npm run tauri dev
echo.

echo Development environment stopped.
pause
