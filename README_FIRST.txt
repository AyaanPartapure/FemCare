FEMCARE XYZ 3.0 — START HERE
============================
X = hardware source. Y = Python bridge / local REST API / SQLite.
Z = existing FemCare hybrid Android app, with new live telemetry screen.

1. Extract the entire ZIP into a normal folder (e.g. C:\Projects\FemCare_XYZ).
2. Double-click START_DEMO.bat. Requires Python 3.10+ installed. No pip packages for simulator.
3. Copy the Read token printed in the terminal. Keep the terminal open.
4. Open http://127.0.0.1:8765/ in your laptop browser. Paste token and connect.
5. Open http://127.0.0.1:8765/web/index.html for the app in your browser.
   Select Open hardware bridge, paste token, connect. Values are SIMULATED.
6. To install on Android, open the extracted project root in Android Studio,
   sync Gradle, then Build > Generate App Bundles or APKs > Generate APKs,
   or run gradlew.bat assembleDebug. Use the debug APK, not release.
7. Connect the phone using USB / adb reverse or private Wi-Fi (see README.md).

READ README.md for exact Android, USB serial, BLE and troubleshooting steps.
Read HARDWARE_PROTOCOL.md and share it with your hardware team.
Read QA_REPORT_XYZ.md for tested and untested parts.

The current package is source code, not a compiled APK. Actual band firmware,
BLE adapter and physical device behavior must be tested on your equipment.
Never represent simulator readings as physical sensor measurements. This is a
local research/demo prototype; not a clinically validated device or public service.
