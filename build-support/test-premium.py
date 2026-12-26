from playwright.sync_api import sync_playwright
from pathlib import Path
import threading,http.server,functools,base64,re
root=Path(__file__).resolve().parents[1]/'app/src/main/assets/web'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); errors=[]; bad=[]; external=[]; page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:external.append(r.url) if r.url.startswith('http') else None);html=(root/'index.html').read_text();html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (root/m[1]).read_text()+'</style>',html);html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text()+'</script>',html);assets={f'premium/{f.name}':'data:'+('image/svg+xml' if f.suffix=='.svg' else 'image/jpeg')+';base64,'+base64.b64encode(f.read_bytes()).decode() for f in (root/'premium').glob('*') if f.suffix in ['.jpg','.svg']}; import json; stub='<script>window.testStore={};Object.defineProperty(window,"localStorage",{value:{getItem:k=>testStore[k]||null,setItem:(k,v)=>testStore[k]=v}});const testAssets='+json.dumps(assets)+';const srcObserver=new MutationObserver(()=>document.querySelectorAll("img").forEach(i=>{let v=testAssets[i.getAttribute("src")];if(v)i.src=v}));srcObserver.observe(document.documentElement,{childList:true,subtree:true});</script>';html=html.replace('<script>',stub+'<script>',1);page.set_content(html);page.wait_for_timeout(300)
 print('Home:',page.locator('h1').inner_text()); assert 'Maya' in page.locator('h1').inner_text(); routes=page.evaluate('Object.keys(pages).concat(Object.keys(metricInfo).map(k=>"metric:"+k))'); print('Routes',len(routes));
 for w in [320,360,375,390,412,430,600]:
  page.set_viewport_size({'width':w,'height':844})
  for r in routes:
   page.evaluate('(r)=>{route=r;render()}',r)
   issues=page.evaluate('''() => { const w=document.documentElement.clientWidth;return [...document.querySelectorAll('#screen *,#nav *,#header *')].filter(e=>{let r=e.getBoundingClientRect();return r.width>0&&(r.right>w+2||r.left< -2)}).map(e=>[e.tagName,e.className?.baseVal||e.className,e.textContent.slice(0,30)]).slice(0,6) }''')
   if page.evaluate('document.documentElement.scrollWidth>document.documentElement.clientWidth+1') or issues:bad.append((w,r,issues))
  print('width',w,'checked')
 page.set_viewport_size({'width':390,'height':844});page.evaluate('route="home";render()');page.wait_for_timeout(300);page.screenshot(path=str(Path(__file__).parent/'home.png'),full_page=True)
 for r in ['cycle','health','wellness','ai','profile']:
  page.evaluate('(r)=>{route=r;render()}',r);page.wait_for_timeout(250);page.screenshot(path=str(Path(__file__).parent/f'{r}.png'))
 page.evaluate('route="home";render()');page.locator('[data-act="water:250"]').click();assert page.evaluate('water()')==1850
 page.locator('[data-act="tab:cycle"]').click();page.locator('[data-act="month:1"]').click();page.locator('[data-act="month:-1"]').click();page.locator('[data-act="edit:periods"]').click();page.locator('input[name=date]').fill(page.evaluate('today()'));page.locator('dialog button[type=submit]').click();assert page.evaluate('cycle().day')==1
 page.locator('[data-act="tab:health"]').click();page.locator('[data-act="go:metric:heart"]').click();page.locator('[data-act="edit:metric-heart"]').click();page.locator('input[name=value]').fill('82');page.locator('dialog button[type=submit]').click();assert page.evaluate('latestMetric("heart")')==82
 assert page.evaluate('window.FemCareMobile.back()');assert page.evaluate('route')=='health'
 # Each form with sample data, create/edit/delete through real controls.
 for k in page.evaluate('Object.keys(configs)'):
  page.evaluate('(k)=>edit(k)',k);f=page.locator('dialog form');
  for x in f.locator('input[type=text],textarea').all():
   if x.get_attribute('required') is not None and not x.input_value():x.fill('Sample entry')
  if k=='periods':f.locator('input[name=date]').fill(page.evaluate('ago(1)'))
  f.locator('button[type=submit]').click();assert not page.locator('dialog').is_visible(),k+': '+page.locator('#form-error').inner_text() if page.locator('#form-error').count() else k
  # edits and deletion via dialog action
  rec=page.evaluate('(k)=>arr(k).at(-1).id',k);page.evaluate('([k,id])=>edit(k,id)',[k,rec]);page.locator('dialog button[type=submit]').click();assert not page.locator('dialog').is_visible(),k
  page.evaluate('([k,id])=>action("delete:"+k+":"+id)',[k,rec]);page.locator('#confirm').click();assert page.evaluate('([k,id])=>!arr(k).some(r=>r.id===id)',[k,rec]),k
 print('forms create/edit/delete checked')
 page.locator('[data-act="tab:ai"]').click();page.locator('[data-act="prompt:0"]').click();page.wait_for_timeout(700);assert page.evaluate('db.chat.length')==2;page.locator('[aria-label="Helpful response"]').click();assert page.evaluate('db.chat[1].feedback')=='helpful'
 page.evaluate('go("profile")');page.locator('[data-act="profileedit"]').first.click();page.locator('input[name=name]').fill('Maya Test');page.locator('dialog button[type=submit]').click();assert page.evaluate('db.profile.name')=='Maya Test';page.locator('[data-act="go:settings"]').click();page.locator('[data-pref="large"]').check();page.locator('[data-pref="dark"]').check();assert page.evaluate('document.documentElement.classList.contains("dark")');page.evaluate('db=load();route="home";render()');print("reloaded",page.evaluate("[db.profile.name,db.chat.length,water(),storageOK]"));assert page.evaluate('db.profile.name')=='Maya Test';assert page.evaluate('db.chat.length')==2;assert page.evaluate('water()')>=1600
 page.context.set_offline(True);page.locator('[data-act="tab:wellness"]').click();page.locator('[data-act="water:250"]').click();assert page.evaluate('water()')>=1850;page.locator('[data-act="tab:ai"]').click();page.locator('textarea[name=message]').fill('hydration');page.locator('[aria-label="Send message"]').click();page.wait_for_timeout(600);assert page.evaluate('db.chat.length')==4
 page.evaluate('go("settings")');page.locator('[data-act="reset"]').click();page.locator('#confirm').click();assert page.evaluate('db.profile.name')=='Maya' and page.evaluate('water()')==1600
 print('interaction tests passed; browser errors:',errors,'overflow:',bad,'external:',external);assert not errors;assert not bad;assert not [x for x in external if x.startswith('http')]
 b.close()
