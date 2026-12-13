// STIS Unified Operations Portal · Live transformer and inspection data from the public ArcGIS Online feature service.
// ---- Live data: NEDC_Transformer_Inspection_System (ArcGIS Online, public) ----
const FS='https://services9.arcgis.com/hS9AefXbjCCacn5Q/arcgis/rest/services/NEDC_Transformer_Inspection_System/FeatureServer';
const BANDS=[['Low',0,25,'#2fa865'],['Medium',25,50,'#d4a017'],['High',50,75,'#ec7a2f'],['Critical',75,101,'#e5484d']];
const band=r=>r==null?null:BANDS.find(b=>r<=b[2]&&(r>b[1]||b[1]===0))||BANDS[3];
let DATA=null,LOADING=false,SELG=null;
async function fsq(layer,fields,geom){let out=[],off=0;for(;;){const u=`${FS}/${layer}/query?where=1%3D1&outFields=${fields}&returnGeometry=${geom}&outSR=4326&resultOffset=${off}&resultRecordCount=1000&f=json`;const j=await fetch(u).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()});if(j.error)throw new Error(j.error.message);out=out.concat(j.features);if(!j.exceededTransferLimit)break;off+=j.features.length}return out}
function shape(tx,ins,live,at){
  const byG={};tx.forEach(t=>byG[t.gid]=t);
  const I=ins.map(i=>({...i,tx:byG[i.TX_GUID]||{fac:'Unknown',nedc:'',manu:'',dist:''}})).sort((a,b)=>b.INSP_DATE-a.INSP_DATE);
  const latest={};I.forEach(i=>{if(!latest[i.TX_GUID])latest[i.TX_GUID]=i});
  const dc={};tx.forEach(t=>{if(t.dist)dc[t.dist]=(dc[t.dist]||0)+1});
  return {live,at,tx,ins:I,latest,dc};
}
async function loadData(force){
  if(LOADING)return;LOADING=true;
  try{
    if(PREVIEW&&!force)throw new Error('preview');
    const [t,i]=await Promise.all([fsq(1,'FACILITYID,NEDC_ID,MANUFACTUR,DISTRICT,GOVERNORAT,RATEDKVA,ASSET_AGE,GlobalID_1',true),fsq(2,'TX_GUID,INSP_DATE,INSPECTOR,INSP_TYPE,OVERALL,OP_STATUS,OIL_LEAK,OIL_LEVEL,CORROSION,BUSHING,CABLE_COND,EARTHING,HEAT_SIGN,FOUNDATION,FENCE_COND,WARNING_SIGN,WATER_EVID,DRAINAGE,ACTION_REQ,PRIORITY,HEALTH_IDX,RISK_SCORE,SHUTDOWN_',false)]);
    const tx=t.filter(f=>f.geometry).map(f=>({x:f.geometry.x,y:f.geometry.y,fac:(f.attributes.FACILITYID||'').trim(),nedc:(f.attributes.NEDC_ID||'').trim().replace(/^ZONE2_/i,''),manu:f.attributes.MANUFACTUR||'',dist:f.attributes.DISTRICT||'',gov:f.attributes.GOVERNORAT||'',kva:f.attributes.RATEDKVA,age:f.attributes.ASSET_AGE,gid:f.attributes.GlobalID_1}));
    DATA=shape(tx,i.map(f=>f.attributes),true,Date.now());
  }catch(e){
    const ins=Object.entries(SNAP.tx).map(([g,v])=>({gid:g,fac:v[0],nedc:v[1],manu:v[2],dist:v[3],x:v[4],y:v[5]}));
    const used=new Set();
    // the inspected transformers are also in pts: drop one matching point for each
    const tx=SNAP.pts.split(' ').map(p=>{const [a,b]=p.split(',');return {x:57.5+a/1000,y:23+b/1000}}).filter(p=>{const k=ins.findIndex((t,j)=>!used.has(j)&&Math.abs(t.x-p.x)<0.0011&&Math.abs(t.y-p.y)<0.0011);if(k<0)return true;used.add(k);return false}).concat(ins);
    const d=shape(tx,SNAP.ins.map(r=>Object.fromEntries(SNAP.cols.map((c,k)=>[c,r[k]]))),false,Date.parse(SNAP.at));
    d.dc=SNAP.dc;d.total=399;d.err=e.message;DATA=d;
  }
  LOADING=false;if((location.hash.slice(1)||'overview')==='overview')route();
}
function txLabel(i){const t=i.tx;return `${t.fac||'—'}${t.nedc?' (ZONE2_'+t.nedc+')':''}`}
async function ensureData(){if(!DATA)loadData();for(let k=0;!DATA&&k<200;k++)await new Promise(r=>setTimeout(r,100));return DATA}
const fmtD=ms=>new Date(ms).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});
const fmtT=ms=>new Date(ms).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
const tag=(v,c)=>`<span class="tg" style="--c:${c}">${esc(v??'—')}</span>`;
const PC={Low:'#2fa865',Medium:'#d4a017',High:'#ec7a2f',Critical:'#e5484d'};
const CC={Excellent:'#2fa865',Good:'#5bbf7a',Fair:'#d4a017',Poor:'#ec7a2f',Critical:'#e5484d'};
const bars=(rows,tot)=>rows.map(([l,v,c])=>`<div class="bar"><span>${esc(l)}</span><div><i style="width:${tot?Math.max(v?3:0,v/tot*100):0}%;background:${c}"></i></div><b>${v}</b></div>`).join('');

