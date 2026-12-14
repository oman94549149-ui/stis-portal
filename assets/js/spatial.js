// STIS Unified Operations Portal · Spatial Analysis: buffer impact around high-risk transformers,
// the uninspected transformers inside those buffers, and district statistics with risk-weighted centres.
let SA=store.get('portal.sa',{src:'crit',r:1000});
const SA_SRC=[['crit','Critical (Risk 76–100)',r=>r>75],['high','High and Critical (Risk above 50)',r=>r>50],['shut','Immediate shutdown',null]];
function saDist(a,b){const R=6371008.8,t=Math.PI/180,dl=(b.y-a.y)*t,dn=(b.x-a.x)*t,s=Math.sin(dl/2)**2+Math.cos(a.y*t)*Math.cos(b.y*t)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(s))}
const fmtM=m=>m<1000?Math.round(m)+' m':(m/1000).toFixed(2)+' km';
function saRun(D){
  const def=SA_SRC.find(s=>s[0]===SA.src)||SA_SRC[0];
  const src=D.tx.filter(t=>{const i=D.latest[t.gid];if(!i)return false;return def[2]?def[2](i.RISK_SCORE??-1):i.SHUTDOWN_==='Immediate'}).sort((a,b)=>D.latest[b.gid].RISK_SCORE-D.latest[a.gid].RISK_SCORE);
  const near=new Map();
  src.forEach(s=>{s.n=[];D.tx.forEach(t=>{if(t===s)return;const d=saDist(s,t);if(d<=SA.r){s.n.push([t,d]);const o=near.get(t);if(!o||d<o.d)near.set(t,{d,s})}})});
  const inside=[...near.entries()].filter(([t])=>!src.includes(t));
  const todo=inside.filter(([t])=>!D.latest[t.gid]).sort((a,b)=>a[1].d-b[1].d);
  let overlap=0;for(let i=0;i<src.length;i++)for(let j=i+1;j<src.length;j++)if(saDist(src[i],src[j])<2*SA.r)overlap++;
  return {src,inside,todo,overlap};
}
function saDistricts(D){
  const g={};D.tx.forEach(t=>{const k=t.dist||'Unknown';(g[k]=g[k]||[]).push(t)});
  return Object.entries(g).map(([n,a])=>{const ins=a.filter(t=>D.latest[t.gid]),rs=ins.map(t=>D.latest[t.gid].RISK_SCORE??0);
    const w=ins.reduce((s,t)=>s+(D.latest[t.gid].RISK_SCORE||0),0);
    const c={x:a.reduce((s,t)=>s+t.x,0)/a.length,y:a.reduce((s,t)=>s+t.y,0)/a.length};
    const rc=w?{x:ins.reduce((s,t)=>s+t.x*(D.latest[t.gid].RISK_SCORE||0),0)/w,y:ins.reduce((s,t)=>s+t.y*(D.latest[t.gid].RISK_SCORE||0),0)/w}:null;
    return {n,total:a.length,ins:ins.length,cov:a.length?ins.length/a.length*100:0,avg:rs.length?rs.reduce((s,v)=>s+v,0)/rs.length:null,crit:rs.filter(v=>v>75).length,c,rc,shift:rc?saDist(c,rc):null}}).sort((a,b)=>(b.avg??-1)-(a.avg??-1));
}
function saSVG(D,R){
  const pts=D.tx,xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),k=Math.cos(23.1*Math.PI/180);
  const W=1000,pad=30,sc=(W-2*pad)/((x1-x0)*k),H=Math.round((y1-y0)*sc+2*pad),P=p=>[pad+(p.x-x0)*k*sc,pad+(y1-p.y)*sc],rpx=SA.r/111320*sc;
  const inS=new Set(R.inside.map(([t])=>t));
  let s=R.src.map(p=>{const [a,b]=P(p);return `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${rpx.toFixed(1)}" fill="rgba(229,72,77,.14)" stroke="#e5484d" stroke-width="1.5" stroke-dasharray="5 4"/>`}).join('');
  s+=pts.filter(p=>!R.src.includes(p)).map(p=>{const [a,b]=P(p),i=D.latest[p.gid];const c=inS.has(p)?(i?'#d4a017':'#3b82f6'):(i?(band(i.RISK_SCORE)||BANDS[0])[3]:null);return c?`<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${inS.has(p)?5:4}" fill="${c}" opacity="${inS.has(p)?1:.55}"><title>${esc(p.fac)} ${p.nedc?'ZONE2_'+esc(p.nedc):''}</title></circle>`:`<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="3" class="tp"/>`}).join('');
  s+=R.src.map(p=>{const [a,b]=P(p);return `<g class="crit"><circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="8" class="ring"/></g><circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="8" fill="#e5484d" stroke="#0b1424" stroke-width="2"><title>${esc(p.fac)} ZONE2_${esc(p.nedc)} · Risk ${D.latest[p.gid].RISK_SCORE}</title></circle>`}).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="rmap" role="img" aria-label="Buffer analysis map">${s}</svg>`;
}
function spatialView(){
  if(!DATA){loadData().then(()=>{if(location.hash.slice(1)==='spatial')route()});return `<h1>Spatial Analysis</h1><div class="card note">Loading transformer data…</div>`}
  const D=DATA,R=saRun(D),DS=saDistricts(D),inspIn=R.inside.filter(([t])=>D.latest[t.gid]).length;
  return `<h1>Spatial Analysis</h1><p class="lead">Buffer analysis around high-risk transformers: which neighbouring transformers sit inside the risk zone, and which of them have never been inspected.</p>
  <div class="card f exf"><div><label for="saSrc">Risk source</label><select id="saSrc">${SA_SRC.map(([k,l])=>`<option value="${k}" ${k===SA.src?'selected':''}>${l}</option>`).join('')}</select></div>
   <div style="grid-column:span 2"><label for="saR">Buffer distance: <b id="saRV">${fmtM(SA.r)}</b></label><input id="saR" type="range" min="100" max="3000" step="100" value="${SA.r}" style="padding:0"></div></div>
  <div class="grid kpis sakp" style="margin-top:16px">
   <div class="card kpi"><div class="v" style="color:#e5484d">${R.src.length}</div><div class="l">Source transformers</div></div>
   <div class="card kpi"><div class="v">${R.inside.length}</div><div class="l">Transformers inside buffers</div></div>
   <div class="card kpi"><div class="v" style="color:#d4a017">${inspIn}</div><div class="l">Inside and inspected</div></div>
   <div class="card kpi"><div class="v" style="color:#3b82f6">${R.todo.length}</div><div class="l">Inside, never inspected</div></div>
   <div class="card kpi"><div class="v">${R.overlap}</div><div class="l">Overlapping buffer pairs</div></div></div>
  <div class="card" style="margin-top:16px"><h3>Buffer map <span class="note" style="font-weight:400">· red: source and ${fmtM(SA.r)} buffer · blue: inside, never inspected · amber: inside, inspected · red rings pulse on the risk sources</span></h3>${PREVIEW?saSVG(D,R):'<div id="samap" class="amap"></div>'}</div>
  <div class="grid two" style="margin-top:16px">
   <div class="card scroll" style="max-height:560px;overflow:auto"><h3>Inspect next · ${R.todo.length} uninspected transformer${R.todo.length===1?'':'s'} inside the buffers</h3>
    ${R.todo.length?`<table class="stack"><thead><tr><th>Transformer</th><th>District</th><th>Nearest risk source</th><th>Distance</th><th></th></tr></thead><tbody>${R.todo.slice(0,40).map(([t,o])=>`<tr><td><b>${esc(t.fac||'Transformer')}</b><div class="note">${t.nedc?'ZONE2_'+esc(t.nedc):t.y.toFixed(5)+', '+t.x.toFixed(5)}</div></td><td>${esc(t.dist||'—')}</td><td>${esc(o.s.fac)}${o.s.nedc?' ZONE2_'+esc(o.s.nedc):''} ${tag(D.latest[o.s.gid].RISK_SCORE,(band(D.latest[o.s.gid].RISK_SCORE)||BANDS[0])[3])}</td><td>${fmtM(o.d)}</td><td>${D.live&&t.gid?`<button class="btn" style="height:30px;font-size:12px" data-inspect="${esc(t.gid)}">Inspect</button>`:''}</td></tr>`).join('')}</tbody></table>${R.todo.length>40?`<p class="note">Showing the nearest 40.</p>`:''}`:`<p class="note">${D.live?'No uninspected transformers inside the buffers. Try a larger distance.':'Snapshot mode only holds the inspected transformers\' attributes. Uninspected neighbours are listed with live ArcGIS data.'}</p>`}</div>
   <div class="card scroll"><h3>Source transformers</h3><table class="stack"><thead><tr><th>Transformer</th><th>Risk</th><th>Inside buffer</th><th>Never inspected</th></tr></thead><tbody>${R.src.map(s=>`<tr class="tr" data-goto="${esc(s.gid)}"><td><b>${esc(s.fac)}</b><div class="note">${s.nedc?'ZONE2_'+esc(s.nedc)+' · ':''}${esc(s.dist)}</div></td><td>${tag(D.latest[s.gid].RISK_SCORE,(band(D.latest[s.gid].RISK_SCORE)||BANDS[0])[3])}</td><td>${s.n.length}</td><td>${s.n.filter(([t])=>!D.latest[t.gid]).length}</td></tr>`).join('')||'<tr><td colspan="4" class="note">No transformers match this source.</td></tr>'}</tbody></table></div>
  </div>
  <div class="card scroll" style="margin-top:16px"><h3>District analysis</h3><table class="stack"><thead><tr><th>District</th><th>Transformers</th><th>Inspected</th><th>Coverage</th><th>Avg Risk</th><th>Critical</th><th>Risk-weighted centre</th><th>Shift from centre</th></tr></thead><tbody>
   ${DS.map(d=>`<tr><td><b>${esc(d.n)}</b></td><td>${d.total}</td><td>${d.ins}</td><td><div class="bar" style="margin:0"><div><i style="width:${d.cov}%;background:#3b82f6"></i></div><b>${d.cov.toFixed(1)}%</b></div></td><td>${d.avg!=null?tag(d.avg.toFixed(1),(band(d.avg)||BANDS[0])[3]):'—'}</td><td>${d.crit}</td><td>${d.rc?`${d.rc.y.toFixed(5)}, ${d.rc.x.toFixed(5)}`:'<span class="note">No inspections</span>'}</td><td>${d.shift!=null?fmtM(d.shift):'—'}</td></tr>`).join('')}</tbody></table>
   <p class="note" style="margin-top:10px">Risk-weighted centre: the average position of a district's inspected transformers, weighted by Risk Score. Its distance from the district's plain centre shows which side of the district holds the risk.</p></div>`;
}
let SAV=null;
function initSpatialMap(){
  const el=$('samap');if(!el||PREVIEW)return;const D=DATA,R=saRun(D);
  loadSDK().then(()=>window.require(['esri/Map','esri/views/MapView','esri/Graphic','esri/layers/GraphicsLayer','esri/layers/TileLayer','esri/Basemap','esri/geometry/Circle','esri/widgets/Home','esri/widgets/Locate'],(EMap,MapView,Graphic,GraphicsLayer,TileLayer,Basemap,Circle,Home,Locate)=>{
    if(!$('samap'))return;
    const dark=(document.documentElement.dataset.theme||'dark')==='dark',g=new GraphicsLayer(),inS=new Map(R.inside);
    R.src.forEach(s=>g.add(new Graphic({geometry:new Circle({center:{type:'point',longitude:s.x,latitude:s.y},radius:SA.r,radiusUnit:'meters',geodesic:true,numberOfPoints:72}),symbol:{type:'simple-fill',color:[229,72,77,0.14],outline:{color:'#e5484d',width:1.5,style:'dash'}}})));
    D.tx.filter(t=>!R.src.includes(t)).forEach(t=>{const i=D.latest[t.gid],o=inS.get(t);const c=o?(i?'#d4a017':'#3b82f6'):(i?(band(i.RISK_SCORE)||BANDS[0])[3]:dark?'#5f6d85':'#8a94a6');
      g.add(new Graphic({geometry:{type:'point',longitude:t.x,latitude:t.y},symbol:{type:'simple-marker',color:c,size:o?9:6,outline:{color:'#0b1424',width:o?1.2:.6}},popupTemplate:{title:`${t.fac||'Transformer'} ${t.nedc?'· ZONE2_'+t.nedc:''}`,content:`${t.dist||''}${i?` · Risk ${i.RISK_SCORE}`:' · Not inspected'}${o?`<br>${fmtM(o.d)} from ${o.s.fac} ZONE2_${o.s.nedc}`:''}`}}))});
    R.src.forEach(s=>g.add(new Graphic({geometry:{type:'point',longitude:s.x,latitude:s.y},symbol:{type:'simple-marker',color:'#e5484d',size:14,outline:{color:'#0b1424',width:2}},popupTemplate:{title:`${s.fac} · ZONE2_${s.nedc}`,content:`Risk ${D.latest[s.gid].RISK_SCORE} · ${s.n.length} transformers within ${fmtM(SA.r)}, ${s.n.filter(([t])=>!D.latest[t.gid]).length} never inspected`}})));
    const pl=new GraphicsLayer(),rings=R.src.map(t=>{const r=new Graphic({geometry:{type:'point',longitude:t.x,latitude:t.y},symbol:{type:'simple-marker',color:[229,72,77,0.25],size:14,outline:{color:[229,72,77,0.9],width:2}}});pl.add(r);return r});
    const view=new MapView({container:'samap',map:new EMap({basemap:darkBasemap(TileLayer,Basemap,dark),layers:[g,pl]}),center:[57.72,23.13],zoom:10,constraints:{snapToZoom:false}});
    view.ui.add(new Home({view}),'top-left');view.ui.add(new Locate({view,scale:5000}),'top-left');
    if(rings.length&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const t0=performance.now();const tick=now=>{if(view.destroyed||!document.body.contains(view.container))return;const k=((now-t0)/1400)%1,a=0.9*(1-k);rings.forEach(r=>{r.symbol={type:'simple-marker',color:[229,72,77,0.22*(1-k)],size:14+k*30,outline:{color:[229,72,77,a],width:2.5}}});requestAnimationFrame(tick)};requestAnimationFrame(tick)}
    view.when(()=>view.goTo(R.src.length?g.graphics.toArray().slice(0,R.src.length):g.graphics.toArray(),{animate:false}).catch(()=>{}));SAV=view;
  })).catch(()=>{el.outerHTML=saSVG(D,R)});
}
document.addEventListener('input',e=>{if(e.target.id==='saR')$('saRV').textContent=fmtM(+e.target.value)});
document.addEventListener('change',e=>{if(e.target.id==='saR'){SA.r=+e.target.value}else if(e.target.id==='saSrc'){SA.src=e.target.value}else return;store.set('portal.sa',SA);route()});
