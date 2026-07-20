@echo off
setlocal
cd /d "%~dp0"

if not exist .env.local (
  echo Missing .env.local. Copy it from the PRIVATE starter kit first.
  pause
  exit /b 1
)

if not exist private\winner_registry.json (
  echo Missing private\winner_registry.json. Copy it from the PRIVATE starter kit first.
  pause
  exit /b 1
)

echo Checking project packages...
call corepack pnpm@11.12.0 install --frozen-lockfile
if errorlevel 1 (
  echo Package installation failed.
  pause
  exit /b 1
)

echo Starting the GROC Trophy OTP Portal...
call corepack pnpm@11.12.0 dev
pause
