@echo off
cd /d "%~dp0"
call gradlew.bat assembleDebug
if errorlevel 1 (
  echo Build failed. Check Android Studio SDK 35, Java 17 and Gradle Sync.
  pause
  exit /b 1
)
echo APK: %CD%\app\build\outputs\apk\debug\app-debug.apk
pause
