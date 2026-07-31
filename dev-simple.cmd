@echo off
echo Starting PromptForge Development Environment...
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
    if errorlevel 1 (
        echo Failed to install dependencies
        pause
        exit /b 1
    )
)

REM Start development servers
echo Starting development servers...
echo Web app will be available at http://localhost:3000
echo API will be available at http://localhost:3001
echo.
echo Press Ctrl+C to stop
call npm run dev