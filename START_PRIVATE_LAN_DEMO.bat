@echo off
cd /d "%~dp0"
echo Prototype only: private Wi-Fi, synthetic data, no public Internet exposure.
echo Laptop IPv4 addresses:
ipconfig
where py >nul 2>&1
if errorlevel 1 (
  python bridge\gateway.py --mode simulator --host 0.0.0.0
) else (
  py -3 bridge\gateway.py --mode simulator --host 0.0.0.0
)
pause
