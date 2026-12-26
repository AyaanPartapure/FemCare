@echo off
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 (
  python bridge\gateway.py --mode simulator
) else (
  py -3 bridge\gateway.py --mode simulator
)
pause
