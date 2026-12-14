// STIS Unified Operations Portal · Registry editor, router, events, global search and start-up.
function registry(){
  return `<h1>Application registry</h1><p class="lead">Every platform the portal knows about. Add future applications here without changing the code.</p>
  <div class="wshead"><span class="note">${apps.length} applications</span><div class="sp"><button class="btn" id="resetApps">Restore defaults</button><button class="btn pri" data-edit="">Add application</button></div></div>
  <div class="card scroll" style="padding:0"><table class="stack"><thead><tr><th>Application</th><th>Workspace</th><th>Integration</th><th>Sign-in</th><th>Status</th><th></th></tr></thead><tbody>
  ${apps.map(a=>`<tr><td><b>${esc(a.name)}</b><div class="note" style="word-break:break-all">${esc(a.url)||'No URL yet'}</div></td><td>${esc(VIEWS.find(v=>v.cat===a.cat)?.name||a.cat)}</td><td>${a.type==='external'?'Launch in new tab':'Embedded frame'}</td><td>${esc(a.auth)}</td><td>${pill(a.status)}</td><td><button class="btn" data-edit="${a.id}">Edit</button></td></tr>`).join('')}
  </tbody></table></div>`;
}

function editApp(id){
  const a=apps.find(x=>x.id===id)||{id:'',name:'',cat:'gis',icon:'grid',desc:'',url:'',type:'embed',auth:'',status:'none'};
  $('appForm').innerHTML=`<h3 style="margin:0 0 6px">${id?'Edit application':'Add application'}</h3>
  <label for="fn">Name</label><input id="fn" required value="${esc(a.name)}">
  <label for="fd">Description</label><input id="fd" value="${esc(a.desc)}">
  <label for="fu">URL</label><input id="fu" type="url" value="${esc(a.url)}" placeholder="https://">
  <label for="fc">Workspace</label><select id="fc">${[['gis','GIS & Web Mapping'],...VIEWS.filter(v=>v.cat).map(v=>[v.cat,v.name])].map(([c,n])=>`<option value="${c}" ${c===a.cat?'selected':''}>${n}</option>`).join('')}</select>
  <label for="ft">Integration</label><select id="ft"><option value="embed" ${a.type==='embed'?'selected':''}>Embedded frame (platform allows embedding)</option><option value="external" ${a.type==='external'?'selected':''}>Launch in new tab</option></select>
  <label for="fa">Sign-in required</label><input id="fa" value="${esc(a.auth)}" placeholder="e.g. ArcGIS, Microsoft account, none">
  <label for="fs">Status</label><select id="fs">${Object.entries(STATUS).map(([k,[t]])=>`<option value="${k}" ${k===a.status?'selected':''}>${t}</option>`).join('')}</select>
  <div style="display:flex;gap:8px;margin-top:18px;justify-content:flex-end">${id?`<button type="button" class="btn" id="delApp" style="margin-right:auto">Delete</button>`:''}<button type="button" class="btn" id="cancel">Cancel</button><button class="btn pri" value="ok">Save</button></div>`;
  $('dlg').showModal();
  $('cancel').onclick=()=>$('dlg').close();
  if($('delApp'))$('delApp').onclick=()=>{apps=apps.filter(x=>x.id!==id);saveApps();log('Removed '+a.name);$('dlg').close();route()};
  $('appForm').onsubmit=e=>{e.preventDefault();
    const n={...a,name:$('fn').value.trim(),desc:$('fd').value.trim(),url:$('fu').value.trim(),cat:$('fc').value,type:$('ft').value,auth:$('fa').value.trim(),status:$('fu').value.trim()?$('fs').value:'none'};
    if(!n.id){n.id='app'+Date.now();n.icon={gis:'map',bi:'chart',api:'api',ai:'bot',microdot:'chip',builder:'build'}[n.cat];apps.push(n)}else apps=apps.map(x=>x.id===id?n:x);
    saveApps();log((id?'Updated ':'Added ')+n.name);$('dlg').close();route()};
}

