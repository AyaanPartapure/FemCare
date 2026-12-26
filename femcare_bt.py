"""Run next to the bridge folder with python femcare_bt.py COM7."""
from pathlib import Path
import json
import re
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent / "bridge"))
import gateway
from protocol import normalize, parse_serial

def vitals(line):
    if line.strip().startswith(b"{"):
        obj = json.loads(line.decode("utf-8"))
        if isinstance(obj, dict) and {"bpm", "ir", "temp_c"} <= obj.keys():
            ir = obj["ir"]
            if type(ir) is not int or ir < 0:
                raise ValueError("Invalid IR reading")
            contact = ir >= 50000
            return normalize(dict(heart_rate=obj["bpm"] if contact else None,
                                  skin_temperature=obj["temp_c"], contact=contact))
    return parse_serial(line)

if __name__ == "__main__":
    port = sys.argv[1].upper() if len(sys.argv) == 2 else ""
    if not re.fullmatch(r"COM[1-9][0-9]*", port):
        sys.exit("Use the outgoing Bluetooth port, e.g. python femcare_bt.py COM7")
    gateway.parse_serial = vitals
    sys.argv[1:] = ["--mode", "serial", "--serial-port", port, "--baud", "115200",
                    "--device-id", "ESP32_Vitals"]
    gateway.main()
