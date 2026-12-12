// STIS Unified Operations Portal · API Center: live service checks, a query console for the feature service, and custom endpoints.
const CHECKS=[
 {id:'fs',name:'Transformer feature service',desc:'ArcGIS Online · layers TX and Inspections',run:async()=>{const [a,b]=await Promise.all([1,2].map(l=>fetch(`${FS}/${l}/query?where=1%3D1&returnCountOnly=true&f=json`).then(r=>r.json())));if(a.error||b.error)throw new Error((a.error||b.error).message);return `${a.count} transformers · ${b.count} inspections`}},
 {id:'wm',name:'NEDC web map',desc:'ArcGIS Online item 9bc3…0d89',run:async()=>{const j=await fetch('https://medco.maps.arcgis.com/sharing/rest/content/items/9bc3acdee8184f3483bb3d3a19b00d89?f=json').then(r=>r.json());if(j.error)throw new Error(j.error.message);return `${j.title} · ${j.access}`}},
 {id:'s123',name:'Survey123 form',desc:'survey123.arcgis.com',run:async()=>{await fetch('https://survey123.arcgis.com/share/637eb3dff56e498eb54ec2251a1b453f',{mode:'no-cors'});return 'Reachable'}},
 {id:'exb',name:'Experience Builder app',desc:'experience.arcgis.com',run:async()=>{await fetch('https://experience.arcgis.com/experience/e9bd0cde9bc14365918cc37f9346f064',{mode:'no-cors'});return 'Reachable'}},
 {id:'nedcai',name:'NEDC AI GIS Assistant',desc:'nedc-gis-ai-assistant.onrender.com',run:async()=>{await fetch('https://nedc-gis-ai-assistant.onrender.com/health',{mode:'no-cors'});return 'Reachable (server may take up to a minute to wake)'}}
];
let CHK=store.get('portal.checks',{}),QC={layer:'1',where:'RISK_SCORE >= 80',fields:'FACILITYID,NEDC_ID,DISTRICT,RISK_SCORE,MAINT_PRIO',n:25},QR=null;
async function runChecks(){
  await Promise.all(CHECKS.map(async c=>{const t0=performance.now();CHK[c.id]={st:'run'};paintChecks();
    try{const m=await c.run();CHK[c.id]={st:'ok',m,ms:Math.round(performance.now()-t0),at:Date.now()}}catch(e){CHK[c.id]={st:/^Not configured/.test(e.message)?'off':'err',m:e.message,ms:Math.round(performance.now()-t0),at:Date.now()}}
    paintChecks()}));
  store.set('portal.checks',CHK);
}
function checkRows(){return CHECKS.map(c=>{const r=CHK[c.id]||{};const [t,col]=r.st==='ok'?['Connected','var(--ok)']:r.st==='err'?['Error','var(--err)']:r.st==='run'?['Checking…','var(--acc)']:r.st==='off'?['Not configured','var(--off)']:['Not checked','var(--off)'];
  return `<div class="row"><span class="dot" style="background:${col}"></span><div style="min-width:0"><b>${esc(c.name)}</b><div class="note">${esc(c.desc)}</div>${r.m?`<div class="note" style="color:${r.st==='err'?'var(--err)':'var(--mute)'}">${esc(r.m)}</div>`:''}</div><small>${t}${r.ms!=null&&r.st!=='run'?' · '+r.ms+' ms':''}</small></div>`}).join('')}
