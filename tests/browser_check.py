"""Isolated browser UI integration, with Python HTTP binding to the real gateway."""
import sys,tempfile,threading,urllib.request,urllib.error,os,time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'bridge'))
from gateway import Gateway,handler,ThreadingHTTPServer
from protocol import parse_frame,simulator_frame
from playwright.sync_api import sync_playwright
TOKEN='test_token_abcdefghijklmnopqrstuvwxyz'
with tempfile.TemporaryDirectory() as tmp:
 g=Gateway(Path(tmp)/'test.sqlite3','simulator','SIM-TEST');g.state(True,'Test simulator');g.ingest(parse_frame(simulator_frame(0)))
 server=ThreadingHTTPServer(('127.0.0.1',0),handler(g,TOKEN));thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start();base='http://127.0.0.1:'+str(server.server_port)
 with sync_playwright() as p:
  exe=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium');b=p.chromium.launch(executable_path=exe if Path(exe).exists() else None,args=['--no-sandbox']);ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_default_timeout(7000)
  import re,base64,json
  root=Path(__file__).resolve().parents[1]/'app/src/main/assets/web'
  def actual_http(path,headers):
   try:
    with urllib.request.urlopen(urllib.request.Request(base+path,headers=headers),timeout=5) as r:return {'status':r.status,'body':r.read().decode()}
   except urllib.error.HTTPError as e:return {'status':e.code,'body':e.read().decode()}
  page.expose_function('actualHttp',actual_http)
  assets={f'premium/{f.name}':'data:'+('image/svg+xml' if f.suffix=='.svg' else 'image/jpeg')+';base64,'+base64.b64encode(f.read_bytes()).decode() for f in (root/'premium').glob('*') if f.suffix in ['.jpg','.svg']}
  stub='<script>window.testStore={};Object.defineProperty(window,"localStorage",{value:{getItem:k=>testStore[k]||null,setItem:(k,v)=>testStore[k]=v}});window.fetch=async (path,opts={})=>{const r=await actualHttp(path,opts.headers||{});return new Response(r.body,{status:r.status,headers:{"Content-Type":"application/json"}})};const testAssets='+json.dumps(assets)+';new MutationObserver(()=>document.querySelectorAll("img").forEach(i=>{let v=testAssets[i.getAttribute("src")];if(v)i.src=v})).observe(document.documentElement,{childList:true,subtree:true});</script>'
  html=(root/'index.html').read_text();html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+(root/m[1]).read_text()+'</style>',html);html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+(root/m[1]).read_text()+'</script>',html);html=html.replace('<script>',stub+'<script>',1);page.set_content(html);assert 'Maya' in page.locator('h1').inner_text()
  page.locator('[data-act="go:device"]').first.click();page.locator('input[name=token]').fill('wrong_token_abcdefghijklmnopqrstuv');page.locator('#bridge-connect button').click();page.locator('.bridge-error').wait_for();assert 'token' in page.locator('.bridge-error').inner_text().lower()
  g.ingest(parse_frame(simulator_frame(1)));page.locator('input[name=token]').fill(TOKEN);page.locator('#bridge-connect button').click();page.get_by_text('Receiving updates',exact=True).wait_for();assert '75 bpm' in page.locator('.bridge-metrics').inner_text();assert 'SIMULATED' in page.locator('[data-bridge-live]').inner_text();print('Simulator → actual SQLite → actual HTTP API → frontend passed',flush=True)
  g.ingest(parse_frame(simulator_frame(2)));page.wait_for_function('document.querySelector(".bridge-metrics").innerText.includes("76 bpm")');print('Live updates passed',flush=True)
  if os.environ.get('FEMCARE_PREVIEW'):page.screenshot(path=os.environ['FEMCARE_PREVIEW'],full_page=True)
  page.locator('[data-act="tab:health"]').click();assert '76 bpm' in page.locator('[data-bridge-live]').inner_text();assert 'Fictional health journal' in page.locator('#screen').inner_text();page.locator('[data-act="go:device"]').first.click();g.state(False,'Disconnected');page.get_by_text('Waiting / stale readings',exact=True).wait_for();assert '76 bpm' not in page.locator('.bridge-metrics').inner_text();print('Stale handling passed',flush=True)
  g.state(True,'Reconnected');g.ingest(parse_frame(simulator_frame(3)));page.get_by_text('Receiving updates',exact=True).wait_for();page.locator('#bridge-disconnect').click();assert 'Bridge disconnected' in page.locator('[data-bridge-live]').inner_text();assert '77 bpm' not in page.locator('.bridge-metrics').inner_text()
  routes=page.evaluate('Object.keys(pages).concat(Object.keys(metricInfo).map(k=>"metric:"+k))');bad=[]
  for w in [320,360,375,390,412,430,600]:
   page.set_viewport_size({'width':w,'height':844})
   for name in routes:
    page.evaluate('(name)=>{route=name;render()}',name)
    if page.evaluate('document.documentElement.scrollWidth>document.documentElement.clientWidth+1'):bad.append((w,name))
  assert not bad,bad;print(f'{len(routes)*7} route-width checks passed',flush=True)
  page.evaluate('route="home";render()');page.locator('[data-act="water:250"]').click();assert page.evaluate('water()')==1850;page.locator('[data-act="tab:ai"]').click();page.locator('[data-act="prompt:0"]').click();page.wait_for_timeout(850);assert page.evaluate('db.chat.length')==2;print('Existing hydration and chat regression passed',flush=True)
  page.evaluate('db=load();route="home";render()');assert page.evaluate('water()')==1850;print('Mock localStorage serialization passed',flush=True)
  g.ingest(parse_frame(simulator_frame(4)));console=ctx.new_page();console.set_default_timeout(7000);console.on('pageerror',lambda e:errors.append(str(e)));console.expose_function('actualHttp',actual_http);gw=Path(__file__).resolve().parents[1]/'bridge';console_html=(gw/'gateway.html').read_text().replace('<link rel="stylesheet" href="/gateway.css">','<style>'+(gw/'gateway.css').read_text()+'</style>').replace('<script src="/gateway.js"></script>',stub+'<script>'+(gw/'gateway.js').read_text()+'</script>');console.set_content(console_html);console.locator('#token').fill(TOKEN);console.locator('#connect button').first.click();console.wait_for_function('document.getElementById("status").textContent.includes("SIMULATED")');assert '78 bpm' in console.locator('#metrics').inner_text()
  if os.environ.get('FEMCARE_BRIDGE_PREVIEW'):console.screenshot(path=os.environ['FEMCARE_BRIDGE_PREVIEW'],full_page=True)
  console.locator('#disconnect').click();assert console.locator('#status').inner_text()=='Disconnected';print('Bridge console passed',flush=True)
  assert not errors,errors;print('No uncaught browser JavaScript errors',flush=True);b.close()
 server.shutdown();server.server_close();thread.join()
