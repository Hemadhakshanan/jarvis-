@echo off
title Jarvis AI Assistant Launcher
cd /d "%~dp0"

echo.
echo ========================================
echo   JARVIS AI ASSISTANT
echo ========================================
echo.
echo Starting Jarvis... This may take 15-20 seconds
echo.

npm run dev:electron

if errorlevel 1 (
    echo.
    echo ERROR: Failed to start Jarvis
    echo Please check the console output above
    pause
)


