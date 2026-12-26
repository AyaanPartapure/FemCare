# FemCare XYZ 3.0 — Local hardware integration prototype

## 1. Architecture

```text
X: hardware / separate test simulator
   USB serial (newline JSON or hex V2 frame) OR BLE (FC00 / FC02)
                 │
                 ▼
Y: FemCare Bridge (Python, protocol decoder, validation, REST API)
   SQLite persistent telemetry → GET status / latest / history
                 │
                 ▼
Z: FemCare Android app (Java + Android WebView + HTML/CSS/JS)
   Native read-only local API proxy → live telemetry dashboard
   Existing fictional cycle, wellness, health journal, FemiAI remain offline.
```

The Python bridge replaces the need to implement BLE inside the current Android
app. It runs on your laptop. The API is implemented using Python's standard
library HTTP server, not Flask, so the simulator and local backend can be run
with no package installations. SQLite is part of Python. This is deliberately
an easy-to-deploy *local* prototype; for a public/clinical deployment replace
the server with an authenticated TLS production backend and redesign privacy,
identity, consent and data retention. The legacy website assets are preserved,
but their prior backend is not bundled in this archive. This new backend is
for wearable telemetry, not a cloud version of the entire wellness journal.

## 2. First run — no hardware needed

Requirements: Windows 10/11, Python 3.10 or newer. In the extracted folder,
double-click `START_DEMO.bat` or open Command Prompt and run:

```bat
py -3 bridge\gateway.py --mode simulator
```

Keep this window running. The terminal prints the URL and a generated read token.
Open `http://127.0.0.1:8765/` in your laptop browser, paste the token and click
Connect. It receives synthetic V2 packets every two seconds. Open the app in the
browser via `http://127.0.0.1:8765/web/index.html`; tap **Open hardware bridge**,
paste the same token and connect. Use Home or Health to see live telemetry.
No Android Studio is needed for this browser demonstration.

If `py` is not recognized, use `python` instead. Check `python --version`.
If port 8765 is already in use, stop the old gateway or use `--port 8766`
and use the new port in all URLs/ADB commands. Only run one gateway per database
at a time. The token is saved in `runtime/token.txt`; the database is created
as `runtime/readings.sqlite3` on first start. No private data or shared default
password is bundled. Do not share your token publicly.

## 3. Build Android APK (one-time setup)

1. Open Android Studio → File → Open → select the extracted `FemCare_XYZ` root,
   containing `settings.gradle` (not the app folder).
2. Install Android SDK Platform 35, build tools and platform-tools using SDK Manager.
   Use a Gradle JDK compatible with AGP 8.7.x (Java 17 recommended).
3. Allow Gradle sync to finish. The included wrapper bootstraps Gradle 8.9; first
   build requires Internet to download Gradle and Android dependencies. If Studio
   asks for an SDK location, set it to your locally installed Android SDK.
4. Android Studio → Build → Generate App Bundles or APKs → Generate APKs.
   Or run in Command Prompt from the project root:

```bat
gradlew.bat assembleDebug
```

Or double-click `BUILD_DEBUG_APK.bat` after setting up Java/SDK. The output is
`app\build\outputs\apk\debug\app-debug.apk`. Install the APK on your phone
using Android Studio Run or ADB. The base app has no native BLE permissions
because the Python bridge, not the phone, communicates with the band.

The debug manifest allows local HTTP. Release manifest blocks cleartext HTTP;
this prototype cannot use the local HTTP bridge in a release build. Do not turn
on public cleartext access. Android compile/install could not be verified in the
authoring environment; run these steps locally before your evaluation.

## 4. Connect your Android phone to the bridge

### Option A — USB (recommended first, no Wi-Fi needed)

- Enable Developer options and USB debugging on the phone; connect by a data USB
  cable and accept the RSA authorization. Open Command Prompt on the laptop.
- Start the simulator using `START_DEMO.bat` (default loopback binding).
- Run these commands. The path below is the typical Windows SDK location;
  substitute your own if Android Studio uses another one.

```bat
"%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" devices
"%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" reverse tcp:8765 tcp:8765
"%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" install -r app\build\outputs\apk\debug\app-debug.apk
```

If more than one device is connected, use `adb -s DEVICE_SERIAL ...` on each
command. If the old app was signed with a different key, Android may refuse
replacement; uninstalling it removes its old local demo data. Back up anything
needed first. On the phone: launch FemCare → **Open hardware bridge** → address
`127.0.0.1:8765` → paste the terminal token → Connect. USB reverse forwards the
phone's loopback port to the laptop. It may need to be recreated after unplugging.

### Option B — private Wi-Fi

1. Stop any running bridge. Put phone and laptop on the same trusted Wi-Fi or
   private hotspot. Run `START_PRIVATE_LAN_DEMO.bat` (or command below).
2. `ipconfig` shows the IPv4 address of the laptop's active Wi-Fi adapter.
3. If Windows Firewall prompts, allow Python only on the private network;
   do not allow it on public networks. Ensure the Wi-Fi does not isolate clients.
4. In the Android app enter the actual laptop IPv4 address and port,
   e.g. `192.168.1.5:8765` (no `http://`, path or trailing slash), then token.

```bat
py -3 bridge\gateway.py --mode simulator --host 0.0.0.0
```

