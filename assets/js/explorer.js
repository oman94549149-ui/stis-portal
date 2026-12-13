// STIS Unified Operations Portal · Transformer Explorer: every transformer with search, filters, sorting and CSV export.
let EX={q:'',d:[],m:[],s:[],sort:'risk',page:0};
const EX_ST=[['insp','Inspected'],['not','Not inspected'],['high','Risk above 50'],['crit','Critical risk (76–100)'],['shut','Immediate shutdown']];
const EX_STF={insp:t=>!!t.i,not:t=>!t.i,high:t=>t.risk!=null&&t.risk>50,crit:t=>t.risk!=null&&t.risk>75,shut:t=>t.i?.SHUTDOWN_==='Immediate'};
const EX_LBL={d:'District',m:'Manufacturer',s:'Status'};
const EX_PAGE=50;
function exRows(D){
  return D.tx.map(t=>{const i=D.latest[t.gid];return {...t,i,risk:i?.RISK_SCORE??null,hi:i?.HEALTH_IDX??null}});
}
function exFilter(D){
  const q=EX.q.trim().toLowerCase();
  let r=exRows(D).filter(t=>(!EX.d.length||EX.d.includes(t.dist))&&(!EX.m.length||EX.m.includes(t.manu))&&
    (!EX.s.length||EX.s.some(k=>EX_STF[k](t)))&&
    (!q||[t.fac,t.nedc,'zone2_'+t.nedc,t.dist,t.manu].some(v=>String(v||'').toLowerCase().includes(q))));
  const k={risk:(a,b)=>(b.risk??-1)-(a.risk??-1),nedc:(a,b)=>(+a.nedc||9e9)-(+b.nedc||9e9),kva:(a,b)=>(b.kva||0)-(a.kva||0),age:(a,b)=>(b.age??-1)-(a.age??-1),last:(a,b)=>(b.i?.INSP_DATE||0)-(a.i?.INSP_DATE||0)}[EX.sort];
  return r.sort(k);
}
function exTable(){
  const D=DATA,rows=exFilter(D),pages=Math.max(1,Math.ceil(rows.length/EX_PAGE));EX.page=Math.min(EX.page,pages-1);
  const pg=rows.slice(EX.page*EX_PAGE,(EX.page+1)*EX_PAGE);
  return `<div class="wshead" style="margin:0 0 10px"><span class="note">${rows.length} of ${D.tx.length} transformers</span><div class="sp"><button class="btn" data-ex="csv">Download CSV</button><button class="btn" data-ex="copy">Copy CSV</button></div></div>
  <div class="card scroll" style="padding:0"><table class="stack"><thead><tr><th>Transformer</th><th>NEDC ID</th><th>District</th><th>Manufacturer</th><th>kVA</th><th>Age</th><th>Last inspection</th><th>Health</th><th>Risk</th><th>Priority</th><th></th></tr></thead><tbody>
  ${pg.map(t=>`<tr class="tr" data-goto="${esc(t.gid||'')}"><td><b>${esc(t.fac||'—')}</b></td><td>${t.nedc?'ZONE2_'+esc(t.nedc):'—'}</td><td>${esc(t.dist||'—')}</td><td>${esc(t.manu||'—')}</td><td>${t.kva??'—'}</td><td>${t.age!=null?t.age+' y':'—'}</td><td>${t.i?fmtD(t.i.INSP_DATE):'<span class="note">Not inspected</span>'}</td><td>${t.hi??'—'}</td><td>${t.risk!=null?tag(t.risk,(band(t.risk)||BANDS[0])[3]):'—'}</td><td>${t.i?.PRIORITY?tag(t.i.PRIORITY,PC[t.i.PRIORITY]):'—'}</td><td>${D.live&&t.gid?`<button class="btn" style="height:32px;font-size:13px" data-inspect="${esc(t.gid)}">Inspect</button>`:''}</td></tr>`).join('')||'<tr><td colspan="11" class="note">No transformers match these filters.</td></tr>'}
  </tbody></table></div>
  ${pages>1?`<div class="wshead" style="margin-top:12px;justify-content:center"><button class="btn" data-ex="prev" ${EX.page?'':'disabled'}>Previous</button><span class="note">Page ${EX.page+1} of ${pages}</span><button class="btn" data-ex="next" ${EX.page<pages-1?'':'disabled'}>Next</button></div>`:''}
  ${D.live?'':'<p class="note" style="margin-top:10px">Snapshot mode: attributes are shown for inspected transformers only. The full attribute table loads with live ArcGIS data.</p>'}`;
}
function exMS(k,all,items){
  const sel=EX[k],lbl=it=>it[1];
  const txt=!sel.length?all:sel.length<=2?sel.map(v=>lbl(items.find(i=>i[0]===v)||[v,v])).join(', '):`${sel.length} selected`;
  return `<div><label>${EX_LBL[k]}</label><details class="ms" data-ms="${k}"><summary title="${esc(sel.join(', '))}">${esc(txt)}</summary><div class="msp">
   ${items.length>8?`<input class="msq" placeholder="Find ${EX_LBL[k].toLowerCase()}…" data-msq="${k}">`:''}
   <div class="msa"><button type="button" class="btn" data-msall="${k}">Select all</button><button type="button" class="btn" data-msnone="${k}">Clear</button></div>
   ${items.map(([v,l,c])=>`<label class="msi"><input type="checkbox" data-msk="${k}" value="${esc(v)}" ${sel.includes(v)?'checked':''}><span>${esc(l)}</span>${c!=null?`<small class="note">${c}</small>`:''}</label>`).join('')}
  </div></details></div>`;
}
function exChips(){
  const all=[];['d','m','s'].forEach(k=>EX[k].forEach(v=>all.push([k,v,k==='s'?(EX_ST.find(x=>x[0]===v)||[v,v])[1]:v])));
  if(EX.q.trim())all.unshift(['q',EX.q,'“'+EX.q.trim()+'”']);
  return all.length?`<div class="chips">${all.map(([k,v,l])=>`<button class="btn chip" data-exrm="${k}" data-exv="${esc(v)}" title="Remove">${k==='q'?'Search':EX_LBL[k]}: ${esc(l)} ✕</button>`).join('')}<button class="btn chip" data-exclear="1" style="border-color:var(--line)">Clear all</button></div>`:'';
}
function exRefresh(){EX.page=0;$('exWrap').innerHTML=exTable();$('exChips').innerHTML=exChips();
  document.querySelectorAll('details.ms').forEach(d=>{const k=d.dataset.ms,s=d.querySelector('summary'),items=[...d.querySelectorAll('[data-msk]')];const sel=EX[k];
   s.textContent=!sel.length?{d:'All districts',m:'All manufacturers',s:'All transformers'}[k]:sel.length<=2?sel.map(v=>items.find(i=>i.value===v)?.nextElementSibling.textContent||v).join(', '):`${sel.length} selected`;
   items.forEach(i=>{i.checked=sel.includes(i.value)})})}
