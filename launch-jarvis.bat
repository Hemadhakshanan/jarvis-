@echo off
REM Jarvis AI Assistant - Quick Launcher
REM This script provides easy access to different running modes

cls
echo.
echo =============================================
echo    JARVIS AI ASSISTANT - Quick Launcher
echo =============================================
echo.
echo Choose how to run Jarvis:
echo.
echo 1. Dev Mode (with DevTools - for testing)
echo 2. Desktop App (packaged - normal use)
echo 3. Build Installer (create Windows installer)
echo 4. Web Server (original - localhost:3000)
echo 5. Exit
echo.

set /p choice="Enter your choice (1-5): "

if "%choice%"=="1" (
    echo.
    echo Starting Jarvis in Development Mode...
    npm run dev:electron
    goto end
)

if "%choice%"=="2" (
    echo.
    echo Starting Jarvis as Desktop App...
    npm run electron:start
    goto end
)

if "%choice%"=="3" (
    echo.
    echo Building Windows Installer...
    echo This may take a minute...
    npm run electron:build
    echo.
    echo Installer created in: dist\
    pause
    goto end
)

if "%choice%"=="4" (
    echo.
    echo Starting Web Server on localhost:3000...
    npm run start
    goto end
)

if "%choice%"=="5" (
    exit /b 0
)

echo Invalid choice. Please run the script again.

:end
pause
