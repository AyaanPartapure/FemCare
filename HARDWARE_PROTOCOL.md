# Hardware team handoff — FemCare X → Y

The physical device is a separately developed component. Confirm these
assumptions with the hardware team before connecting. The BLE contract below
matches the preserved FemCare V2 JavaScript configuration and parser.

## Option 1: USB serial newline JSON (preferred first prototype)

Set firmware and gateway to the same baud rate (default 115200). UTF-8/ASCII,
one JSON object per line, newline `\n` terminator, maximum 4096 bytes excluding
newline. No header text mixed into the data stream. Missing values should be
`null` or omitted, never invented. This is an illustrative packet, not a real
reading or medical measurement:

```json
{"sequence":42,"heart_rate":76,"spo2":98,"hrv":55.2,"eda":2.31,"skin_temperature":35.8,"battery":85,"contact":true,"quality":"good","motion_artifact":false}
```

Use a wrapping unsigned 16-bit sequence (0–65535) if supported. If device
clock is synchronized, add `"epoch": <Unix UTC seconds>, "time_synced": true`;
otherwise omit them and the bridge uses receipt time. `quality` must be one of
`good`, `fair`, `poor`, `unavailable`. `contact` and `motion_artifact` must be
JSON booleans or omitted. Unknown or poor quality suppresses live biometric
values on the app. `battery` is independent. For tests you may emit explicitly
synthetic serial data, but identify it as synthetic externally; never claim it
came from sensors. Use the built-in simulator for unambiguous fictional mode.

A 40-character hexadecimal string representing one V2 frame followed by `\n`
is also supported over serial. No raw binary serial stream is accepted.

## Option 2: BLE V2 (wearable)

- Service UUID: `0000fc00-0000-1000-8000-00805f9b34fb`
- Notify characteristic: `0000fc02-0000-1000-8000-00805f9b34fb`
- Exactly 20 bytes per notification, little-endian for multibyte fields.
- Type 1 live frames only; historical backfill (type 2), time synchronization
  writes, control commands, OTA and raw PPG waveform are not implemented.

| Offset | Length | Type | Meaning |
|---|---:|---|---|
| 0 | 1 | uint8 | Version = 2 |
| 1 | 1 | uint8 | Frame type = 1 |
| 2 | 2 | uint16 | Sequence, wraps at 65535 |
| 4 | 4 | uint32 | UTC epoch seconds, if clock synchronized |
| 8 | 1 | uint8 | Heart rate bpm |
| 9 | 1 | uint8 | SpO2 percent |
| 10 | 2 | uint16 | HRV RMSSD × 10 |
| 12 | 2 | uint16 | EDA µS × 100 |
| 14 | 2 | uint16 | Skin temperature °C × 100 |
| 16 | 1 | uint8 | Motion bits 0–1, quality bits 2–3, contact bit 4, artifact bit 5 |
| 17 | 1 | uint8 | Battery percent |
| 18 | 1 | uint8 | Bit 0 time synced, bit 1 charging |
| 19 | 1 | uint8 | CRC over bytes 0–18 |

Motion 0 resting, 1 light, 2 moderate, 3 high. Quality 0 good, 1 fair,
2 poor, 3 unavailable. CRC is exactly the existing source implementation:
initial zero, MSB-first, polynomial 0x31, no reflection, no final XOR. Do not
substitute a reflected Dallas/Maxim routine. A known decoder test vector:

`02010100c9e51a6b4b620902dd00e90d10550159`

Sequence 1, 75 bpm, SpO2 98%, HRV 52.1 ms, EDA 2.21 µS, skin temperature
35.61 °C, battery 85%, contact true, good quality. It is synthetic; the timestamp
field may be replaced by receipt time if not valid at test time.

## Validation and testing responsibilities

- Gateway rejects malformed, wrong-length, wrong-version, wrong-type and bad-CRC
  frames. It drops duplicates/out-of-order frames and counts sequence gaps within
  an active connection, including rollover. Reconnect resets sequence tracking.
- Numeric input outside protocol bounds becomes unavailable (`null`), not clamped.
  These bounds mirror the existing protocol, not clinical normal ranges; they
  can discard extreme readings and are not suitable for medical monitoring.
- Prototype sensors need correct drivers, electrical safety, calibration and
  signal-quality validation from the hardware team. This package does not infer
  health conditions or implement emergency alerts. The actual sensors and board
  were not verified; this is not a sensor firmware build.
- Test one actual sensor first (USB serial), then others, then BLE. Inspect
  operator console and mobile telemetry. Stop hardware transmission and verify
  readings become stale. Reconnect and verify updates. Confirm no simulation
  is reported as actual hardware. Test duplicate and corrupted packets.