function explorerView(){
  if(!DATA){loadData().then(()=>{if(location.hash.slice(1)==='assets')route()});return `<h1>Transformer Explorer</h1><div class="card note">Loading transformer data…</div>`}
  const cnt=(f,v)=>DATA.tx.filter(t=>t[f]===v).length;
  const dists=[...new Set(DATA.tx.map(t=>t.dist).filter(Boolean))].sort(),mans=[...new Set(DATA.tx.map(t=>t.manu).filter(Boolean))].sort();
  return `<h1>Transformer Explorer</h1><p class="lead">Every transformer in the network with its latest inspection. Select a row to show it on the map.</p>
  <div class="card f exf"><div><label for="exQ">Search</label><input id="exQ" value="${esc(EX.q)}" placeholder="NEDC ID, transformer, district…"></div>
  ${exMS('d','All districts',dists.map(x=>[x,x,cnt('dist',x)]))}
  ${exMS('m','All manufacturers',mans.map(x=>[x,x,cnt('manu',x)]))}
  ${exMS('s','All transformers',EX_ST.map(([k,l])=>[k,l]))}
  <div><label for="exO">Sort by</label><select id="exO">${[['risk','Risk Score'],['last','Last inspection'],['nedc','NEDC ID'],['kva','Rated kVA'],['age','Asset age']].map(([k,l])=>`<option value="${k}" ${k===EX.sort?'selected':''}>${l}</option>`).join('')}</select></div></div>
  <div id="exChips">${exChips()}</div>
  <div id="exWrap" style="margin-top:16px">${exTable()}</div>`;
}
function exCSV(){
  const cols=['FACILITYID','NEDC_ID','DISTRICT','MANUFACTURER','RATED_KVA','ASSET_AGE','LONGITUDE','LATITUDE','LAST_INSPECTION','INSPECTION_TYPE','OVERALL','OIL_LEAK','CORROSION','HEALTH_INDEX','RISK_SCORE','PRIORITY','ACTION_REQUIRED','SHUTDOWN'];
  const q=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const rows=exFilter(DATA).map(t=>[t.fac,t.nedc?'ZONE2_'+t.nedc:'',t.dist,t.manu,t.kva,t.age,t.x?.toFixed(5),t.y?.toFixed(5),t.i?new Date(t.i.INSP_DATE).toISOString().slice(0,10):'',t.i?.INSP_TYPE,t.i?.OVERALL,t.i?.OIL_LEAK,t.i?.CORROSION,t.i?.HEALTH_IDX,t.i?.RISK_SCORE,t.i?.PRIORITY,t.i?.ACTION_REQ,t.i?.SHUTDOWN_].map(q).join(','));
  return '﻿'+[cols.join(','),...rows].join('\r\n');
}
function exAction(a,btn){
  if(a==='prev'){EX.page--;$('exWrap').innerHTML=exTable()}
  if(a==='next'){EX.page++;$('exWrap').innerHTML=exTable()}
  if(a==='csv'){try{const u=URL.createObjectURL(new Blob([exCSV()],{type:'text/csv;charset=utf-8'}));const l=document.createElement('a');l.href=u;l.download=`stis-transformers-${new Date().toLocaleDateString('en-CA')}.csv`;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);if(PREVIEW)btn.textContent='Downloads are blocked in this preview'}catch(e){btn.textContent='Download not available here'}}
  if(a==='copy'){navigator.clipboard.writeText(exCSV()).then(()=>{btn.textContent='Copied'},()=>{btn.textContent='Copy not allowed'});setTimeout(()=>{btn.textContent='Copy CSV'},1800)}
}
document.addEventListener('input',e=>{const t=e.target;
  if(t.dataset.msq){const q=t.value.toLowerCase();t.closest('.msp').querySelectorAll('.msi').forEach(l=>{l.style.display=l.textContent.toLowerCase().includes(q)?'':'none'});return}
  if(t.dataset.msk){const k=t.dataset.msk;EX[k]=[...document.querySelectorAll(`[data-msk="${k}"]:checked`)].map(i=>i.value);exRefresh();return}
  const m={exQ:'q',exO:'sort'}[t.id];if(!m)return;EX[m]=t.value;exRefresh()});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-msall],[data-msnone],[data-exrm],[data-exclear]');
  if(!b){document.querySelectorAll('details.ms[open]').forEach(d=>{if(!d.contains(e.target))d.open=false});return}
  if(b.dataset.msall){const k=b.dataset.msall;EX[k]=[...b.closest('.msp').querySelectorAll('.msi')].filter(l=>l.style.display!=='none').map(l=>l.querySelector('input').value)}
  if(b.dataset.msnone)EX[b.dataset.msnone]=[];
  if(b.dataset.exrm){const k=b.dataset.exrm;if(k==='q'){EX.q='';const i=$('exQ');if(i)i.value=''}else EX[k]=EX[k].filter(v=>v!==b.dataset.exv)}
  if(b.dataset.exclear){EX.d=[];EX.m=[];EX.s=[];EX.q='';const i=$('exQ');if(i)i.value=''}
  exRefresh()});
document.addEventListener('toggle',e=>{const d=e.target;if(d.matches?.('details.ms')&&d.open)document.querySelectorAll('details.ms[open]').forEach(o=>{if(o!==d)o.open=false})},true);
