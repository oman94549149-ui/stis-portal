// STIS Unified Operations Portal · Power BI Center: the "Transformer Inspection — Executive Overview" report, rebuilt on the live ArcGIS data.
// Measures follow the original Power BI report: Total Inspections = inspection records; Average Risk Score = mean RISK_SCORE;
// At Risk = share of inspections with OVERALL Poor or Critical; Critical Inspections = OVERALL Critical.
let BI={dist:'',manu:'',cond:'',type:''},BITAB=store.get('portal.bitab','pbi');
const PBI_EMBED='https://app.powerbi.com/reportEmbed?reportId=d8cc7579-8431-4f28-a870-4fe7b6bf2f0f&pageName=beb721a8c7ed2b331147&autoAuth=true';
function biRows(D){return D.ins.filter(i=>(!BI.dist||i.tx.dist===BI.dist)&&(!BI.manu||(i.tx.manu||'UNKNOWN')===BI.manu)&&(!BI.cond||(i.OVERALL||'(Blank)')===BI.cond)&&(!BI.type||i.INSP_TYPE===BI.type))}
function hbars(rows,max,attr,sel){return rows.map(([l,v,c])=>`<button class="hb${sel===l?' on':''}${sel&&sel!==l?' dim':''}" data-bi="${attr}" data-v="${esc(l)}"><span>${esc(l)}</span><i><b style="width:${max?Math.max(v?2:0,v/max*100):0}%;background:${c}"></b></i><em>${v}</em></button>`).join('')}
function trendSVG(rows){
  const p=[...rows].sort((a,b)=>a.INSP_DATE-b.INSP_DATE);if(p.length<2)return '<p class="note">Not enough inspections for a trend.</p>';
  const W=1100,H=260,L=34,R=12,T=12,B=28,x0=p[0].INSP_DATE,x1=p[p.length-1].INSP_DATE||x0+1,sx=t=>L+(t-x0)/Math.max(1,x1-x0)*(W-L-R),sy=v=>T+(1-v/100)*(H-T-B);
  const grid=[0,25,50,75,100].map(v=>`<line x1="${L}" x2="${W-R}" y1="${sy(v)}" y2="${sy(v)}" class="gl"/><text x="${L-6}" y="${sy(v)+4}" class="ax" text-anchor="end">${v}</text>`).join('');
  const path=p.map((i,k)=>`${k?'L':'M'}${sx(i.INSP_DATE).toFixed(1)},${sy(i.RISK_SCORE||0).toFixed(1)}`).join('');
  const dots=p.map(i=>`<circle cx="${sx(i.INSP_DATE).toFixed(1)}" cy="${sy(i.RISK_SCORE||0).toFixed(1)}" r="4" fill="${(band(i.RISK_SCORE)||BANDS[0])[3]}"><title>${esc(txLabel(i))} · ${fmtD(i.INSP_DATE)} · Risk ${i.RISK_SCORE}</title></circle>`).join('');
  const fd=t=>new Date(t).toLocaleDateString('en-GB',{day:'2-digit',month:'short'});
  return `<svg viewBox="0 0 ${W} ${H}" class="trend" role="img" aria-label="Risk Score of each inspection over time">${grid}<path d="${path}" fill="none" stroke="var(--acc)" stroke-width="2.2"/>${dots}<text x="${L}" y="${H-8}" class="ax">${fd(x0)}</text><text x="${W-R}" y="${H-8}" class="ax" text-anchor="end">${fd(x1)}</text></svg>`;
}
function biTabs(){return `<div class="tabs"><button data-bitab="pbi" class="${BITAB==='pbi'?'on':''}">Power BI report</button><button data-bitab="live" class="${BITAB==='live'?'on':''}">Live overview (no sign-in)</button></div>`}
function biView(){
  const pbi=apps.find(a=>a.id==='pbi');
  if(BITAB==='pbi')return `<h1>Power BI Center</h1><p class="lead">The original Power BI report, shown inside the portal. Sign in with the Microsoft account that has access to the report.</p>${biTabs()}
   <div class="wshead"><div class="ico">${ic('chart')}</div><div><b>NEDC Transformer Inspection – Power BI</b><div class="note">Transformer_Analysis · Executive Overview</div></div><div class="sp"><a class="btn" href="${esc(pbi?.url||PBI_EMBED)}" target="_blank" rel="noopener">${ic('ext')}Open in Power BI</a><button class="btn" data-full="fr">${ic('full')}Full screen</button></div></div>
   <div class="frame pbif" id="fr">${PREVIEW?`<div class="empty"><div>${ic('chart','i')}<h4>Power BI report</h4><p>This preview cannot show other websites. Open the portal link to see the report here.</p></div></div>`:`<iframe src="${PBI_EMBED}" title="Power BI report" allowfullscreen></iframe>`}</div>
   <p class="note" style="margin-top:10px">Power BI asks viewers to sign in. Viewing a report embedded this way needs a Power BI Pro (or trial) licence, unless the workspace is on Premium or Fabric capacity. If Power BI asks for a licence, use the Live overview tab, which needs none.</p>`;
  return biLive();
}
function biLive(){
  if(!DATA){loadData().then(()=>{if(location.hash.slice(1)==='bi')route()});return biTabs()+`<div class="card note">Loading inspection data…</div>`}
  const D=DATA,rows=biRows(D),n=rows.length,pbi=apps.find(a=>a.id==='pbi');
  const avgR=n?(rows.reduce((s,i)=>s+(i.RISK_SCORE||0),0)/n):0,atRisk=rows.filter(i=>['Poor','Critical'].includes(i.OVERALL)).length,critN=rows.filter(i=>i.OVERALL==='Critical').length;
  const COND=['Critical','Excellent','Good','Poor','(Blank)'],cc={...CC,'(Blank)':'var(--off)'};
  const condRows=COND.map(c=>[c,rows.filter(i=>(i.OVERALL||'(Blank)')===c).length,cc[c]]).sort((a,b)=>b[1]-a[1]);
  const man={};rows.forEach(i=>{const k=i.tx.manu||'UNKNOWN';(man[k]=man[k]||[]).push(i.RISK_SCORE||0)});
  const manRows=Object.entries(man).map(([k,v])=>[k,Math.round(v.reduce((a,b)=>a+b,0)/v.length),'#e8a33d']).sort((a,b)=>b[1]-a[1]);
  const top=[...rows].sort((a,b)=>(b.RISK_SCORE||0)-(a.RISK_SCORE||0));
  const all=D.ins,opt=(arr,v)=>arr.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('');
  const fil=Object.entries(BI).filter(([k,v])=>v);
  const noIns=BI.dist&&!all.some(i=>i.tx.dist===BI.dist);
  return biTabs()+`<div class="wshead"><div><h1 style="margin:0">Transformer Inspection — Executive Overview</h1><p class="lead" style="margin:4px 0 0">Asset condition, risk exposure and inspection intelligence · ${D.live?'live from ArcGIS Online, '+fmtT(D.at):'data snapshot of '+fmtT(D.at)}</p></div>
   <div class="sp">${pbi?`<a class="btn" href="${esc(pbi.url)}" target="_blank" rel="noopener">${ic('ext')}Open the original in Power BI</a>`:''}</div></div>
  <div class="card f exf bif"><div><label for="biD">District</label><select id="biD" data-bis="dist"><option value="">All districts</option>${Object.keys(D.dc).sort().map(d=>{const k=all.filter(i=>i.tx.dist===d).length;return `<option value="${esc(d)}" ${d===BI.dist?'selected':''}>${esc(d)} (${k} inspection${k===1?'':'s'})</option>`}).join('')}</select></div>
   <div><label for="biM">Manufacturer</label><select id="biM" data-bis="manu"><option value="">All</option>${opt([...new Set(all.map(i=>i.tx.manu||'UNKNOWN'))].sort(),BI.manu)}</select></div>
   <div><label for="biC">Condition</label><select id="biC" data-bis="cond"><option value="">All</option>${opt(COND,BI.cond)}</select></div>
   <div><label for="biT">Inspection type</label><select id="biT" data-bis="type"><option value="">All</option>${opt([...new Set(all.map(i=>i.INSP_TYPE).filter(Boolean))].sort(),BI.type)}</select></div>
   <div style="align-self:end">${fil.length?`<button class="btn" data-bi="reset">Clear filters (${fil.length})</button>`:'<span class="note">Click any bar to filter</span>'}</div></div>
  ${noIns?`<div class="alert" style="margin-top:16px;border-color:var(--line);background:var(--panel)"><b style="color:var(--ink)">No inspections yet in ${esc(BI.dist)}.</b><span>${D.dc[BI.dist]} transformers in this district, none inspected so far.</span><a class="btn" href="#planner">Plan inspections</a></div>`:''}
  <div class="grid kpis bik" style="margin-top:16px">
   <div class="card kpi" style="--k:#3b82f6"><div class="v">${n}</div><div class="l">Total Inspections</div></div>
   <div class="card kpi" style="--k:#e8a33d"><div class="v">${n?avgR.toFixed(2):'—'}</div><div class="l">Average Risk Score</div></div>
   <div class="card kpi" style="--k:#ec7a2f"><div class="v">${n?(atRisk/n*100).toFixed(1)+'%':'—'}</div><div class="l">At Risk (Poor or Critical)</div></div>
   <div class="card kpi" style="--k:#e5484d"><div class="v">${critN}</div><div class="l">Critical Inspections</div></div>
  </div>
  <div class="grid three" style="margin-top:16px">
   <div class="card"><h3>Transformer Condition</h3>${hbars(condRows,Math.max(1,...condRows.map(r=>r[1])),'cond',BI.cond)}</div>
   <div class="card"><h3>Average Risk by Manufacturer</h3>${hbars(manRows,100,'manu',BI.manu)}</div>
   <div class="card"><h3>Geographic Risk Overview</h3>${mapSVG({...D,latest:Object.fromEntries(rows.map(i=>[i.TX_GUID,i]))})}</div>
  </div>
  <div class="card" style="margin-top:16px"><h3>Risk Trend Over Time</h3>${trendSVG(rows)}</div>
  <div style="margin-top:16px">
   <div class="card scroll"><h3>Highest-Risk Transformers</h3><table class="stack"><thead><tr><th>Facility</th><th>Manufacturer</th><th>District</th><th>Overall</th><th>Risk</th><th>Priority</th><th>Action required</th></tr></thead><tbody>
   ${top.map(i=>`<tr class="tr" data-goto="${esc(i.TX_GUID)}"><td><b>${esc(i.tx.fac||'—')}</b><div class="note">${i.tx.nedc?'ZONE2_'+esc(i.tx.nedc):''}</div></td><td>${esc(i.tx.manu||'UNKNOWN')}</td><td>${esc(i.tx.dist)}</td><td>${i.OVERALL?tag(i.OVERALL,CC[i.OVERALL]):'—'}</td><td>${tag(i.RISK_SCORE,(band(i.RISK_SCORE)||BANDS[0])[3])}</td><td>${i.PRIORITY?tag(i.PRIORITY,PC[i.PRIORITY]):'—'}</td><td>${esc(i.ACTION_REQ||'—')}</td></tr>`).join('')||'<tr><td colspan="7" class="note">No inspections match these filters.</td></tr>'}</tbody></table></div>
  </div>
  <p class="note" style="margin-top:12px">Same measures as the Power BI report: Total Inspections counts inspection records; At Risk is the share with Overall condition Poor or Critical; Critical Inspections have Overall condition Critical.</p>`;
}
document.addEventListener('click',e=>{const t=e.target.closest('[data-bitab]');if(t){BITAB=t.dataset.bitab;store.set('portal.bitab',BITAB);route();return}
  const b=e.target.closest('[data-bi]');if(!b)return;
  if(b.dataset.bi==='reset')BI={dist:'',manu:'',cond:'',type:''};
  else BI[b.dataset.bi]=BI[b.dataset.bi]===b.dataset.v?'':b.dataset.v;
  route()});
document.addEventListener('change',e=>{const k=e.target.dataset?.bis;if(!k)return;BI[k]=e.target.value;route()});
