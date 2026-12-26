"""Local, single-device prototype gateway; no external dependencies in simulator mode."""
import argparse, asyncio, hmac, json, os, secrets, sqlite3, threading, time, uuid, mimetypes
from contextlib import contextmanager
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, parse_qs, unquote
from protocol import parse_frame, parse_serial, simulator_frame, CHARACTERISTIC, SERVICE, utc
ROOT=Path(__file__).resolve().parent.parent
WEB=ROOT/'app/src/main/assets/web'

class Gateway:
    def __init__(self, db, mode, device):
        self.db=Path(db); self.db.parent.mkdir(parents=True,exist_ok=True)
        self.mode=mode; self.device=device; self.session=uuid.uuid4().hex; self.lock=threading.RLock(); self.stop=threading.Event()
        self.connected=False; self.connected_since=0; self.message='Waiting for source'; self.last_seq=None; self.accepted=0; self.rejected=0; self.missing=0; self.last_error=None
        with self.connect() as c:
            c.execute('PRAGMA journal_mode=WAL')
            c.execute('CREATE TABLE IF NOT EXISTS readings (id INTEGER PRIMARY KEY, source TEXT NOT NULL, device TEXT NOT NULL, session TEXT NOT NULL, received REAL NOT NULL, data TEXT NOT NULL)')
            c.execute('CREATE INDEX IF NOT EXISTS readings_lookup ON readings(source,device,id DESC)')
    @contextmanager
    def connect(self):
        c=sqlite3.connect(self.db,timeout=5)
        try:
            with c: yield c
        finally: c.close()
    def state(self, connected, message):
        with self.lock:
            if connected and not self.connected: self.connected_since=time.time(); self.accepted_at_connect=self.accepted
            self.connected=connected; self.message=message
            if not connected: self.last_seq=None
    def reject(self, why):
        with self.lock: self.rejected+=1; self.last_error=str(why)[:180]
    def ingest(self, reading):
        with self.lock:
            seq=reading['sequence']; gap=0
            if seq is not None and self.last_seq is not None:
                delta=(seq-self.last_seq)&65535
                if delta==0 or delta>32768: self.reject('Duplicate or out-of-order sequence'); return False
                gap=delta-1
            now=time.time(); data={**reading,'source':self.mode,'device_id':self.device,'received_at':utc(now),'session':self.session}
            with self.connect() as c:
                c.execute('INSERT INTO readings(source,device,session,received,data) VALUES(?,?,?,?,?)',(self.mode,self.device,self.session,now,json.dumps(data,allow_nan=False)))
            self.last_seq=seq; self.missing+=gap; self.accepted+=1; return True
    def latest(self):
        with self.connect() as c: row=c.execute('SELECT id,received,data FROM readings WHERE session=? ORDER BY id DESC LIMIT 1',(self.session,)).fetchone()
        if not row: return None
        return {**json.loads(row[2]),'id':row[0],'age_seconds':round(max(0,time.time()-row[1]),1)}
    def history(self,limit=60):
        with self.connect() as c: rows=c.execute('SELECT id,data FROM readings WHERE source=? AND device=? ORDER BY id DESC LIMIT ?',(self.mode,self.device,limit)).fetchall()
        return [{**json.loads(r[1]),'id':r[0]} for r in reversed(rows)]
    def status(self):
        with self.lock:
            latest=self.latest(); fresh=bool(self.connected and latest and latest['age_seconds']<=8 and self.accepted>getattr(self,'accepted_at_connect',0))
            return {'api_version':1,'source':self.mode,'device_id':self.device,'session':self.session,'transport_connected':self.connected,'fresh':fresh,'message':self.message,'accepted':self.accepted,'rejected':self.rejected,'missing':self.missing,'last_error':self.last_error,'latest':latest}
    def simulate(self):
        self.state(True,'Simulator running — not hardware'); seq=0
        while not self.stop.is_set():
            try: self.ingest(parse_frame(simulator_frame(seq))); seq+=1
            except Exception as e: self.reject(e)
            self.stop.wait(2)
    def serial(self,port,baud):
        import serial
        while not self.stop.is_set():
            try:
                with serial.Serial(port,baud,timeout=1) as conn:
                    self.state(True,'USB serial open; waiting for valid frames')
                    buf=bytearray(); discard=False
                    while not self.stop.is_set():
                        chunk=conn.read(max(1,min(4096,conn.in_waiting)))
                        for byte in chunk:
                            if byte==10:
                                if discard: self.reject('Oversized serial record')
                                elif buf:
                                    try: self.ingest(parse_serial(bytes(buf)))
                                    except Exception as e: self.reject(e)
                                buf.clear(); discard=False
                            elif not discard:
                                if len(buf)>=4096: buf.clear(); discard=True
                                else: buf.append(byte)
            except Exception as e:
                self.state(False,'USB serial unavailable'); self.reject(e); self.stop.wait(3)
        self.state(False,'Stopped')
    async def ble(self,address):
        from bleak import BleakClient
        while not self.stop.is_set():
            try:
                async with BleakClient(address,timeout=15) as client:
                    service=client.services.get_service(SERVICE)
                    characteristic=service.get_characteristic(CHARACTERISTIC) if service else None
                    if characteristic is None: raise ValueError('FemCare FC00/FC02 service or characteristic not found')
                    def callback(_,raw):
                        try: self.ingest(parse_frame(bytes(raw)))
                        except Exception as e: self.reject(e)
                    self.state(True,'BLE connected; subscribing to FC02')
                    await client.start_notify(characteristic,callback)
                    while client.is_connected and not self.stop.is_set(): await asyncio.sleep(.5)
                    if client.is_connected: await client.stop_notify(characteristic)
            except Exception as e: self.reject(e)
            self.state(False,'BLE disconnected; retrying')
            for _ in range(6):
                if self.stop.is_set(): break
                await asyncio.sleep(.5)

