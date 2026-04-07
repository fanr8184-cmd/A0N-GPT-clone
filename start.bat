@echo off
echo =========================================
echo    Aon GPT Server
echo =========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo Error: Node.js not found. Please install Node.js first.
    pause
    exit /b 1
)

echo Node.js version:
node --version
echo.
echo Starting server...
echo.

node server.js

echo.
echo Server stopped.
pause
