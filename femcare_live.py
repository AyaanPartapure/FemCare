"""Run from FemCare_XYZ with python femcare_live.py COM7. No source files changed."""
from pathlib import Path
import sys, time, json, re
sys.path.insert(0,str(Path(__file__).resolve().parent/'bridge'))
import gateway
from protocol import normalize

def decode(line):
    o=json.loads(line)
    ir,bpm=o['ir'],o['bpm']
    if type(ir)!=int or ir<0 or type(bpm)!=int or not 0<=bpm<=255:
        raise ValueError("Invalid sensor record")
    r=normalize(dict(contact=ir>=50000,heart_rate=bpm if ir>=50000 else None,
                     skin_temperature=o.get('temp_c')))
    r.update(raw_ir=ir,raw_bpm=bpm)
    return r

def stream(self,port,baud):
    import serial
    while not self.stop.is_set():
        try:
            with serial.Serial(port,baud,timeout=1) as link:
                self.state(True,'Bluetooth open, waiting for ESP32')
                last=time.monotonic()
                buf=bytearray()
                while not self.stop.is_set():
                    if time.monotonic()-last>12:
                        raise TimeoutError('No valid packet for 12 seconds')
                    buf.extend(link.read_until(b'\n',512))
                    if len(buf)>1024: raise ValueError('Oversized record')
                    if not buf.endswith(b'\n'): continue
                    line=bytes(buf)
                    buf.clear()
                    try: r=decode(line)
                    except (ValueError,KeyError,TypeError) as exc:
                        self.reject(exc)
                        continue
                    self.ingest(r)
                    last=time.monotonic()
                    self.state(True,'Bluetooth Classic on '+port)
                    print('IR',r['raw_ir'],'Raw BPM',r['raw_bpm'],flush=True)
        except Exception as exc:
            self.state(False,'Bluetooth interrupted, retrying '+port)
            print(exc,'Retrying',port,flush=True)
            self.stop.wait(3)

base=gateway.handler
def handler(device,token):
    class Live(base(device,token)):
        def do_GET(self):
            if self.path.split('?')[0]=='/web/premium/bridge.js':
                return self.respond(200,script,'application/javascript; charset=utf-8')
            return super().do_GET()
    return Live

def build():
    js=(gateway.WEB/'premium/bridge.js').read_text(encoding='utf8')
    anchor='    if(status)content+='
    if anchor not in js: raise SystemExit('Different FemCare web version. No files changed.')
    extra="""
    if(source==='serial' && status.device_id==='ESP32_Vitals'){
      const live=isFresh&&!error&&active;
      const pulse=live&&r?.contact===true&&Number.isInteger(r.raw_bpm)&&r.raw_bpm>0;
      const value=!live?'Waiting for fresh data':!r.contact?'No finger detected':pulse?r.raw_bpm+' bpm':'Waiting for pulse';
      content+='<section class="bridge-metric"><small>ESP32 · Raw sensor output</small><strong>'+esc(value)+'</strong><p class="small">IR '+esc(live?r.raw_ir??'—':'—')+' · Signal quality unverified. For hardware testing only.</p></section>';
    }
"""
    return js.replace(anchor,extra+anchor,1).replace('USB serial — unvalidated input','Bluetooth Classic — unvalidated input').encode()

if __name__=='__main__':
    port=sys.argv[1].upper() if len(sys.argv)==2 else ''
    if not re.fullmatch('COM[1-9][0-9]*',port): sys.exit('Example: python femcare_live.py COM7')
    script=build()
    gateway.handler=handler
    gateway.Gateway.serial=stream
    sys.argv[1:]=['--mode','serial','--serial-port',port,'--device-id','ESP32_Vitals']
    gateway.main()
