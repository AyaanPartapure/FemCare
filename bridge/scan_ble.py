"""List BLE advertisements; use the exact address with gateway.py."""
import asyncio
from bleak import BleakScanner
async def main():
    for d in await BleakScanner.discover(timeout=8):
        print(d.address, d.name or '(unnamed)')
asyncio.run(main())
