'use strict';
// Bridge data never modifies the fictional local wellness journal or its reports.
const Bridge = (()=>{
  const native=location.hostname==='appassets.androidplatform.net';
  const fields=[['heart_rate','Heart rate','bpm'],['spo2','SpO₂','%'],['skin_temperature','Skin temperature','°C'],['hrv','HRV','ms'],['eda','EDA','µS'],['battery','Battery','%']];
  let host='127.0.0.1:8765', token='', status=null, history=[], error='', generation=0, active=false, pending=false, lastSuccess=0;
  try{host=localStorage.getItem('femcare-bridge-host')||host}catch(_e){}
  function privateAddress(s){let match=/^(\d{1,3}(?:\.\d{1,3}){3}):(\d{1,5})$/.exec(s);if(!match)return false;let ip=match[1].split('.').map(Number),port=Number(match[2]);return ip.every(n=>n>=0&&n<=255)&&port>=1024&&port<=65535&&(match[1]==='127.0.0.1'||ip[0]===10||ip[0]===172&&ip[1]>=16&&ip[1]<=31||ip[0]===192&&ip[1]===168)&&match[1]===ip.join('.')}
  function panel(full=false){
    let r=status?.latest, isFresh=Boolean(status?.fresh&&Date.now()-lastSuccess<=8000&&active), source=status?.source, usable=isFresh&&r?.contact===true&&['good','fair'].includes(r?.quality)&&!r?.motion_artifact;
    let sourceName=source==='simulator'?'Simulator — fictional readings':source==='serial'?'USB serial — unvalidated input':source==='ble'?'Bluetooth BLE — unvalidated input':'No source selected';
    let title=error?'Connection unavailable':!active?'Bridge disconnected':!status?'Connecting…':isFresh?'Receiving updates':'Waiting / stale readings';
    let tag=source==='simulator'?'SIMULATED':source?'PROTOTYPE INPUT':'OFFLINE';
    let content=`<div class="row between"><div class="grow"><h3>${esc(title)}</h3><p class="small">${esc(sourceName)}</p></div>${pill(tag,source==='simulator')}</div>`;
    if(error)content+=`<p class="bridge-error" role="alert">${esc(error)}</p>`;
    if(status)content+=`<p class="small bridge-wrap">Device: ${esc(status.device_id)} · ${esc(status.message)}</p>`;
    if(r&&isFresh&&!usable)content+=note('Contact or signal quality is unknown or poor. Biometric values are withheld; battery may still be shown.');
    content+=`<div class="bridge-metrics">${fields.slice(0,full?6:3).map(([k,l,u])=>{let v=r?.metrics?.[k];return `<div class="bridge-metric"><small>${esc(l)}</small><strong>${(k==='battery'?isFresh:usable)&&typeof v==='number'&&Number.isFinite(v)?esc(v):'—'} <span>${esc(u)}</span></strong></div>`}).join('')}</div>`;
    if(full){
      content+=`<p class="small">Last packet: ${r?esc(new Date(r.received_at).toLocaleString()):'—'} · ${r?esc(r.timestamp_source):'—'} timestamp</p><p class="small">Signal: ${esc(r?.quality??'unknown')} · Contact: ${r?.contact===true?'yes':r?.contact===false?'no':'unknown'}</p><p class="small">Accepted ${esc(status?.accepted??0)} · Rejected ${esc(status?.rejected??0)} · Missing ${esc(status?.missing??0)}</p>`;
      if(status?.last_error)content+=`<p class="small bridge-wrap">Last parser error: ${esc(status.last_error)}</p>`;
      content+=`<h3 class="bridge-history-heading">Recent heart rate · same source</h3>`;
      let good=history.filter(x=>x.contact===true&&['good','fair'].includes(x.quality)&&!x.motion_artifact&&typeof x.metrics?.heart_rate==='number').slice(-20);
      content+=good.length>1?lineChart(good.map(x=>x.metrics.heart_rate),good.map(x=>new Date(x.received_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})),'bpm'):note('No chart yet. Connect a source and wait for valid samples.');
      if(history.length)content+=`<div class="bridge-history">${history.slice(-6).reverse().map(x=>`<div class="record"><div class="grow"><strong>${esc(new Date(x.received_at).toLocaleTimeString())}</strong><small>${esc(x.source==='simulator'?'Simulated':'Unvalidated input')} · ${esc(x.quality)}</small></div><span>${x.contact===true&&['good','fair'].includes(x.quality)&&!x.motion_artifact?esc(x.metrics?.heart_rate??'—'):'—'} bpm</span></div>`).join('')}</div>`;
    }
    return content+note('Prototype only. Not clinically validated; not for diagnosis, treatment or emergencies.');
  }
  function compact(){return card(`<div data-bridge-live="compact">${panel(false)}</div>${btn('Open hardware bridge','go:device','outline','device')}`,'tint-sage')}
  function page(){return heading('FemCare Bridge','X hardware → Y gateway → Z app','Device integration')+card(`<div class="row">${glyph('device',true)}<div class="grow"><h3>Connect to your gateway</h3><p class="small">The Python bridge must be running on your laptop.</p></div></div><form id="bridge-connect" class="bridge-form">${native?`<label class="field">Bridge address (IPv4:port)<input id="bridge-host" name="host" value="${esc(host)}" placeholder="192.168.1.5:8765" inputmode="url" required></label>`:`<p class="small">Browser preview uses the gateway serving this page.</p>`}<label class="field">Read token<input name="token" type="password" minlength="24" maxlength="128" autocomplete="off" placeholder="Paste token from terminal" required></label><button class="btn full" type="submit">Connect to bridge</button></form><button class="btn outline" type="button" id="bridge-disconnect">Disconnect</button>${note('Token stays in memory only. Use USB/ADB or a trusted private network. No real patient data.')}`)+section('Live telemetry')+card(`<div data-bridge-live="full">${panel(true)}</div>`)+section('How it works')+card(`<p class="small">Sensors → BLE or USB → Python bridge → SQLite → REST API → FemCare. The offline journal and FemiAI remain independent. No native Bluetooth pairing is needed in this app.</p>${btn('Back to health journal','go:health','outline','health')}`)}
  function update(){for(let el of document.querySelectorAll('[data-bridge-live]'))el.innerHTML=panel(el.dataset.bridgeLive==='full')}
  async function get(path,t,h){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);try{const headers={Authorization:'Bearer '+t};if(native)headers['X-FemCare-Host']=h;const r=await fetch('/api/v1/'+path,{headers,cache:'no-store',signal:controller.signal});if(!r.ok){let msg='Gateway returned HTTP '+r.status;try{msg=(await r.json()).error||msg}catch(_e){}throw Error(msg)}return await r.json()}finally{clearTimeout(timer)}}
  async function refresh(){if(!active||pending){update();return}pending=true;const g=generation,t=token,h=host;try{let [s,rs]=await Promise.all([get('status',t,h),get('history?limit=60',t,h)]);if(g!==generation)return;if(s.api_version!==1||!['simulator','serial','ble'].includes(s.source)||!Array.isArray(rs.readings))throw Error('Unsupported gateway response');status=s;history=rs.readings.filter(x=>x.source===s.source&&x.device_id===s.device_id);error='';lastSuccess=Date.now()}catch(e){if(g===generation){status=null;history=[];error=e.name==='AbortError'?'Request timed out. Check the gateway and connection.':String(e.message||'Network error')}}finally{pending=false;update();if(g!==generation&&active)refresh()}}
  function connect(h,t){h=h.trim();t=t.trim();if(native&&!privateAddress(h)){error='Enter a private IPv4 address and port, e.g. 127.0.0.1:8765 or 192.168.1.5:8765.';update();return}if(!/^[A-Za-z0-9_-]{24,128}$/.test(t)){error='Enter the read token printed by the gateway.';update();return}generation++;host=h;token=t;try{localStorage.setItem('femcare-bridge-host',host)}catch(_e){}status=null;history=[];error='';active=true;lastSuccess=0;update();refresh()}
  function disconnect(){generation++;active=false;token='';status=null;history=[];error='';lastSuccess=0;update()}
  document.addEventListener('submit',e=>{if(e.target.id==='bridge-connect'){e.preventDefault();let form=e.target;connect(native?form.elements.host.value:host,form.elements.token.value);form.elements.token.value=''}});
  document.addEventListener('click',e=>{if(e.target.closest('#bridge-disconnect'))disconnect()});
  setInterval(()=>{if(document.visibilityState!=='hidden')refresh()},2000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  return {page,compact,disconnect,refresh};
})();