For a quick test on the phone's browser, open `http://LAPTOP_IP:8765/` first.
If the browser cannot reach it, fix Wi-Fi/firewall before debugging the APK.
Only use synthetic or non-sensitive bench data on this local HTTP network.
Do not port-forward, use a public hotspot, or expose this server to the internet.
Stop the server and remove the firewall allowance after evaluation.

## 5. Replace the simulator with actual hardware (X)

The source adapters are written, but the physical board and its firmware must
match the contract in `HARDWARE_PROTOCOL.md`. Confirm with the hardware team
which microcontroller, sensors, serial speed, BLE UUIDs and frame layout they use.
The two adapters below are optional; they require a first-time pip installation.

```bat
py -3 -m pip install -r bridge\requirements-hardware.txt
```

### USB serial — easiest bench demonstration

Connect the controller to the laptop using a data USB cable. Install the board's
driver if necessary. Check Device Manager → Ports (COM & LPT) for its COM port.
Close Arduino Serial Monitor or any other application using that port. Firmware
must emit one supported newline-terminated record at a time. Example command:

```bat
py -3 bridge\gateway.py --mode serial --serial-port COM3 --baud 115200 --device-id FEMCARE-BAND-01
```

Replace COM3 with your actual port. The 115200 baud is a proposed default;
match the firmware. For phone Wi-Fi add `--host 0.0.0.0`; for USB reverse use
loopback as above. Do not run the simulator simultaneously. The app automatically
reads the active source from the gateway, but you must enter the token again if
it has been disconnected. Actual values are marked **UNVALIDATED INPUT** and
are withheld if contact or signal quality is unknown/poor. Send these fields
from firmware (only mark them good if the actual signal warrants it).

### BLE — wearable demonstration

Turn on the laptop's Bluetooth, advertise the hardware device, then run:

```bat
py -3 bridge\scan_ble.py
py -3 bridge\gateway.py --mode ble --ble-address "YOUR_DEVICE_ADDRESS" --device-id FEMCARE-BAND-01
```

Replace the quoted address with exactly what the scanner printed. The firmware
must expose the FemCare FC00 service and FC02 notifying characteristic carrying
20-byte V2 live frames. BLE transport retries after disconnect; hardware-specific
pairing, driver compatibility, security and notifications must be tested locally.
If the band uses a different GATT service or data format, adapt the receiver
and parser with your hardware team. This source does not include real sensor
firmware because the actual board and calibration are not known.

## 6. Data and endpoint reference

- `GET /api/v1/status`: source, connection state, latest reading, freshness,
  accepted/rejected/missing counters, error details.
- `GET /api/v1/latest`: latest reading in the current bridge session or null.
- `GET /api/v1/history?limit=60`: oldest-to-newest within the current source and
  device, max 300; includes previous sessions. History is explicitly historical.
- All three require `Authorization: Bearer <token>`. No HTTP write endpoints.
  Ingestion occurs only through the running simulator, serial or BLE adapter.
- SQLite schema is auto-created; source, device, session and received time are
  stored separately from structured JSON. Database uses WAL journaling.
- Live display is suppressed when source disconnected, reading older than eight
  seconds, contact/quality insufficient, or API fails. Battery is separate.
- The app keeps demo/manual wellness information separate from hardware data.
  Sensor input does not feed FemiAI, diagnosis, cycle predictions or sample reports.
- Stop the gateway before backing up `runtime` or deleting it. Back up all files
  together if present. To reset all stored gateway data, stop it and delete
  `runtime/readings.sqlite3` plus its `-wal` and `-shm` files if present. To rotate
  the read token, stop the gateway and delete `runtime/token.txt`, then restart.
  In-app reset only resets the fictional journal and disconnects the bridge.

## 7. Troubleshooting

| Symptom | First check |
|---|---|
| No bridge starts | Python installed? Port already occupied? |
| HTTP 401 | Copy the read token exactly from the active gateway terminal. |
| Android unavailable | Use debug APK; check `adb reverse`, IPv4 and port, firewall. |
| No COM port | USB data cable, board driver, Device Manager, correct board. |
| Serial port busy | Close Serial Monitor and any other serial application. |
| BLE no device | Hardware advertising, laptop Bluetooth, correct exact address. |
| BLE missing FC02 | Match the documented firmware characteristic. |
| CRC error | Verify packet length, byte order, CRC and V2 live frame type. |
| Values shown as dashes | Missing data, stale packet, or poor/unknown contact/quality. |
| Simulator visible after switching | Stop previous process; verify terminal mode and source label. |
| Gradle Sync failure | Internet, Java 17, SDK 35 and SDK path; read actual build error. |

## 8. Project directories

- `bridge/`: Python server, simulator, packet parser, USB/BLE adapters, operator UI.
- `app/`: original hybrid Android project with new API proxy and bridge UI.
- `app/src/main/assets/web/premium/`: redesigned frontend, local demo data.
- `app/src/main/assets/web/js/`: preserved original website source for reference.
- `tests/`: repeatable gateway and isolated browser checks.
- `runtime/`: generated automatically; database and token are not shipped.
- `build-support/`: original build helper and archived previous UI tests.

## 9. Tests

Run `RUN_TESTS.bat` or `py -3 -m unittest discover -s tests -v`.
The browser harness is optional and requires Python Playwright + Chromium;
see `QA_REPORT_XYZ.md`. See exact test limitations before presenting.
