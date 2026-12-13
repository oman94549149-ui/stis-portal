// STIS Unified Operations Portal · Health Index Calculator.
// HI_FORMULA is the calculation published in the "NEDC Transformer Smart Inspection" Survey123 form (field HEALTH_IDX),
// read from the form definition on ArcGIS Online. Risk Score = 100 − Health Index (field RISK_SCORE).
const HI_FORMULA=[
 {k:'OVERALL',l:'Overall condition',g:'General',pts:{Excellent:20,Good:16,Fair:12,Poor:6,Critical:0},else:0},
 {k:'OIL_LEAK',l:'Oil leakage',g:'General',pts:{None:15,Minor:12,Moderate:6,Severe:0},else:0},
 {k:'OIL_LEVEL',l:'Oil level',g:'General',pts:{Normal:5,Low:2.5,'Very Low':0},else:0},
 {k:'CORROSION',l:'Corrosion',g:'Structure',pts:{None:10,Minor:8,Moderate:4,Severe:0},else:0},
 {k:'BUSHING',l:'Bushing condition',g:'Electrical',pts:{Good:10,Fair:7,Poor:3,Critical:0},else:0},
 {k:'CABLE_COND',l:'Cable condition',g:'Electrical',pts:{Good:10,Fair:7,Poor:3,Critical:0},else:0},
 {k:'EARTHING',l:'Earthing',g:'Electrical',pts:{Good:10,Fair:7,Poor:2,'Not Verified':5},else:5},
 {k:'HEAT_SIGN',l:'Heat signs',g:'Electrical',pts:{None:5,Minor:4,Moderate:2,Severe:0},else:0},
 {k:'FOUNDATION',l:'Foundation',g:'Structure',pts:{Good:5,Fair:3,Poor:1,Critical:0},else:0},
 {k:'FENCE_COND',l:'Fence',g:'Structure',pts:{Good:2.5,'Not Applicable':2.5,Damaged:1,Missing:0},else:0},
 {k:'WARNING_SIGN',l:'Warning sign',g:'Structure',pts:{Good:2.5,Damaged:1,Missing:0},else:0},
 {k:'WATER_EVID',l:'Water evidence',g:'Environment',pts:{None:3,Minor:2,Moderate:1,Severe:0},else:0},
 {k:'DRAINAGE',l:'Drainage',g:'Environment',pts:{Good:2,'Partially Blocked':1,Blocked:0,Absent:0},else:0}
];
const hiMax=c=>Math.max(...Object.values(c.pts));
function hiCalc(v){
  const parts=HI_FORMULA.map(c=>{const val=v[c.k];const got=val==null||val===''?c.else:(c.pts[val]??c.else);return {...c,val,got,max:hiMax(c),missing:val==null||val===''}});
  const hi=Math.round(parts.reduce((s,p)=>s+p.got,0)*10)/10;
  return {hi,risk:Math.round((100-hi)*10)/10,parts};
}
const wmCat=r=>r==null?'Not inspected':r<=24?'Low':r<=49?'Medium':r<=79?'High':'Critical'; // web map (Arcade) categories
let HIV=store.get('portal.hiv',null),HISRC=store.get('portal.hisrc','');
function hiBest(){const o={};HI_FORMULA.forEach(c=>{o[c.k]=Object.entries(c.pts).sort((a,b)=>b[1]-a[1])[0][0]});return o}
function hiView(){
  if(!DATA){loadData().then(()=>{if(location.hash.slice(1)==='health')route()});return `<h1>Health Index Calculator</h1><div class="card note">Loading inspection data…</div>`}
  const D=DATA;if(!HIV)HIV=hiBest();
  const R=hiCalc(HIV),b=band(R.risk)||BANDS[0],src=D.ins.find(i=>String(i.INSP_DATE)+i.TX_GUID===HISRC);
  const audit=D.ins.map(i=>{const c=hiCalc(i);return {i,c,ok:i.HEALTH_IDX!=null&&Math.abs(c.hi-i.HEALTH_IDX)<0.05}});
  const okN=audit.filter(a=>a.ok).length;
  const lost=R.parts.filter(p=>p.got<p.max).sort((a,b)=>(b.max-b.got)-(a.max-a.got));
  return `<h1>Health Index Calculator</h1><p class="lead">The exact Health Index formula from your Survey123 form: 13 inspection fields, 100 points in total. Risk Score = 100 − Health Index.</p>
  <div class="grid two">
   <div class="card f"><div class="wshead" style="margin:0 0 8px"><h3 style="margin:0">Inspection answers</h3><div class="sp"><button class="btn" data-hi="best">All best</button><button class="btn" data-hi="worst">All worst</button></div></div>
    <label for="hiSrc">Load a real inspection</label><select id="hiSrc"><option value="">Choose an inspection…</option>${D.ins.map(i=>`<option value="${esc(String(i.INSP_DATE)+i.TX_GUID)}" ${String(i.INSP_DATE)+i.TX_GUID===HISRC?'selected':''}>${esc(txLabel(i))} · ${fmtD(i.INSP_DATE)} · stored HI ${i.HEALTH_IDX??'—'}</option>`).join('')}</select>
    <div class="hig">${HI_FORMULA.map(c=>`<div><label for="hi_${c.k}">${esc(c.l)} <span class="note">· max ${hiMax(c)}</span></label><select id="hi_${c.k}" data-hik="${c.k}">${Object.entries(c.pts).map(([o,p])=>`<option value="${esc(o)}" ${HIV[c.k]===o?'selected':''}>${esc(o)} (${p})</option>`).join('')}<option value="" ${!HIV[c.k]?'selected':''}>Not answered (${c.else})</option></select></div>`).join('')}</div>
   </div>
   <div class="grid" style="align-content:start">
    <div class="card"><div class="hires"><div><span>Health Index</span><b style="color:#5bbf7a">${R.hi}</b></div><div><span>Risk Score</span><b style="color:${b[3]}">${R.risk}</b></div></div>
     <div class="hibands"><div><span class="note">StoryMap band</span>${tag(b[0],b[3])}</div><div><span class="note">Web map category</span>${tag(wmCat(R.risk),{Low:'#2fa865',Medium:'#d4a017',High:'#ec7a2f',Critical:'#e5484d'}[wmCat(R.risk)])}</div></div>
     ${src?`<p class="note" style="margin:10px 0 0">Loaded from ${esc(txLabel(src))}, ${fmtD(src.INSP_DATE)}. Stored in ArcGIS: HI ${src.HEALTH_IDX}. ${Math.abs(hiCalc(src).hi-src.HEALTH_IDX)<0.05?'<span style="color:var(--ok)">Matches the formula.</span>':'<span style="color:var(--err)">Does not match the formula (see the audit below).</span>'}</p>`:''}
    </div>
    <div class="card"><h3>Points by field</h3>${R.parts.map(p=>`<div class="bar" title="${esc(p.l)}: ${p.got} of ${p.max}"><span>${esc(p.l)}</span><div><i style="width:${p.got/20*100}%;background:${p.got===p.max?'#2fa865':p.got>=p.max/2?'#d4a017':'#e5484d'}"></i></div><b>${p.got}/${p.max}</b></div>`).join('')}</div>
    <div class="card"><h3>Where the points are lost</h3>${lost.length?lost.map(p=>`<div class="row"><b>${esc(p.l)}</b><span class="note">${p.missing?'not answered':esc(p.val)}</span><small style="color:var(--err)">−${Math.round((p.max-p.got)*10)/10}</small></div>`).join(''):'<p class="note">No points lost: Health Index 100.</p>'}</div>
   </div>
  </div>
  <div class="card scroll" style="margin-top:16px"><div class="wshead" style="margin:0 0 8px"><h3 style="margin:0">Formula audit · every inspection recalculated</h3><span class="tg" style="--c:${okN===audit.length?'var(--ok)':'var(--warn)'}">${okN} of ${audit.length} match</span></div>
   <table class="stack"><thead><tr><th>Transformer</th><th>Inspected</th><th>Stored HI</th><th>Recalculated</th><th>Result</th><th></th></tr></thead><tbody>
   ${audit.sort((a,b)=>a.ok-b.ok).map(a=>`<tr><td><b>${esc(txLabel(a.i))}</b></td><td>${fmtD(a.i.INSP_DATE)}</td><td>${a.i.HEALTH_IDX??'—'}</td><td>${a.c.hi}</td><td>${a.ok?tag('Match','#2fa865'):tag('Mismatch','#e5484d')+`<div class="note">${esc(a.c.parts.filter(p=>p.missing).map(p=>p.l+' is blank').join(', ')||'Answers changed after the index was calculated')}</div>`}</td><td><button class="btn" style="height:30px;font-size:12px" data-hiload="${esc(String(a.i.INSP_DATE)+a.i.TX_GUID)}">Open</button></td></tr>`).join('')}</tbody></table>
   <p class="note" style="margin-top:10px">A mismatch means the stored HEALTH_IDX no longer agrees with the answers in the same record, usually because a field was edited or cleared after submission.</p></div>
  <details class="card" style="margin-top:16px"><summary style="cursor:pointer;font-weight:600">Formula reference</summary><div class="scroll" style="margin-top:10px"><table><thead><tr><th>Field</th><th>Points by answer</th><th>Max</th></tr></thead><tbody>${HI_FORMULA.map(c=>`<tr><td>${esc(c.l)} <span class="note">${c.k}</span></td><td>${Object.entries(c.pts).map(([o,p])=>`${esc(o)} ${p}`).join(' · ')} · blank ${c.else}</td><td>${hiMax(c)}</td></tr>`).join('')}<tr><td><b>Total</b></td><td>HEALTH_IDX = sum of the points, rounded to 1 decimal · RISK_SCORE = 100 − HEALTH_IDX</td><td><b>100</b></td></tr></tbody></table></div></details>`;
}
function hiLoad(key){const i=DATA.ins.find(x=>String(x.INSP_DATE)+x.TX_GUID===key);HISRC=key;store.set('portal.hisrc',key);if(i){HIV={};HI_FORMULA.forEach(c=>{HIV[c.k]=i[c.k]??''});store.set('portal.hiv',HIV)}route();scrollTo({top:0,behavior:'smooth'})}
document.addEventListener('change',e=>{const k=e.target.dataset?.hik;if(k){HIV[k]=e.target.value;HISRC='';store.set('portal.hiv',HIV);store.set('portal.hisrc','');route();return}if(e.target.id==='hiSrc'){if(e.target.value)hiLoad(e.target.value)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-hi],[data-hiload]');if(!b)return;
  if(b.dataset.hiload){hiLoad(b.dataset.hiload);return}
  HISRC='';store.set('portal.hisrc','');
  if(b.dataset.hi==='best')HIV=hiBest();
  if(b.dataset.hi==='worst'){HIV={};HI_FORMULA.forEach(c=>{HIV[c.k]=Object.entries(c.pts).sort((a,b)=>a[1]-b[1])[0][0]})}
  store.set('portal.hiv',HIV);route()});
document.addEventListener('click',e=>{const a=e.target.closest('[data-hiopen]');if(!a)return;e.preventDefault();e.stopPropagation();const k=a.dataset.hiopen;location.hash='health';setTimeout(()=>hiLoad(k),50)},true);
