"""FemCare V2 live frames, matching the preserved JavaScript wire format."""
import struct, time, math, re
from datetime import datetime, timezone
SERVICE = '0000fc00-0000-1000-8000-00805f9b34fb'
CHARACTERISTIC = '0000fc02-0000-1000-8000-00805f9b34fb'
FIELDS = {'heart_rate': (40,220), 'spo2': (80,100), 'hrv': (0.1,6553.5), 'eda': (.01,655.35), 'skin_temperature': (30,45), 'battery': (0,100)}
def utc(epoch=None):
    return datetime.fromtimestamp(time.time() if epoch is None else epoch, timezone.utc).isoformat(timespec='milliseconds')
def crc8(data):
    crc=0
    for byte in data:
        crc ^= byte
        for _ in range(8): crc = ((crc<<1)^0x31 if crc&0x80 else crc<<1)&255
    return crc

def metric(value, bounds):
    if isinstance(value,bool) or not isinstance(value,(int,float)) or not math.isfinite(value): return None
    return value if bounds[0]<=value<=bounds[1] else None

def parse_frame(raw):
    if len(raw)!=20: raise ValueError('Expected exactly 20 bytes')
    if crc8(raw[:19])!=raw[19]: raise ValueError('CRC mismatch')
    version,kind,seq,epoch,hr,spo2,hrv,eda,temp,mq,battery,flags=struct.unpack('<BBHIBBHHHBBB',raw[:19])
    if version!=2 or kind!=1: raise ValueError('Only V2 live frames (type 1) supported; no backfill')
    return normalize({'sequence':seq,'epoch':epoch,'heart_rate':hr,'spo2':spo2,'hrv':round(hrv*.1,1),'eda':round(eda*.01,2),'skin_temperature':round(temp*.01,2),'battery':battery,'contact':bool(mq&16),'motion_artifact':bool(mq&32),'quality':['good','fair','poor','unavailable'][(mq>>2)&3],'motion':['Resting','Light Movement','Moderate Activity','High Activity'][mq&3],'time_synced':bool(flags&1),'charging':bool(flags&2)})

def normalize(obj):
    if not isinstance(obj,dict): raise ValueError('Expected JSON object')
    seq=obj.get('sequence')
    if seq is not None and (type(seq)!=int or not 0<=seq<=65535): raise ValueError('Invalid sequence')
    if not any(k in obj for k in FIELDS): raise ValueError('No supported metric fields')
    epoch=obj.get('epoch'); now=time.time()
    synced=obj.get('time_synced') is True and type(epoch) in (int,float) and math.isfinite(epoch) and 1600000000<=epoch<=now+60
    quality=obj.get('quality','unavailable')
    return {'sequence':seq,'captured_at':utc(epoch if synced else now),'timestamp_source':'device' if synced else 'gateway','metrics':{k:metric(obj.get(k),v) for k,v in FIELDS.items()},'contact':obj.get('contact') if type(obj.get('contact')) is bool else None,'motion_artifact':obj.get('motion_artifact') if type(obj.get('motion_artifact')) is bool else None,'quality':quality if quality in ('good','fair','poor','unavailable') else 'unavailable','motion':obj.get('motion') if obj.get('motion') in ('Resting','Light Movement','Moderate Activity','High Activity') else None,'charging':obj.get('charging') is True}

def simulator_frame(seq):
    body=struct.pack('<BBHIBBHHHBBB',2,1,seq%65536,int(time.time()),74+seq%7,97+seq%3,520+seq%30,220+seq%20,3560+seq%35,16,85,1)
    return body+bytes([crc8(body)])

def parse_serial(line):
    import json
    line=line.decode('utf-8',errors='strict').strip()
    if not line: raise ValueError('Empty serial line')
    if re.fullmatch(r'[0-9a-fA-F]{40}',line): return parse_frame(bytes.fromhex(line))
    return normalize(json.loads(line))
