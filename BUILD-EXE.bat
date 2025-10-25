@echo off
echo ========================================
echo Building Custom IDE EXE
echo ========================================
echo.

cd /d "%~dp0"

echo Step 1: Building project...
call npm run build
if errorlevel 1 (
    echo ERROR: Build failed!
    pause
    exit /b 1
)

echo.
echo Step 2: Creating EXE...
call npx electron-builder --win portable --x64 --config electron-builder.yml
if errorlevel 1 (
    echo ERROR: EXE creation failed!
    pause
    exit /b 1
)

echo.
echo ========================================
echo SUCCESS! EXE created in release folder
echo ========================================
echo.
start explorer release
pause
