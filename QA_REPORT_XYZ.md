# FemCare XYZ 3.0 — Verification report

## Passed in authoring environment

- Python 3.13 syntax compilation for bridge and protocol modules.
- Separate CLI launch smoke test: generated token, live simulator, SQLite and authenticated HTTP status.
- Ten Python unittest cases covering V2 frame decoding, known CRC vector,
  malformed frame rejection, serial JSON/hex validation, token generation,
  authenticated actual HTTP GET requests, read-only API, SQLite persistence,
  simulator/hardware source isolation, sequence gaps and duplicate rejection,
  rollover, disconnect/stale state, static asset serving and traversal rejection.
- Chromium / Playwright: simulator packets processed through the real Python
  decoder and SQLite, real HTTP API called by a Python binding, values rendered
  in the existing app. Wrong token rejected; refreshed values, stale clearing,
  reconnection, explicit disconnect and operator console checked.
- 36 routes × 7 widths (320, 360, 375, 390, 412, 430, 600): no detected document
  horizontal overflow. Existing hydration and FemiAI interactions passed.
  Mock localStorage serialization passed; no uncaught JavaScript errors.
- JavaScript syntax checks for modified app/bridge scripts.

## Important scope of test

The browser navigation policy blocks even a routed test origin. The browser
harness therefore inlines UI assets, substitutes localStorage, and forwards
fetch requests to a real Python HTTP server through a Playwright binding.
It is not a test of Chromium's real network stack, Android WebView interception,
actual persistent browser storage, or native APK deployment. The gateway HTTP
server itself is independently tested using Python HTTP client requests.

## Not verified / pending on your equipment

- Android SDK/Gradle compilation, debug APK install, physical Android WebView
  native proxy behavior, `adb reverse`, Wi-Fi/firewall and process restart.
- Optional Bleak/PySerial hardware adapters on your laptop: dependencies and
  physical board are not available in the authoring environment. Actual firmware,
  sensor calibration, BLE notifications, COM driver, pairing, and hardware safety
  must be tested by your team. The simulator is not a hardware test.
- Full regression of all 36 routes' interactions is not repeated for v3; the
  prior v2 QA report is retained separately, and selected regressions were run.
- No public hosting, HTTPS production deployment, multi-user identity, encrypted
  medical storage, real FemiAI model or clinically validated measurements.
- Android package is source only; no APK has been compiled here.

## Reproduce

`python -m unittest discover -s tests -v`

Optional `python tests/browser_check.py` with `playwright` and Chromium. Set
`CHROMIUM_PATH` if Chromium is not at `/usr/bin/chromium`, or install Playwright's
Chromium (`python -m playwright install chromium`). Environment variables
`FEMCARE_PREVIEW` and `FEMCARE_BRIDGE_PREVIEW` optionally save screenshots.

Before presenting: run simulator on laptop, install debug APK, connect phone,
verify source label and changing values; then replace simulator with physical
source and repeat; stop the source and check values disappear. Record actual
hardware results, not simulated values, as physical measurements.