function paintChecks(){const el=$('chk');if(el)el.innerHTML=checkRows()}
function qUrl(){return `${FS}/${QC.layer}/query?where=${encodeURIComponent(QC.where||'1=1')}&outFields=${encodeURIComponent(QC.fields||'*')}&returnGeometry=false&resultRecordCount=${QC.n}&f=json`}
async function runQuery(){
  const t0=performance.now();$('qOut').innerHTML='<p class="note">Running…</p>';
  try{const j=await fetch(qUrl()).then(r=>r.json());if(j.error)throw new Error(j.error.message+(j.error.details?.length?' · '+j.error.details.join(' '):''));
    const rows=j.features.map(f=>f.attributes),cols=rows.length?Object.keys(rows[0]):[];
    const fmt=(k,v)=>v==null?'—':/DATE|INSP$|_INSP/.test(k)&&typeof v==='number'?fmtD(v):String(v);
    $('qOut').innerHTML=`<p class="note">${rows.length} record${rows.length===1?'':'s'}${j.exceededTransferLimit?' (more available)':''} · ${Math.round(performance.now()-t0)} ms</p><div class="scroll"><table><thead><tr>${cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${cols.map(c=>`<td>${esc(fmt(c,r[c]))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }catch(e){$('qOut').innerHTML=`<p style="color:var(--err)">${esc(e.message)}</p>`}
}
async function testEndpoint(i,btn){const a=apis[i];const t0=performance.now();btn.textContent='Testing…';
  try{const r=await fetch(a.url,{method:a.method||'GET'});const txt=await r.text();let ok=true;try{JSON.parse(txt)}catch(e){ok=false}
    a.last={st:r.ok?'ok':'err',m:`HTTP ${r.status}${ok?' · JSON':' · not JSON'}`,ms:Math.round(performance.now()-t0)};}
  catch(e){a.last={st:'err',m:'Blocked or unreachable (the server may not allow calls from other websites)',ms:Math.round(performance.now()-t0)}}
  store.set('portal.apis',apis);route()}
function apiView(){
  const L=[['1','TX (transformers)'],['2','Inspections']];
  return `<h1>API Center</h1><p class="lead">Live checks on every service the portal uses, a console for querying the transformer database, and your own REST endpoints.</p>
  <div class="grid two">
   <div class="card"><div class="wshead" style="margin:0 0 6px"><h3 style="margin:0">Service health</h3><div class="sp"><button class="btn" data-api="check">Run checks</button></div></div><div id="chk">${checkRows()}</div></div>
   <div class="card"><h3>Data source</h3><p class="note" style="word-break:break-all;margin:0">${esc(FS)}</p><p class="note">Layer 1: TX (transformers) · Table 2: Inspections · related by GlobalID_1 = TX_GUID</p></div>
  </div>
  <div style="margin-top:16px">${makeFlow()}</div>
  <div class="card f" style="margin-top:16px"><h3>Query console · ArcGIS REST</h3>
   <div class="exf"><div><label for="qL">Layer</label><select id="qL">${L.map(([v,l])=>`<option value="${v}" ${v===QC.layer?'selected':''}>${l}</option>`).join('')}</select></div>
   <div style="grid-column:span 2"><label for="qW">Where</label><input id="qW" value="${esc(QC.where)}" placeholder="1=1"></div>
   <div style="grid-column:span 2"><label for="qF">Fields</label><input id="qF" value="${esc(QC.fields)}" placeholder="*"></div>
   <div><label for="qN">Max records</label><select id="qN">${[10,25,100,500].map(n=>`<option ${n===QC.n?'selected':''}>${n}</option>`).join('')}</select></div></div>
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn pri" data-api="run">Run query</button><button class="btn" data-api="url">Copy request URL</button>
   ${[['Critical (80+)',"RISK_SCORE >= 80",'1'],['Severe oil leaks',"OIL_LEAK = 'Severe'",'2'],['Immediate shutdown',"SHUTDOWN_ = 'Immediate'",'2'],['Nizwah',"DISTRICT = 'Nizwah'",'1']].map(([l,w,ly])=>`<button class="btn" data-qp="${esc(w)}" data-ql="${ly}">${l}</button>`).join('')}</div>
   <div id="qOut" style="margin-top:14px"><p class="note">Write a where clause (SQL) and run it against the live service.</p></div></div>
  <div class="grid two" style="margin-top:16px"><div class="card"><h3>Your endpoints</h3>
  ${apis.length?apis.map((x,i)=>`<div class="row"><span class="dot" style="background:${x.last?.st==='ok'?'var(--ok)':x.last?.st==='err'?'var(--err)':'var(--off)'}"></span><div style="min-width:0"><b>${esc(x.name)}</b><div class="note" style="word-break:break-all">${esc(x.method)} ${esc(x.url)}</div>${x.last?`<div class="note">${esc(x.last.m)} · ${x.last.ms} ms</div>`:''}</div><small style="display:flex;gap:6px"><button class="btn" data-apitest="${i}">Test</button><button class="btn" data-delapi="${i}">Remove</button></small></div>`).join(''):'<p class="note">No endpoints yet. Add a REST endpoint to test it from here.</p>'}</div>
  <form class="card f" id="apiForm"><h3>Add endpoint</h3><label for="an">Name</label><input id="an" required placeholder="e.g. Weather API"><label for="au">URL</label><input id="au" required type="url" placeholder="https://"><label for="am">Method</label><select id="am"><option>GET</option><option>POST</option></select><p class="note">Keys and passwords do not belong here. Put them on a server (see server/ in the repository).</p><div style="margin-top:10px"><button class="btn pri">Add endpoint</button></div></form></div>`;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-api],[data-qp],[data-apitest]');if(!b)return;
  if(b.dataset.api==='check')runChecks();
  if(b.dataset.api==='run'){QC={layer:$('qL').value,where:$('qW').value,fields:$('qF').value,n:+$('qN').value};runQuery()}
  if(b.dataset.api==='url'){QC={layer:$('qL').value,where:$('qW').value,fields:$('qF').value,n:+$('qN').value};navigator.clipboard.writeText(qUrl()).then(()=>{b.textContent='Copied'},()=>{b.textContent='Copy not allowed'})}
  if(b.dataset.qp){$('qW').value=b.dataset.qp;$('qL').value=b.dataset.ql;$('qF').value='*';QC={layer:b.dataset.ql,where:b.dataset.qp,fields:'*',n:+$('qN').value};runQuery()}
  if(b.dataset.apitest!==undefined)testEndpoint(+b.dataset.apitest,b);
});

