@echo off
echo Starting PromptForge Web App Only...
echo.

cd apps\web

REM Check if node_modules exists in web app
if not exist "node_modules" (
    echo Installing web app dependencies...
    call npm install
    if errorlevel 1 (
        echo Failed to install web dependencies
        pause
        exit /b 1
    )
)

echo Starting Next.js development server...
echo Web app will be available at http://localhost:3000
echo.
echo Press Ctrl+C to stop

REM Try different ways to start Next.js
call npx next dev
if errorlevel 1 (
    echo Trying alternative method...
    call node_modules\.bin\next dev
)

pause