function mapSVG(D){
  const pts=D.tx,xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),k=Math.cos(23.1*Math.PI/180);
  const W=1000,pad=30,sc=(W-2*pad)/((x1-x0)*k),H=Math.round((y1-y0)*sc+2*pad);
  const P=p=>[pad+(p.x-x0)*k*sc,pad+(y1-p.y)*sc];
  let s=pts.filter(p=>!D.latest[p.gid]).map(p=>{const [a,b]=P(p);return `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="3.2" class="tp"/>`}).join('');
  const insp=pts.filter(p=>D.latest[p.gid]).sort((a,b)=>(D.latest[a.gid].RISK_SCORE||0)-(D.latest[b.gid].RISK_SCORE||0));
  s+=insp.map(p=>{const [a,b]=P(p);const i=D.latest[p.gid];const bd=band(i.RISK_SCORE)||BANDS[0];return `<g class="ip${SELG===p.gid?' sel':''}${(i.RISK_SCORE??0)>=80?' crit':''}" data-g="${p.gid}" tabindex="0" role="button" aria-label="${esc(p.fac)} risk ${i.RISK_SCORE}">${(i.RISK_SCORE??0)>=80?`<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="8" class="ring"/>`:''}<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${SELG===p.gid?13:8}" fill="${bd[3]}"/><title>${esc(p.fac)} ${esc(p.nedc)} · Risk ${i.RISK_SCORE} (${bd[0]})</title></g>`}).join('');
  // district labels at centroids
  const g={};pts.forEach(p=>{if(!p.dist)return;(g[p.dist]=g[p.dist]||[]).push(P(p))});
  const LBL=D.live&&Object.keys(g).length?Object.entries(g).map(([n,a])=>[n,a.reduce((s,p)=>s+p[0],0)/a.length,a.reduce((s,p)=>s+p[1],0)/a.length]):[['Rustaq',P({x:57.59,y:23.205})],['Nizwah',P({x:57.64,y:23.05})],['Izki',P({x:57.82,y:23.055})],['Sumail',P({x:57.87,y:23.21})],['Nakhl',P({x:57.75,y:23.215})]].map(([n,[a,b]])=>[n,a,b]);
  s+=LBL.map(([n,a,b])=>`<text x="${a.toFixed(0)}" y="${b.toFixed(0)}" class="dl">${esc(n)}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="rmap" role="img" aria-label="Map of ${pts.length} transformers, inspected ones coloured by Risk Score">${s}</svg>`;
}
function detail(D){
  const i=D.latest[SELG];if(!i)return `<p class="note">Select a coloured transformer on the map or in the table to see its latest inspection.</p>`;
  const t=i.tx,bd=band(i.RISK_SCORE)||BANDS[0];
  const f=[['Overall condition',i.OVERALL,CC[i.OVERALL]],['Oil leakage',i.OIL_LEAK],['Oil level',i.OIL_LEVEL],['Corrosion',i.CORROSION],['Bushings',i.BUSHING],['Cables',i.CABLE_COND],['Heat signs',i.HEAT_SIGN],['Shutdown',i.SHUTDOWN_]];
  return `<div class="dt"><div><div class="note">${esc(t.dist)} · ${esc(t.manu)}</div><h3 style="margin:2px 0 0;font-size:20px">${esc(t.fac||'Transformer')} <span class="note" style="font-size:14px">${t.nedc?'ZONE2_'+esc(t.nedc):''}</span></h3></div>
   <div class="hr"><div><b style="color:#5bbf7a">${i.HEALTH_IDX??'—'}</b><span>Health Index</span></div><div><b style="color:${bd[3]}">${i.RISK_SCORE??'—'}</b><span>Risk · ${bd[0]}</span></div></div></div>
   <div class="fg">${f.map(([l,v,c])=>`<div><span>${l}</span>${tag(v,c||'var(--mute)')}</div>`).join('')}</div>
   ${D.live?`<div style="margin:4px 0 10px"><button class="btn pri" data-inspect="${esc(SELG)}">Start inspection</button> <span class="note">Opens Survey123 within ${GEOFENCE_M} m of the transformer</span></div>`:''}
   ${(()=>{const h=D.ins.filter(x=>x.TX_GUID===SELG);return `<div class="note" style="margin:6px 0">Inspection history (1:M) · ${h.length} record${h.length===1?'':'s'}: ${h.map(x=>`${fmtD(x.INSP_DATE)} HI ${x.HEALTH_IDX??'—'}`).join(' → ')} · <a href="#health" data-hiopen="${esc(String(i.INSP_DATE)+i.TX_GUID)}">Explain this Health Index</a></div>`})()}
   <div class="row" style="border:0"><b>${esc(i.ACTION_REQ||'—')}</b>${tag(i.PRIORITY,PC[i.PRIORITY]||'var(--mute)')}<small>${esc(i.INSP_TYPE)} · ${esc(i.INSPECTOR)} · ${fmtD(i.INSP_DATE)}</small></div>`;
}
function liveBlock(){
  if(!DATA){loadData();return `<div class="card" style="margin-bottom:16px"><span class="note">Loading transformer data from ArcGIS Online…</span></div>`}
  const D=DATA,L=Object.values(D.latest),n=D.total||D.tx.length,avg=k=>{const v=D.ins.map(i=>i[k]).filter(x=>x!=null);return v.length?(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1):'—'};
  const inspected=Object.keys(D.latest).length,crit=L.filter(i=>(i.RISK_SCORE??0)>75).length,shut=L.filter(i=>i.SHUTDOWN_==='Immediate').length;
  if(!SELG){const top=[...L].sort((a,b)=>(b.RISK_SCORE||0)-(a.RISK_SCORE||0))[0];SELG=top?.TX_GUID}
  const bandRows=BANDS.map(b=>[b[0]+` (${b[1]===0?0:b[1]+1}–${b[2]>100?100:b[2]})`,L.filter(i=>band(i.RISK_SCORE)===b).length,b[3]]);
  const cond=['Excellent','Good','Fair','Poor','Critical'].map(c=>[c,L.filter(i=>i.OVERALL===c).length,CC[c]]);
  const man={};L.forEach(i=>{const m=i.tx.manu||'Unknown';(man[m]=man[m]||[]).push(i.RISK_SCORE||0)});
  const manRows=Object.entries(man).map(([m,a])=>[m,+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1)]).sort((a,b)=>b[1]-a[1]).map(([m,v])=>[m,v,(band(v)||BANDS[0])[3]]);
  const distRows=Object.entries(D.dc).sort((a,b)=>b[1]-a[1]).map(([d,c])=>[d,c,'var(--acc)']);
  const top=[...L].sort((a,b)=>(b.RISK_SCORE||0)-(a.RISK_SCORE||0)).slice(0,8);
  return `<div class="src">${D.live?`<span class="dot" style="background:var(--ok)"></span>Live · ArcGIS Online · refreshed ${fmtT(D.at)}`:`<span class="dot" style="background:var(--warn)"></span>Snapshot of ${fmtT(D.at)} · ${PREVIEW?'this preview cannot reach ArcGIS; the downloaded portal loads live data':'ArcGIS Online could not be reached, showing the last snapshot'}`}<button class="btn" id="refresh" style="height:34px;margin-left:auto">Refresh data</button></div>
  ${shut?`<div class="alert"><b>${shut} transformer${shut>1?'s need':' needs'} an immediate shutdown</b><span>${L.filter(i=>i.SHUTDOWN_==='Immediate').map(i=>esc(i.tx.fac+(i.tx.nedc?' ZONE2_'+i.tx.nedc:''))).join(' · ')}${(()=>{const o=L.filter(i=>(i.RISK_SCORE??0)>75&&i.SHUTDOWN_!=='Immediate');return o.length?`<small class="alnote">Shutdown is the inspector's decision in Survey123, separate from the Risk Score. Also Critical by risk but shutdown ${o.map(i=>`"${esc(i.SHUTDOWN_||'not set')}": ${esc(i.tx.fac+(i.tx.nedc?' ZONE2_'+i.tx.nedc:''))} (Risk ${i.RISK_SCORE})`).join(', ')}.</small>`:''})()}</span><a class="btn" href="#planner">Plan visits</a><a class="btn" href="#report">Executive report</a></div>`:''}
  <div class="grid k6">
   <div class="card kpi"><div class="v">${n}</div><div class="l">Transformers</div></div>
   <div class="card kpi"><div class="v">${D.ins.length}</div><div class="l">Inspections · ${inspected} assets</div></div>
   <div class="card kpi"><div class="v" style="color:#5bbf7a">${avg('HEALTH_IDX')}</div><div class="l">Average Health Index</div></div>
   <div class="card kpi"><div class="v" style="color:#ec7a2f">${avg('RISK_SCORE')}</div><div class="l">Average Risk Score</div></div>
   <div class="card kpi"><div class="v" style="color:#e5484d">${crit}</div><div class="l">Critical risk (76–100)</div></div>
   <div class="card kpi"><div class="v">${shut}</div><div class="l">Immediate shutdown</div></div>
  </div>
  <div class="grid two" style="margin-top:16px">
   <div class="card"><h3>Transformer risk map <span class="note" style="font-weight:400">· ${PREVIEW?'grey: not inspected · colour: latest Risk Score':'NEDC web map · Transformer Risk Category · red rings pulse on Critical'}</span></h3>${PREVIEW?mapSVG(D):'<div id="amap" class="amap"></div>'}<div class="lg" ${PREVIEW?'':'hidden'}>${BANDS.map(b=>`<span><i style="background:${b[3]}"></i>${b[0]}</span>`).join('')}<span><i class="tpk"></i>Not inspected</span><span><i style="background:none;border:2px solid #e5484d"></i>Pulsing: Risk Score 80 or above</span></div></div>
   <div class="card" id="detail">${detail(D)}</div>
  </div>
  <div class="grid three" style="margin-top:16px">
   <div class="card"><h3>Risk Score bands</h3>${bars(bandRows,inspected)}<p class="note" style="margin:10px 0 0">Risk Score = 100 − Health Index</p></div>
   <div class="card"><h3>Overall condition</h3>${bars(cond,inspected)}</div>
   <div class="card"><h3>Average risk by manufacturer</h3>${bars(manRows,100)}</div>
  </div>
  <div class="grid two" style="margin-top:16px">
   <div class="card scroll"><h3>Highest-risk transformers</h3><table class="stack"><thead><tr><th>Transformer</th><th>District</th><th>Risk</th><th>Priority</th><th>Action required</th><th>Inspected</th></tr></thead><tbody>
    ${top.map(i=>`<tr data-g="${i.TX_GUID}" class="tr${SELG===i.TX_GUID?' on':''}"><td><b>${esc(i.tx.fac||'—')}</b><div class="note">${i.tx.nedc?'ZONE2_'+esc(i.tx.nedc):''}</div></td><td>${esc(i.tx.dist)}</td><td>${tag(i.RISK_SCORE,(band(i.RISK_SCORE)||BANDS[0])[3])}</td><td>${tag(i.PRIORITY,PC[i.PRIORITY]||'var(--mute)')}</td><td>${esc(i.ACTION_REQ)}</td><td>${fmtD(i.INSP_DATE)}</td></tr>`).join('')}</tbody></table></div>
   <div class="card"><h3>Transformers by district</h3>${bars(distRows,Math.max(...distRows.map(r=>r[1])))}<h3 style="margin-top:20px">Latest inspections</h3>${D.ins.slice(0,4).map(i=>`<div class="row"><b>${esc(i.tx.fac||'—')}</b>${tag(i.INSP_TYPE,'var(--acc)')}<small>${esc(i.INSPECTOR)} · ${fmtD(i.INSP_DATE)}</small></div>`).join('')}</div>
  </div>
  <h2 style="font-size:18px;margin:34px 0 14px">Connected platforms</h2>`;
}
