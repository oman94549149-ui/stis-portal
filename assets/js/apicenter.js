// STIS Unified Operations Portal · API Center: live service checks, a query console for the feature service, and custom endpoints.
const CHECKS=[
 {id:'fs',name:'Transformer feature service',desc:'ArcGIS Online · layers TX and Inspections',run:async()=>{const [a,b]=await Promise.all([1,2].map(l=>fetch(`${FS}/${l}/query?where=1%3D1&returnCountOnly=true&f=json`).then(r=>r.json())));if(a.error||b.error)throw new Error((a.error||b.error).message);return `${a.count} transformers · ${b.count} inspections`}},
 {id:'wm',name:'NEDC web map',desc:'ArcGIS Online item 9bc3…0d89',run:async()=>{const j=await fetch('https://medco.maps.arcgis.com/sharing/rest/content/items/9bc3acdee8184f3483bb3d3a19b00d89?f=json').then(r=>r.json());if(j.error)throw new Error(j.error.message);return `${j.title} · ${j.access}`}},
 {id:'s123',name:'Survey123 form',desc:'survey123.arcgis.com',run:async()=>{await fetch('https://survey123.arcgis.com/share/637eb3dff56e498eb54ec2251a1b453f',{mode:'no-cors'});return 'Reachable'}},
 {id:'exb',name:'Experience Builder app',desc:'experience.arcgis.com',run:async()=>{await fetch('https://experience.arcgis.com/experience/e9bd0cde9bc14365918cc37f9346f064',{mode:'no-cors'});return 'Reachable'}},
 {id:'nedcai',name:'NEDC AI GIS Assistant',desc:'nedc-gis-ai-assistant.onrender.com',run:async()=>{await fetch('https://nedc-gis-ai-assistant.onrender.com/health',{mode:'no-cors'});return 'Reachable (server may take up to a minute to wake)'}},
 {id:'llm',name:'AI model for STIS Assistant',desc:'Groq, Gemini or the portal server',run:async()=>{const c=aiCfg();if(!c.provider||c.provider==='none')throw new Error('Not configured: add a key in AI Agent → AI settings');await llmPing(c);return `${AI_PROVIDERS[c.provider].name} · ${c.model}`}}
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
   <div class="card"><h3>Automation</h3>${appsIn('api').map(a=>`<div class="row"><span class="dot" style="background:var(--off)"></span><div><b>${esc(a.name)}</b><div class="note">${esc(a.desc)}</div><div class="note">Runs on Make.com whenever a Survey123 inspection is submitted. Make.com does not let other sites check its scenarios.</div></div><small><a class="btn" href="${esc(a.url)}" target="_blank" rel="noopener">Open</a></small></div>`).join('')}
   <h3 style="margin-top:18px">Data source</h3><p class="note" style="word-break:break-all;margin:0">${esc(FS)}</p></div>
  </div>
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
