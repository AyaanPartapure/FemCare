(() => {
 let history=[];let routingBack=false;
 const menu=()=>document.getElementById('preview-menu');
 const close=()=>menu()?.classList.remove('open');
 window.FemCareMobile={back(){if(menu()?.classList.contains('open')){close();return true;}if(document.querySelector('.view-section.active')?.id!=='dashboard'&&window.AuthManager?.currentUser){const target=history.pop()||'dashboard';routingBack=true;window.navigateToRoute(target,true);routingBack=false;return true;}return false;}};
 document.addEventListener('DOMContentLoaded',()=>{
  const nav=document.querySelector('.mobile-bottom-nav');
  const more=document.createElement('button');more.className='nav-item preview-menu-button';more.innerHTML='<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg><span>More</span>';more.setAttribute('aria-label','All FemCare pages');nav?.append(more);
  const overlay=document.createElement('div');overlay.id='preview-menu';overlay.innerHTML='<div id="preview-menu-panel" role="dialog" aria-label="All FemCare pages"><div style="display:flex;justify-content:space-between;align-items:center"><h2>Explore FemCare</h2><button id="preview-menu-close" aria-label="Close menu">×</button></div><p class="preview-note">Offline preview • No live health data or clinical analysis</p><div id="preview-menu-grid"></div></div>';document.body.append(overlay);
  const grid=document.getElementById('preview-menu-grid');const seen=new Set();
  document.querySelectorAll('.sidebar .nav-item[data-target]').forEach(b=>{const id=b.dataset.target;if(!id||id==='admin'||seen.has(id)||!document.getElementById(id))return;seen.add(id);let btn=document.createElement('button');btn.innerHTML=b.innerHTML;btn.addEventListener('click',()=>{close();window.navigateToRoute(id,true)});grid.append(btn);});
  document.querySelectorAll('.view-section[id]').forEach(s=>{if(seen.has(s.id)||s.id==='admin')return;let btn=document.createElement('button');btn.textContent=s.id.replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase());btn.onclick=()=>{close();window.navigateToRoute(s.id,true)};grid.append(btn);});
  more.onclick=()=>overlay.classList.add('open');document.getElementById('preview-menu-close').onclick=close;overlay.onclick=e=>{if(e.target===overlay)close()};
  const original=window.navigateToRoute;if(original)window.navigateToRoute=(id,skip)=>{let current=document.querySelector('.view-section.active')?.id;if(!routingBack&&current&&current!==id)history.push(current);return original(id,skip);};
  const note=document.createElement('div');note.className='preview-note';note.id='preview-top-note';note.textContent='OFFLINE PREVIEW • Not for real health records or medical decisions';const content=document.querySelector('.content-scroll-area');content?.parentNode.insertBefore(note,content);
  const login=document.querySelector('#auth-step-login');if(login){const b=document.createElement('button');b.className='auth-submit-btn';b.type='button';b.id='offline-enter';b.textContent='Open offline preview';b.onclick=()=>window.AuthManager.handleDemoLogin();const warning=document.createElement('p');warning.className='preview-note';warning.textContent='No server needed. This is a UI demo, not a secure medical account. Do not enter real personal or health data.';login.insertBefore(warning,login.querySelector('form'));login.insertBefore(b,login.querySelector('form'));}
  const demo=document.getElementById('demo-user-login-btn');if(demo)demo.parentElement.style.display='none';
  document.querySelectorAll('.auth-security-reassurance').forEach(x=>x.style.display='none');
  const auth=window.AuthManager;if(auth){const originalToast=window.UI?.showToast;if(originalToast)window.UI.showToast=function(message,...args){if(typeof message==='string'&&message.includes('Signed in securely'))message='Offline preview opened';return originalToast.call(this,message,...args)};}
 });
})();
