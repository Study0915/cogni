@echo off
echo ========================================
echo Cogni - AI Second Brain
echo Build Script for Windows
echo ========================================
echo.

echo [1/4] Installing frontend dependencies...
call npm install
if %errorlevel% neq 0 (
    echo Failed to install frontend dependencies!
    pause
    exit /b 1
)
echo Frontend dependencies installed successfully!
echo.

echo [2/4] Building frontend...
call npm run build
if %errorlevel% neq 0 (
    echo Failed to build frontend!
    pause
    exit /b 1
)
echo Frontend built successfully!
echo.

echo [3/4] Building Tauri application...
call npm run tauri build
if %errorlevel% neq 0 (
    echo Failed to build Tauri application!
    pause
    exit /b 1
)
echo Tauri application built successfully!
echo.

echo [4/4] Build complete!
echo.
echo Output files can be found in:
echo   - src-tauri\target\release\
echo   - src-tauri\target\release\bundle\
echo.
echo ========================================
echo Build completed successfully!
echo ========================================
pause