function route(){
  let id=(location.hash.slice(1)||'overview');if(id==='gis')id='webmap';const v=VIEWS.find(x=>x.id===id)||VIEWS[0];
  renderNav(v.id);
  $('crumb').innerHTML=`Portal / <b>${v.name}</b>`;
  const R={overview,registry,bi:biView,api:apiView,ai:aiView,assets:explorerView,health:hiView,spatial:spatialView,about:aboutView,planner:plannerView,report:reportView};
  $('view').innerHTML=R[v.id]?R[v.id]():workspace(v);
  PV=null;if(v.id==='planner')initPlanMap();if(v.id==='spatial')initSpatialMap();
  if($('wmap'))initWebMap();
  $('side').classList.remove('open');
  AV=null;if(v.id==='overview'&&$('amap'))initMap();
  if(v.id==='overview'&&PENDZ&&!$('amap')){PENDZ=null;setTimeout(()=>$('detail')?.scrollIntoView({behavior:'smooth',block:'center'}),50)}

}

document.addEventListener('click',e=>{
  const g=e.target.closest('[data-g]');if(g){selectTX(g.dataset.g,true);return}
  if(e.target.closest('#refresh')){DATA=null;loadData(true);route();return}
  const j=e.target.closest('[data-jump]');if(j){e.preventDefault();document.getElementById(j.dataset.jump)?.scrollIntoView({behavior:'smooth'});return}
  const t=e.target.closest('[data-sel],[data-edit],[data-full],[data-delapi],[data-open],#resetApps,[data-goto],[data-ex],[data-pl]');if(!t)return;
  if(t.dataset.sel){store.set('portal.sel2.'+t.dataset.view,t.dataset.sel);log('Opened '+apps.find(a=>a.id===t.dataset.sel).name);route()}
  else if(t.dataset.edit!==undefined){editApp(t.dataset.edit)}
  else if(t.dataset.full){const el=$(t.dataset.full);el.requestFullscreen?.().catch(()=>{})}
  else if(t.dataset.delapi!==undefined){apis.splice(+t.dataset.delapi,1);store.set('portal.apis',apis);route()}
  else if(t.dataset.open){const a=apps.find(x=>x.id===t.dataset.open);const v=viewFor(a);if(v&&v.cat)store.set('portal.sel2.'+v.id,a.id);log('Opened '+a.name)}
  else if(t.id==='resetApps'){apps=JSON.parse(JSON.stringify(DEFAULT_APPS));saveApps();route()}
  else if(t.dataset.goto!==undefined){if(!t.dataset.goto)return;SELG=t.dataset.goto;PENDZ=SELG;if(location.hash==='#overview')route();else location.hash='overview'}
  else if(t.dataset.ex){exAction(t.dataset.ex,t)}
  else if(t.dataset.pl){plCopy(t)}
});
document.addEventListener('submit',e=>{
  if(e.target.id==='apiForm'){e.preventDefault();apis.push({name:$('an').value.trim(),url:$('au').value.trim(),method:$('am').value});store.set('portal.apis',apis);log('Added API '+$('an').value.trim());route()}
});
// search
const q=$('q'),res=$('res');let hits=[],hi=0;
function search(){const s=q.value.trim().toLowerCase();if(!s){res.style.display='none';return}
  const base=[...VIEWS.map(v=>({n:v.name,k:'Workspace',h:'#'+v.id,i:v.icon})),...apps.map(a=>({n:a.name,k:STATUS[a.status][0],h:'#'+(viewFor(a)?.id||'registry'),i:a.icon,app:a}))].filter(x=>(x.n+' '+(x.app?.desc||'')).toLowerCase().includes(s)).slice(0,5);
  const txh=DATA&&s.length>=2?DATA.tx.filter(t=>t.gid&&[t.nedc,'zone2_'+t.nedc,t.fac,t.dist,t.manu].some(v=>String(v||'').toLowerCase().includes(s))).sort((a,b)=>{const x=String(a.nedc).toLowerCase().startsWith(s.replace('zone2_','')),y=String(b.nedc).toLowerCase().startsWith(s.replace('zone2_',''));return y-x||(DATA.latest[b.gid]?.RISK_SCORE??-1)-(DATA.latest[a.gid]?.RISK_SCORE??-1)}).slice(0,6).map(t=>{const i=DATA.latest[t.gid];return {n:`${t.fac||'Transformer'} ${t.nedc?'· ZONE2_'+t.nedc:''}`,k:`${t.dist||''}${i?' · Risk '+i.RISK_SCORE:' · Not inspected'}`,h:'#overview',i:'map',tx:t.gid}}):[];
  hits=[...base,...txh];hi=0;
  res.innerHTML=hits.map((x,i)=>`<a href="${x.h}" class="${i===hi?'sel':''}" data-i="${i}">${ic(x.i)}<span>${esc(x.n)}</span><small class="note" style="margin-left:auto">${esc(x.k)}</small></a>`).join('')||'<div style="padding:12px" class="note">No matches</div>';res.style.display='block'}