def get_token(path):
    path=Path(path); path.parent.mkdir(parents=True,exist_ok=True)
    if not path.exists():
        try:
            fd=os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
            with os.fdopen(fd,'w') as f: f.write(secrets.token_urlsafe(24)+'\n')
        except FileExistsError: pass
    token=path.read_text().strip()
    if len(token)<24 or not token.isascii() or not all(c.isalnum() or c in '-_' for c in token): raise ValueError('Invalid token file; delete it to regenerate')
    return token

def handler(gateway,token):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,fmt,*args): pass
        def respond(self,code,body,kind):
            self.send_response(code); self.send_header('Content-Type',kind); self.send_header('Content-Length',str(len(body))); self.send_header('Cache-Control','no-store'); self.send_header('X-Content-Type-Options','nosniff'); self.send_header('Referrer-Policy','no-referrer'); self.send_header('X-Frame-Options','DENY'); self.end_headers(); self.wfile.write(body)
        def json(self,code,obj): self.respond(code,json.dumps(obj,allow_nan=False).encode(),'application/json; charset=utf-8')
        def do_GET(self):
            parsed=urlsplit(self.path); path=unquote(parsed.path)
            if path.startswith('/api/v1/'):
                if not hmac.compare_digest(self.headers.get('Authorization','').encode(),('Bearer '+token).encode()): return self.json(401,{'error':'Invalid bridge token'})
                if path=='/api/v1/status': return self.json(200,gateway.status())
                if path=='/api/v1/latest': return self.json(200,{'reading':gateway.latest()})
                if path=='/api/v1/history':
                    try:
                        limit=int(parse_qs(parsed.query).get('limit',['60'])[0])
                        if not 1<=limit<=300: raise ValueError('invalid limit')
                    except (ValueError,AssertionError): return self.json(400,{'error':'limit must be 1–300'})
                    return self.json(200,{'readings':gateway.history(limit)})
                return self.json(404,{'error':'Unknown endpoint'})
            if path=='/': path='/gateway.html'
            if path in ('/gateway.html','/gateway.js','/gateway.css'):
                file=ROOT/'bridge'/path[1:]
            elif path=='/web/index.html' or path.startswith('/web/premium/'):
                file=(WEB/path[5:]).resolve()
                if not file.is_relative_to(WEB.resolve()): return self.json(404,{'error':'Not found'})
            else: return self.json(404,{'error':'Not found'})
            if not file.is_file(): return self.json(404,{'error':'Not found'})
            return self.respond(200,file.read_bytes(),mimetypes.guess_type(str(file))[0] or 'application/octet-stream')
        def do_POST(self): return self.json(405,{'error':'Read-only API; data is ingested by source adapter'})
    return Handler

def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('--mode',choices=['simulator','serial','ble'],default='simulator'); p.add_argument('--host',choices=['127.0.0.1','0.0.0.0'],default='127.0.0.1'); p.add_argument('--port',type=int,default=8765); p.add_argument('--serial-port'); p.add_argument('--baud',type=int,default=115200); p.add_argument('--ble-address'); p.add_argument('--device-id'); p.add_argument('--db',type=Path,default=ROOT/'runtime/readings.sqlite3'); p.add_argument('--token-file',type=Path,default=ROOT/'runtime/token.txt'); a=p.parse_args()
    if a.mode=='serial':
        if not a.serial_port: p.error('--serial-port required')
        try: import serial
        except ImportError: p.error('Install pyserial from requirements-hardware.txt')
    if a.mode=='ble':
        if not a.ble_address: p.error('--ble-address required')
        try: import bleak
        except ImportError: p.error('Install bleak from requirements-hardware.txt')
    device=a.device_id or ('SIM-FEMCARE' if a.mode=='simulator' else a.serial_port if a.mode=='serial' else a.ble_address)
    if not device or len(device)>100 or not device.isprintable(): p.error('Invalid device ID')
    gateway=Gateway(a.db,a.mode,device); token=get_token(a.token_file)
    server=ThreadingHTTPServer((a.host,a.port),handler(gateway,token)); server.daemon_threads=True
    worker={'simulator':gateway.simulate,'serial':lambda:gateway.serial(a.serial_port,a.baud),'ble':lambda:asyncio.run(gateway.ble(a.ble_address))}[a.mode]
    thread=threading.Thread(target=worker,daemon=True); thread.start()
    print(f'FemCare Bridge | {a.mode}\nDashboard: http://127.0.0.1:{a.port}/\nApp browser: http://127.0.0.1:{a.port}/web/index.html\nRead token: {token}\nDatabase: {a.db}\nListening: {a.host}:{a.port}\nCtrl+C stops the bridge.',flush=True)
    if a.host=='0.0.0.0': print('WARNING: plain HTTP on trusted private LAN only; use synthetic/non-sensitive readings. Never port-forward.',flush=True)
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: gateway.stop.set(); server.server_close(); thread.join(4)
if __name__=='__main__': main()
