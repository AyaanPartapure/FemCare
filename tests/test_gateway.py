import json, os, sys, tempfile, threading, time, unittest, urllib.request, urllib.error, struct
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'bridge'))
from gateway import Gateway, handler, ThreadingHTTPServer, get_token
from protocol import parse_frame, simulator_frame, parse_serial, crc8
TOKEN='test_token_abcdefghijklmnopqrstuvwxyz'
class TestGateway(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory(); self.db=Path(self.temp.name)/'test.sqlite3'; self.g=Gateway(self.db,'simulator','SIM');self.g.state(True,'test');self.server=ThreadingHTTPServer(('127.0.0.1',0),handler(self.g,TOKEN));self.thread=threading.Thread(target=self.server.serve_forever,daemon=True);self.thread.start();self.url='http://127.0.0.1:'+str(self.server.server_port)
    def tearDown(self): self.server.shutdown();self.server.server_close();self.thread.join();self.temp.cleanup()
    def get(self,path,token=TOKEN):
        try:
            with urllib.request.urlopen(urllib.request.Request(self.url+path,headers={'Authorization':'Bearer '+token}),timeout=5) as r: return r.status,json.load(r)
        except urllib.error.HTTPError as e: return e.code,json.load(e)
    def test_end_to_end(self):
        self.assertEqual(self.get('/api/v1/latest')[1]['reading'],None)
        self.assertTrue(self.g.ingest(parse_frame(simulator_frame(0))))
        self.assertTrue(self.g.ingest(parse_frame(simulator_frame(2))))
        code,status=self.get('/api/v1/status'); self.assertEqual(code,200);self.assertTrue(status['fresh']);self.assertEqual(status['source'],'simulator');self.assertEqual(status['missing'],1);self.assertEqual(status['latest']['metrics']['heart_rate'],76)
        self.assertEqual(len(self.get('/api/v1/history?limit=60')[1]['readings']),2)
        self.assertFalse(self.g.ingest(parse_frame(simulator_frame(2))));self.assertFalse(self.g.ingest(parse_frame(simulator_frame(1))))
        self.assertEqual(self.get('/api/v1/status')[1]['rejected'],2)
    def test_auth_and_read_only(self):
        self.assertEqual(self.get('/api/v1/status','wrong')[0],401);self.assertEqual(self.get('/api/v1/history?limit=301')[0],400);self.assertEqual(self.get('/api/v1/invalid')[0],404)
        with self.assertRaises(urllib.error.HTTPError) as ctx: urllib.request.urlopen(urllib.request.Request(self.url+'/api/v1/readings',data=b'{}',method='POST'))
        self.assertEqual(ctx.exception.code,405)
    def test_persistence_and_source_isolation(self):
        self.g.ingest(parse_frame(simulator_frame(3)));reopened=Gateway(self.db,'simulator','SIM');self.assertIsNone(reopened.latest());self.assertEqual(len(reopened.history()),1)
        hardware=Gateway(self.db,'serial','SIM');self.assertEqual(hardware.history(),[]);hardware.ingest(parse_serial(b'{"heart_rate":80,"contact":true,"quality":"good"}\n'));self.assertEqual(len(hardware.history()),1);self.assertEqual(len(reopened.history()),1)
    def test_stale_and_disconnected(self):
        self.g.ingest(parse_frame(simulator_frame(1)));self.assertTrue(self.g.status()['fresh']);self.g.state(False,'disconnected');self.assertFalse(self.g.status()['fresh']);self.g.state(True,'waiting')
        with self.g.connect() as c:c.execute('UPDATE readings SET received=?',(time.time()-10,))
        self.assertFalse(self.g.status()['fresh']);self.assertGreater(self.g.latest()['age_seconds'],8)
    def test_rollover(self):
        self.assertTrue(self.g.ingest(parse_frame(simulator_frame(65535))));self.assertTrue(self.g.ingest(parse_frame(simulator_frame(0))));self.assertEqual(self.g.missing,0)
    def test_static(self):
        with urllib.request.urlopen(self.url+'/web/index.html') as r:self.assertIn(b'premium/bridge.js',r.read())
        with urllib.request.urlopen(self.url+'/') as r:self.assertIn(b'Hardware bridge',r.read())
        self.assertEqual(self.get('/web/premium/../../../../../../../../etc/passwd')[0],404)
class TestProtocol(unittest.TestCase):
    def test_known_packet(self):
        f=bytes.fromhex('02010100c9e51a6b4b620902dd00e90d10550159');r=parse_frame(f);self.assertEqual(r['sequence'],1);self.assertEqual(r['metrics'],{'heart_rate':75,'spo2':98,'hrv':52.1,'eda':2.21,'skin_temperature':35.61,'battery':85});self.assertTrue(r['contact'])
    def test_invalid(self):
        f=bytearray(simulator_frame(1));f[8]^=1
        with self.assertRaisesRegex(ValueError,'CRC'):parse_frame(f)
        with self.assertRaises(ValueError):parse_frame(f[:19])
        f[0]=3;f[19]=crc8(f[:19]);
        with self.assertRaisesRegex(ValueError,'V2'):parse_frame(f)
    def test_serial(self):
        self.assertEqual(parse_serial(simulator_frame(7).hex().encode())['sequence'],7)
        r=parse_serial(b'{"heart_rate":999,"spo2":98,"skin_temperature":35.1,"quality":"poor","contact":false}');self.assertIsNone(r['metrics']['heart_rate']);self.assertEqual(r['metrics']['spo2'],98);self.assertFalse(r['contact'])
        for bad in [b'junk',b'[]',b'{"sequence":1}',b'{"sequence":-1,"heart_rate":76}']:
            with self.assertRaises(ValueError):parse_serial(bad)
    def test_token(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'token';t=get_token(p);self.assertEqual(t,get_token(p));self.assertGreaterEqual(len(t),24)
if __name__=='__main__':unittest.main(verbosity=2)
