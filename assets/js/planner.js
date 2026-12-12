// STIS Unified Operations Portal · Inspection Planner: picks the transformers that need a visit and orders the shortest route.
let PL={min:50,max:10,start:'Nizwah',incl:false};
const START_FALLBACK={Nizwah:[57.64,23.09],Sumail:[57.86,23.15],Rustaq:[57.59,23.19],Izki:[57.82,23.09],Nakhl:[57.76,23.17]};
const hav=(a,b)=>{const R=6371,r=Math.PI/180,dl=(b[1]-a[1])*r,dn=(b[0]-a[0])*r,h=Math.sin(dl/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
function startPoint(D,name){
  const p=D.tx.filter(t=>t.dist===name);
  if(D.live&&p.length)return [p.reduce((s,t)=>s+t.x,0)/p.length,p.reduce((s,t)=>s+t.y,0)/p.length];
  return START_FALLBACK[name]||START_FALLBACK.Nizwah;
}
function planRoute(D){
  let c=Object.values(D.latest).filter(i=>(i.RISK_SCORE??0)>=PL.min||(PL.incl&&i.SHUTDOWN_==='Immediate')).sort((a,b)=>(b.RISK_SCORE||0)-(a.RISK_SCORE||0)).slice(0,PL.max)
    .map(i=>({i,pt:[D.tx.find(t=>t.gid===i.TX_GUID)?.x,D.tx.find(t=>t.gid===i.TX_GUID)?.y]})).filter(s=>s.pt[0]!=null);
  const st=startPoint(D,PL.start);if(!c.length)return {st,stops:[],km:0};
  // nearest neighbour, then 2-opt
  let order=[],left=[...c],cur=st;
  while(left.length){let k=0,bd=1e9;left.forEach((s,j)=>{const d=hav(cur,s.pt);if(d<bd){bd=d;k=j}});cur=left[k].pt;order.push(left.splice(k,1)[0])}
  const pts=()=>[st,...order.map(s=>s.pt)];
  const len=p=>p.slice(1).reduce((s,q,j)=>s+hav(p[j],q),0);
  let improved=true,guard=0;
  while(improved&&guard++<200){improved=false;for(let a=0;a<order.length-1;a++)for(let b=a+1;b<order.length;b++){const n=[...order.slice(0,a),...order.slice(a,b+1).reverse(),...order.slice(b+1)];if(len([st,...n.map(s=>s.pt)])+1e-9<len(pts())){order=n;improved=true}}}
  let cum=0;const p=pts();order.forEach((s,j)=>{s.leg=hav(p[j],s.pt);cum+=s.leg;s.cum=cum});
  return {st,stops:order,km:cum};
}
function gmapsLink(r){const p=[r.st,...r.stops.map(s=>s.pt)].slice(0,10);return 'https://www.google.com/maps/dir/'+p.map(q=>`${q[1].toFixed(5)},${q[0].toFixed(5)}`).join('/')}
function planSVG(D,r){
  const all=[r.st,...r.stops.map(s=>s.pt)],xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);
  const x0=Math.min(...xs)-.01,x1=Math.max(...xs)+.01,y0=Math.min(...ys)-.01,y1=Math.max(...ys)+.01,k=Math.cos(23.1*Math.PI/180),W=1000,pad=40,sc=(W-2*pad)/Math.max((x1-x0)*k,(y1-y0)*1.6),H=Math.round((y1-y0)*sc+2*pad);
  const P=p=>[(pad+(p[0]-x0)*k*sc).toFixed(1),(pad+(y1-p[1])*sc).toFixed(1)];
  const bg=D.tx.filter(t=>t.x>=x0&&t.x<=x1&&t.y>=y0&&t.y<=y1).map(t=>{const [a,b]=P([t.x,t.y]);return `<circle cx="${a}" cy="${b}" r="3" class="tp"/>`}).join('');
  const line=`<polyline points="${all.map(p=>P(p).join(',')).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="3" stroke-dasharray="8 6"/>`;
  const [sx,sy]=P(r.st);
  return `<svg viewBox="0 0 ${W} ${H}" class="rmap" role="img" aria-label="Planned inspection route">${bg}${line}<rect x="${sx-9}" y="${sy-9}" width="18" height="18" rx="3" fill="var(--ink)"/>${r.stops.map((s,j)=>{const [a,b]=P(s.pt);return `<g data-goto="${esc(s.i.TX_GUID)}" style="cursor:pointer"><circle cx="${a}" cy="${b}" r="14" fill="${(band(s.i.RISK_SCORE)||BANDS[0])[3]}" stroke="#0b1424" stroke-width="2"/><text x="${a}" y="${+b+5}" text-anchor="middle" style="font:700 14px Inter;fill:#fff">${j+1}</text></g>`}).join('')}</svg>`;
}
let PV=null;
function plannerView(){
  if(!DATA){loadData().then(()=>{if(location.hash.slice(1)==='planner')route()});return `<h1>Inspection Planner</h1><div class="card note">Loading transformer data…</div>`}
  const D=DATA,r=planRoute(D);
  return `<h1>Inspection Planner</h1><p class="lead">Selects the transformers that need a visit, then orders them into the shortest route from your starting area.</p>
  <div class="card f exf"><div><label for="plMin">Minimum Risk Score: <b id="plMinV">${PL.min}</b></label><input id="plMin" type="range" min="0" max="100" step="5" value="${PL.min}"></div>
  <div><label for="plMax">Maximum stops</label><select id="plMax">${[5,8,10,15,20].map(n=>`<option ${n===PL.max?'selected':''}>${n}</option>`).join('')}</select></div>
  <div><label for="plStart">Start from</label><select id="plStart">${Object.keys(START_FALLBACK).map(n=>`<option ${n===PL.start?'selected':''}>${n}</option>`).join('')}</select></div>
  <div><label for="plIncl" style="margin-top:12px"><input type="checkbox" id="plIncl" ${PL.incl?'checked':''} style="width:auto;min-height:0;margin-right:8px">Always include immediate-shutdown cases</label></div></div>
  <div class="grid two" style="margin-top:16px">
   <div class="card"><h3>Route map</h3>${r.stops.length?(PREVIEW?planSVG(D,r):'<div id="pmap" class="amap"></div>'):'<p class="note">No transformers match. Lower the minimum Risk Score.</p>'}
   <p class="note" style="margin:10px 0 0">Distances are straight-line between stops; road distance is longer.</p></div>
   <div class="card"><h3>Visit order · ${r.stops.length} stops · ${r.km.toFixed(1)} km</h3>
   ${r.stops.map((s,j)=>`<div class="row" data-goto="${esc(s.i.TX_GUID)}" style="cursor:pointer"><span class="num">${j+1}</span><div><b>${esc(s.i.tx.fac||'—')}</b> <span class="note">${s.i.tx.nedc?'ZONE2_'+esc(s.i.tx.nedc):''} · ${esc(s.i.tx.dist)}</span><div class="note">${esc(s.i.ACTION_REQ||'')}${s.i.SHUTDOWN_==='Immediate'?' · immediate shutdown':''}</div></div><small>${tag(s.i.RISK_SCORE,(band(s.i.RISK_SCORE)||BANDS[0])[3])} +${s.leg.toFixed(1)} km</small></div>`).join('')}
   ${r.stops.length?`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><a class="btn pri" href="${gmapsLink(r)}" target="_blank" rel="noopener">${ic('ext')}Open route in Google Maps</a><button class="btn" data-pl="copy">Copy visit list</button></div>${r.stops.length>9?'<p class="note">Google Maps shows the start and the first 9 stops.</p>':''}`:''}</div>
  </div>`;
}
function initPlanMap(){
  const el=$('pmap');if(!el||PREVIEW)return;
  const r=planRoute(DATA);
  loadSDK().then(()=>window.require(['esri/Map','esri/views/MapView','esri/Graphic','esri/layers/GraphicsLayer','esri/layers/TileLayer','esri/Basemap'],(Map,MapView,Graphic,GraphicsLayer,TileLayer,Basemap)=>{
    if(!$('pmap'))return;
    const dark=(document.documentElement.dataset.theme||'dark')==='dark';
    const g=new GraphicsLayer();
    const path=[r.st,...r.stops.map(s=>s.pt)];
    g.add(new Graphic({geometry:{type:'polyline',paths:[path]},symbol:{type:'simple-line',color:'#3b82f6',width:3,style:'short-dash'}}));
    g.add(new Graphic({geometry:{type:'point',longitude:r.st[0],latitude:r.st[1]},symbol:{type:'simple-marker',style:'square',color:dark?'#e6ecf5':'#121826',size:14}}));
    r.stops.forEach((s,j)=>{const geo={type:'point',longitude:s.pt[0],latitude:s.pt[1]};
      g.add(new Graphic({geometry:geo,symbol:{type:'simple-marker',color:(band(s.i.RISK_SCORE)||BANDS[0])[3],size:24,outline:{color:'#0b1424',width:2}},attributes:{gid:s.i.TX_GUID},popupTemplate:{title:`${j+1}. ${s.i.tx.fac} ${s.i.tx.nedc?'· ZONE2_'+s.i.tx.nedc:''}`,content:`Risk Score ${s.i.RISK_SCORE} · ${s.i.ACTION_REQ||''}`}}));
      g.add(new Graphic({geometry:geo,symbol:{type:'text',text:String(j+1),color:'#fff',font:{size:11,weight:'bold'},yoffset:-4}}))});
    const view=new MapView({container:'pmap',map:new Map({basemap:new Basemap({baseLayers:[new TileLayer({url:`https://services.arcgisonline.com/arcgis/rest/services/Canvas/World_${dark?'Dark':'Light'}_Gray_Base/MapServer`})]}),layers:[g]}),center:r.st,zoom:11});
    view.when(()=>view.goTo(g.graphics.toArray(),{animate:false}).catch(()=>{}));
    PV=view;
  })).catch(()=>{el.outerHTML=planSVG(DATA,r)});
}
function plCopy(btn){const r=planRoute(DATA);const t=`STIS inspection route · start ${PL.start} · ${r.km.toFixed(1)} km straight-line\n`+r.stops.map((s,j)=>`${j+1}. ${s.i.tx.fac} ${s.i.tx.nedc?'ZONE2_'+s.i.tx.nedc:''} (${s.i.tx.dist}) · Risk ${s.i.RISK_SCORE} · ${s.i.ACTION_REQ||''} · ${s.pt[1].toFixed(5)},${s.pt[0].toFixed(5)}`).join('\n')+`\n${gmapsLink(r)}`;
  navigator.clipboard.writeText(t).then(()=>{btn.textContent='Copied'},()=>{btn.textContent='Copy not allowed'})}
document.addEventListener('input',e=>{if(e.target.id==='plMin'){$('plMinV').textContent=e.target.value}});
document.addEventListener('change',e=>{const m={plMin:'min',plMax:'max',plStart:'start',plIncl:'incl'}[e.target.id];if(!m)return;PL[m]=m==='incl'?e.target.checked:m==='start'?e.target.value:+e.target.value;route()});
