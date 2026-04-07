@echo off
chcp 65001 >nul
echo.
echo ╔═══════════════════════════════════════════════════════╗
echo ║     Building Aon GPT Portable Package                 ║
echo ╚═══════════════════════════════════════════════════════╝
echo.

set PACKAGE_NAME=aon-gpt-portable
set BUILD_DIR=%~dp0
set OUTPUT_DIR=%BUILD_DIR%%PACKAGE_NAME%

echo 📦 Creating portable package...
echo.

REM Clean previous build
if exist "%OUTPUT_DIR%" (
    echo 🧹 Cleaning previous build...
    rmdir /s /q "%OUTPUT_DIR%"
)

REM Create output directory
mkdir "%OUTPUT_DIR%"

REM Copy static files
echo 📁 Copying static files...
xcopy /e /i /q "%BUILD_DIR%dist\*" "%OUTPUT_DIR%\dist\" >nul

REM Copy server and startup files
echo 📄 Copying server files...
copy "%BUILD_DIR%server.js" "%OUTPUT_DIR%\" >nul
copy "%BUILD_DIR%start.bat" "%OUTPUT_DIR%\" >nul
copy "%BUILD_DIR%start.sh" "%OUTPUT_DIR%\" >nul
copy "%BUILD_DIR%.env" "%OUTPUT_DIR%\" >nul
copy "%BUILD_DIR%PORTABLE-README.md" "%OUTPUT_DIR%\README.md" >nul
copy "%BUILD_DIR%package-portable.json" "%OUTPUT_DIR%\package.json" 㹮ul

REM Create zip file
echo 📦 Creating zip archive...
cd "%BUILD_DIR%"
powershell -Command "Compress-Archive -Path '%PACKAGE_NAME%' -DestinationPath '%PACKAGE_NAME%.zip' -Force"

echo.
echo ✅ Build complete!
echo.
echo 📂 Output: %OUTPUT_DIR%
echo 📦 Zip: %BUILD_DIR%%PACKAGE_NAME%.zip
echo.
echo 📋 To use:
echo    1. Copy '%PACKAGE_NAME%' folder to any computer
echo    2. Run 'start.bat' (Windows) or './start.sh' (Mac/Linux)
echo    3. Open http://localhost:3000 in browser
echo.
pause