// Make.com scenario, drawn like the Make editor. "Run demo" animates one run using the latest real inspection.
const MK_STEPS=[
 {n:2,app:'Survey123',op:'Watch survey',col:'#2e8b3e',icon:'form',trig:true,out:i=>`New submission: ${txLabel(i)} · ${i.tx.dist} · ${fmtD(i.INSP_DATE)}`},
 {n:3,app:'Survey123',op:'Create report',col:'#2e8b3e',icon:'doc',out:i=>`Report generated from the "Transformer Inspection Report" template (Health Index ${i.HEALTH_IDX}, Risk Score ${i.RISK_SCORE})`},
 {n:4,app:'HTTP',op:'Download a file',col:'#1a73e8',icon:'globe',out:()=>`PDF report downloaded`},
 {n:5,app:'Gmail',op:'Send an email',col:'#e5484d',icon:'mail',out:i=>`Report emailed to the inspector's address recorded in Survey123`}
];
const MKI={form:'<rect x="7" y="4" width="14" height="20" rx="2"/><path d="M10 10h8M10 14h8M10 18h5"/>',doc:'<path d="M8 4h9l4 4v16H8z"/><path d="M16 4v5h5M11 15l2 2 4-4"/>',globe:'<circle cx="14" cy="14" r="9"/><path d="M5 14h18M14 5c-4 5-4 13 0 18M14 5c4 5 4 13 0 18"/>',mail:'<rect x="5" y="8" width="18" height="13" rx="2"/><path d="M5 9l9 7 9-7"/>'};
function makeFlow(){
  const a=appsIn('api')[0];
  return `<div class="card"><div class="wshead" style="margin:0 0 10px"><div><h3 style="margin:0">Automated reporting · Make.com</h3><div class="note">Scenario "Integration Survey123" · runs immediately as data arrives</div></div><div class="sp"><button class="btn pri" data-mk="run">Run demo</button>${a?`<a class="btn" href="${esc(a.url)}" target="_blank" rel="noopener">${ic('ext')}Open in Make.com</a>`:''}</div></div>
  <div class="mkc"><div class="mkrow">${MK_STEPS.map((st,k)=>`${k?`<div class="mkl" id="mkl${k}"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><b></b></div>`:''}<div class="mkm" id="mkm${k}"><div class="mkb" style="--c:${st.col}"><svg viewBox="0 0 28 28">${MKI[st.icon]}</svg>${st.trig?'<span class="mkt">⚡</span>':''}<span class="mkok">✓</span></div><div class="mkn">${esc(st.app)} <span>${st.n}</span></div><div class="mko">${esc(st.op)}</div></div>`).join('')}</div></div>
  <div id="mklog" class="mklog"><p class="note">Run demo plays one run of the scenario using the latest inspection in ArcGIS. It does not send an email: the real scenario runs only on Make.com.</p></div></div>`;
}
let MKRUN=false;
async function mkRun(){
  if(MKRUN)return;MKRUN=true;const D=await ensureData();const i=D.ins[0];const log=$('mklog');if(!log){MKRUN=false;return}
  log.innerHTML='';document.querySelectorAll('.mkm').forEach(m=>m.classList.remove('done','act'));document.querySelectorAll('.mkl').forEach(l=>l.classList.remove('flow'));
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  for(let k=0;k<MK_STEPS.length;k++){
    if(!$('mklog'))break;
    if(k){$('mkl'+k).classList.add('flow');await wait(900)}
    const m=$('mkm'+k);m.classList.add('act');await wait(700);m.classList.remove('act');m.classList.add('done');
    log.insertAdjacentHTML('beforeend',`<div class="row"><span class="num" style="background:${MK_STEPS[k].col};color:#fff">${MK_STEPS[k].n}</span><div><b>${esc(MK_STEPS[k].app)} · ${esc(MK_STEPS[k].op)}</b><div class="note">${esc(MK_STEPS[k].out(i))}</div></div><small>${new Date().toLocaleTimeString('en-GB')}</small></div>`);
  }
  if($('mklog'))log.insertAdjacentHTML('beforeend','<p class="note" style="margin-top:8px">Demo complete. In the live scenario these four steps run automatically after every Survey123 submission.</p>');
  MKRUN=false;
}
document.addEventListener('click',e=>{if(e.target.closest('[data-mk]'))mkRun()});
