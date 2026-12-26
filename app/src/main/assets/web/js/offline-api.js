/* Offline UI preview adapter. No network, real authentication, clinical inference or hardware simulation. */
(() => {
  'use strict';
  window.FEMCARE_OFFLINE = true;
  const key='femcare_preview_v1', token='femcare-offline-preview';
  const fresh=()=>({user:{id:1,full_name:'Maya (Preview)',email:'demo@femcare.local',role:'USER',life_stage:'Menstrual / Reproductive Years',health_goals:'',date_of_birth:'',height:165,weight:58,bmi:21.3},cycles:[],symptoms:[],meals:[],medications:[],sessions:[],favorites:[],water:{},checkins:{},prefs:{},milestones:[],growth:[],documents:[],vasomotor:[],menoCheckins:[],next:1});
  let db; try {db=Object.assign(fresh(),JSON.parse(localStorage.getItem(key)||'{}'));}catch{db=fresh();}
  const save=()=>localStorage.setItem(key,JSON.stringify(db));
  const day=()=>new Date().toLocaleDateString('en-CA');
  const today=()=>{let d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
  const now=()=>new Date().toISOString();
  const device={connected:false,connection_status:'DISCONNECTED',status:'DISCONNECTED',battery:null,last_sync:null};
  const error=(msg='This feature requires the FemCare backend and is unavailable in offline preview.')=>{throw new window.ApiError(msg,503,'OFFLINE_PREVIEW');};
  function records(name,method,id,body){const a=db[name];if(method==='GET')return a;if(method==='POST'){const r={...body,id:db.next++,created_at:now(),timestamp:now(),date:today()};a.unshift(r);save();return r;}let i=a.findIndex(x=>String(x.id)===String(id));if(i<0)error('Preview record not found.');if(method==='DELETE'){a.splice(i,1);save();return null;}a[i]={...a[i],...body};save();return a[i];}
  function nutrition(){const meals=db.meals.filter(x=>x.date===today());return {date:today(),meals,total_water_ml:db.water[today()]||0,total_calories:meals.reduce((s,x)=>s+Number(x.calories||0),0),water_goal_ml:2500};}
  function cycle(){return {has_data:db.cycles.length>0,total_cycles:db.cycles.length,cycle_count:db.cycles.length,history_count:db.cycles.length,phase:'Not available offline',current_phase:'Unavailable offline',phase_description:'Period dates are stored locally; no cycle prediction is calculated.',cycle_variability:'Not calculated offline',fertility_window:'Unavailable offline',next_period_prediction:'Unavailable offline',disclaimer:'Preview only — not a fertility or contraception tool.',status:'Insufficient data',is_prediction_available:false,confidence:'Unavailable',cycle_day:null,avg_cycle_length:null,avg_period_length:null,next_period:null,records:db.cycles};}
  async function request(endpoint,options={}){
    const url=new URL(endpoint,'https://offline.local');let p=url.pathname.replace(/^\/api(?=\/)/,'');const m=(options.method||'GET').toUpperCase();let b={};try{b=JSON.parse(options.body||'{}')}catch{};let match;
    if(p==='/auth/demo-login')return {token,user:db.user};
    if(p==='/auth/me'||p==='/users/me'){if(m!=='GET'){const allowed=['full_name','date_of_birth','height','weight','life_stage','health_goals','gender','goals'];for(const k of allowed)if(k in b)db.user[k]=typeof b[k]==='string'?b[k].replace(/[<>]/g,''):b[k];save();}return {user:db.user};}
    if(p==='/auth/logout')return {success:true};
    if(p.startsWith('/auth/'))return error('Real accounts are not connected. Tap Open offline preview instead. Do not enter real credentials.');
    if(p==='/dashboard/summary')return {profile:db.user,device,nutrition:{...nutrition(),water_ml:nutrition().total_water_ml},daily_checkin:db.checkins[today()]||null};
    if(p==='/cycles/current'||p==='/cycles/summary')return {cycle:cycle(),...cycle()};
    if((match=p.match(/^\/cycles(?:\/(\d+))?$/))){let r=records('cycles',m,match[1],b);return m==='GET'?{cycles:r}:{cycle:r,success:true};}
    if((match=p.match(/^\/symptoms(?:\/(\d+))?$/))){let r=records('symptoms',m,match[1],b);return m==='GET'?{symptoms:r,count:r.length,frequency:{},top_symptom:'None'}:{symptom:r,success:true};}
    if(p==='/nutrition/today')return nutrition();
    if(p==='/nutrition/water'){db.water[today()]=(db.water[today()]||0)+Math.max(0,Number(b.amount_ml)||0);save();return nutrition();}
    if((match=p.match(/^\/nutrition\/meals(?:\/(\d+))?$/))){let r=records('meals',m,match[1],b);return {meal:r,...nutrition()};}
    if(p==='/checkin/today')return {checkin:db.checkins[today()]||null};
    if(p==='/checkin/log'){db.checkins[today()]={...b,date:today(),id:db.next++};save();return {checkin:db.checkins[today()],success:true};}
    if((match=p.match(/^\/medications(?:\/(\d+))?$/))){let r=records('medications',m,match[1],b);return m==='GET'?{medications:r}:{medication:r,success:true};}
    if(p==='/device/status')return {device,...device};
    if(p.startsWith('/device/')&&m!=='GET')return error('Real FemCare Band connection requires a native Bluetooth integration.');
    if(p==='/wearable/latest')return {data:null};
    if(p.startsWith('/wearable/'))return {records:[],samples:[],history:[],data:[],latest:null,baseline:null,available:false};
    if(p.startsWith('/trends/'))return {data:[],points:[],records:[],stats:{},summary:{},metric:p.split('/').pop()};
    if(p==='/notifications/unread-count')return {count:0,unread_count:0};
    if(p.startsWith('/notifications'))return {notifications:[],count:0,unread_count:0};
    if(p==='/recommendations'||p==='/recommendations/videos')return {recommendations:[],videos:[]};
    if(p==='/wellness'){const cat=url.searchParams.get('category'),search=(url.searchParams.get('search')||'').toLowerCase();return {items:window.FEMCARE_CATALOG.filter(x=>(!cat||x.category.toLowerCase()===cat.toLowerCase())&&(!search||JSON.stringify(x).toLowerCase().includes(search))).map(x=>({...x,is_favorite:db.favorites.includes(x.id)}))};}
    if(p==='/wellness/sessions/history')return {sessions:db.sessions};
    if(p==='/wellness/sessions/start'){const r=records('sessions','POST',null,{...b,status:'in_progress',started_at:now()});return {session:r,session_id:r.id,id:r.id};}
    if((match=p.match(/^\/wellness\/sessions\/(\d+)\/complete$/))){const r=records('sessions','PUT',match[1],{status:'completed',completed_at:now()});return {session:r,success:true};}
    if((match=p.match(/^\/wellness\/([^/]+)(\/favorite)?$/))){const item=window.FEMCARE_CATALOG.find(x=>x.id===match[1]);if(!item)return error('Content unavailable.');if(match[2]){db.favorites=db.favorites.includes(item.id)?db.favorites.filter(x=>x!==item.id):[...db.favorites,item.id];save();}return {content:{...item,is_favorite:db.favorites.includes(item.id)},is_favorite:db.favorites.includes(item.id)};}
    if(p==='/early-puberty/data')return {user_id:1,full_name:db.user.full_name,date_of_birth:db.user.date_of_birth,current_age:null,is_adult:false,milestones:db.milestones,growth_records:db.growth,growth_velocity:null,checkins:[],documents:db.documents,review_draft:null,menarche_info:{has_menstruation_logged:false},data_coverage:'Offline preview',coverage_checklist:[],latest_assessment:null};
    if(p==='/early-puberty/history')return {history:[],assessments:[]};
    if((match=p.match(/^\/early-puberty\/(milestones|growth|documents)(?:\/(\d+))?$/))){let r=records(match[1],m,match[2],b);return {record:r,success:true};}
    if(p==='/early-puberty/dob'){db.user.date_of_birth=b.date_of_birth;save();return {success:true};}
    if(p==='/menopause/data')return {date_of_birth:db.user.date_of_birth,age_info:null,context_eval:{stage_context:'Offline preview'},cycle_stats:{total_logged:db.cycles.length},vasomotor_summary:{total_events:db.vasomotor.length},latest_review:null,checkins:db.menoCheckins,hrt_records:[],data_coverage:'Offline preview',coverage_checklist:[]};
    if((match=p.match(/^\/menopause\/(vasomotor|checkin)(?:\/(\d+))?$/))){let r=records(match[1]==='checkin'?'menoCheckins':'vasomotor',m,match[2],b);return {events:m==='GET'?r:[],record:r,success:true};}
    if(p==='/reports'&&m==='GET')return {reports:[]};
    if(p==='/privacy/summary')return {success:true,counts:{menstrual_records:db.cycles.length,symptoms:db.symptoms.length},preferences:db.prefs};
    if(p==='/privacy/preferences'){Object.assign(db.prefs,b);save();return {success:true,preferences:db.prefs};}
    if(p==='/privacy/delete-account')return error('No server account exists. Use Android Settings > Apps > FemCare > Storage > Clear data to reset the preview.');
    if(p==='/ai-insights/assessment')return {ml_available:false,symptoms_analyzed:0,assessment_time:now(),conditions:[],assessments:[],disclaimer:'Offline preview: no clinical analysis.'};
    if(p==='/ai-insights/symptom-patterns'||p==='/ai-insights/cycle-correlation')return {patterns:[],correlations:[],data_available:false};
    if(p==='/workspace/overview')return {status:'success',overview:{health_narrative:'Offline UI preview. No clinical analysis or live data is available.',todays_focus:{},quick_metrics:[],data_coverage:[],recommendations:[],this_week:{}}};
    if(p==='/workspace/timeline')return {status:'success',events:[]};
    if(p==='/workspace/patterns')return {status:'success',patterns:{patterns:[],items:[],categories:[]}};
    if(p==='/workspace/relationships')return {status:'success',relationships:[]};
    if(p==='/workspace/assessments')return {status:'success',assessments:{pcos:{data_completeness:'Unavailable',status:'Offline preview',guidance:'No assessment is calculated.'},thyroid:{data_completeness:'Unavailable',status:'Offline preview',guidance:'No assessment is calculated.'}}};
    if(p==='/ai/conversations'&&m==='GET')return {conversations:[]};
    if(p==='/ai/conversations'&&m==='POST')return {conversation:{id:1,title:'Offline preview'},conversation_id:1};
    if(p==='/ai-assistant/context')return {context:{},sources:[]};
    if(p==='/ai-assistant/chat'||p==='/femiai/chat')return {status:'success',conversation_id:1,reply:'FemiAI is not connected in this offline UI preview. No AI or medical advice is generated.',message:{text:'Offline preview only.'},actions:[],context_sources:[]};
    if(p.startsWith('/assessments')&&m==='GET')return {assessments:[],records:[],history:[]};
    if(m==='GET')return {offline:true,available:false,records:[],items:[],data:[],history:[],results:[]};
    return error();
  }
  window.ApiClient.request=request;
  const oldFetch=window.fetch.bind(window);
  window.API_BASE_URL='/api';
  window.fetch=async(input,opts={})=>{const u=new URL(typeof input==='string'?input:input.url,location.href);if(u.pathname.startsWith('/api/')){try{return new Response(JSON.stringify(await request(u.pathname+u.search,opts)),{status:200,headers:{'Content-Type':'application/json'}})}catch(e){return new Response(JSON.stringify({error:e.message}),{status:503,headers:{'Content-Type':'application/json'}})}}return oldFetch(input,opts);};
})();