const pick=x=>{if(!x)return;if(x.tx){SELG=x.tx;PENDZ=x.tx;q.value='';res.style.display='none';if(location.hash==='#overview')route();else location.hash='overview';return}if(x.app){const v=viewFor(x.app);if(v&&v.cat)store.set('portal.sel2.'+v.id,x.app.id)}location.hash=x.h;q.value='';res.style.display='none';route()};
q.addEventListener('input',search);q.addEventListener('focus',()=>{if(!DATA)loadData().then(()=>{if(q.value.trim())search()})});
q.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();hi=(hi+(e.key==="ArrowDown"?1:-1)+hits.length)%hits.length;[...res.children].forEach((c,i)=>c.classList.toggle('sel',i===hi))}if(e.key==='Enter'){e.preventDefault();pick(hits[hi])}if(e.key==='Escape'){res.style.display='none'}});
res.addEventListener('click',e=>{const a=e.target.closest('[data-i]');if(a){e.preventDefault();pick(hits[+a.dataset.i])}});
document.addEventListener('keydown',e=>{const g=e.target.closest?.('[data-g]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selectTX(g.dataset.g,true)}});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='k'){e.preventDefault();q.focus()}});
document.addEventListener('click',e=>{if(!e.target.closest('.search'))res.style.display='none'});
// Mobile navigation drawer: closes after a choice, on the backdrop, the close button, Escape or a swipe to the left.
const mob=()=>matchMedia('(max-width:760px)').matches;
function sideOpen(on){$('side').classList.toggle('open',on);$('scrim').classList.toggle('on',on);document.documentElement.classList.toggle('lock',on&&mob());$('menuBtn').setAttribute('aria-expanded',on)}
$('menuBtn').onclick=()=>sideOpen(!$('side').classList.contains('open'));
$('sideClose').onclick=()=>sideOpen(false);
$('scrim').onclick=()=>sideOpen(false);
$('nav').addEventListener('click',e=>{if(e.target.closest('a')&&mob())sideOpen(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('side').classList.contains('open'))sideOpen(false)});
{let x0=null,y0=null;const sd=$('side');
 sd.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
 sd.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;if(dx<-60&&Math.abs(dx)>Math.abs(dy)*1.5)sideOpen(false);x0=null},{passive:true})}
addEventListener('resize',()=>{if(!mob())sideOpen(false)});
$('themeBtn').onclick=()=>{const r=document.documentElement;const cur=r.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');r.dataset.theme=cur==='dark'?'light':'dark';store.set('portal.theme',r.dataset.theme)};
document.documentElement.dataset.theme=store.get("portal.theme","dark");
window.addEventListener('hashchange',route);
route();

// Installable app: register the service worker on the published site (not in previews).
if('serviceWorker' in navigator&&!PREVIEW&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
let INSTP=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();INSTP=e;const b=$('instBtn');if(b)b.hidden=false});
$('instBtn')?.addEventListener('click',async()=>{if(!INSTP)return;INSTP.prompt();await INSTP.userChoice.catch(()=>{});INSTP=null;$('instBtn').hidden=true});
addEventListener('appinstalled',()=>{const b=$('instBtn');if(b)b.hidden=true;log('Installed STIS as an app')});
