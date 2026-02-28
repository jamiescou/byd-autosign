@echo off
REM ============================================
REM BYD Auto Sign-in - Windows Task Scheduler Setup
REM 设置 Windows 任务计划程序，每天自动签到
REM ============================================

echo.
echo === BYD 自动签到 - 定时任务安装 ===
echo.

REM Get current directory
set SCRIPT_DIR=%~dp0
set NODE_PATH=node

REM Check Node.js
%NODE_PATH% --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found. Please install Node.js first.
    pause
    exit /b 1
)

echo [*] Script directory: %SCRIPT_DIR%
echo [*] Node.js found.
echo.

REM Check if session.json exists
if not exist "%SCRIPT_DIR%session.json" (
    echo [ERROR] session.json not found!
    echo [*] Please run first: node auto-sign.js --save YOUR_SESSION_ID ocean
    pause
    exit /b 1
)

echo [*] Creating scheduled task: BYD_AutoSign
echo [*] Schedule: Daily at 08:05
echo.

REM Create the scheduled task
schtasks /create /tn "BYD_AutoSign" /tr "\"%NODE_PATH%\" \"%SCRIPT_DIR%auto-sign.js\"" /sc daily /st 08:05 /rl highest /f

if %errorlevel% equ 0 (
    echo.
    echo [OK] Scheduled task created successfully!
    echo [*] Task name: BYD_AutoSign
    echo [*] Schedule: Every day at 08:05
    echo [*] To modify: Open Task Scheduler, find BYD_AutoSign
    echo [*] To remove: schtasks /delete /tn "BYD_AutoSign" /f
    echo.
    echo [*] Logs will be saved to: %SCRIPT_DIR%sign.log
) else (
    echo.
    echo [ERROR] Failed to create scheduled task.
    echo [*] Try running this script as Administrator.
)

echo.
pause
