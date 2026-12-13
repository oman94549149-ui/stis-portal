// STIS Unified Operations Portal · Overview and API Center views.
// Project introduction shown at the top of the Overview, before the live operations content.
function introHero(){
  const D=DATA,n=D?D.tx.length:null,ins=D?Object.keys(D.latest).length:null,crit=D?Object.values(D.latest).filter(i=>(i.RISK_SCORE??0)>75).length:null;
  const st=(v,l)=>`<div><b>${v??'—'}</b><span>${l}</span></div>`;
  return `<section class="ihero">
   <div class="hlogos"><div class="squ"><img src="assets/img/squ-emblem.webp" alt="Sultan Qaboos University emblem"><div><b>Sultan Qaboos University</b><span>College of Arts and Social Sciences</span></div></div><span class="hsep"></span><img src="assets/img/stis-logo.webp" alt="STIS" class="hst"></div>
   <div class="hk">GIS Web course · GEOG4792 · Department of Geography</div>
   <h1 class="ht">Smart Transformer Inspection System</h1>
   <p class="hl">A GIS solution that turns paper-based transformer inspections into a live, map-based workflow: from the field form to the Health Index, the risk map, the automatic report and the decision dashboard.</p>
   <div class="hp"><div><span>Presented by</span><b>Al-Moatez Abdullah Alazri</b><b>Almoatasem Saif Aldafaie</b></div><div><span>Supervisor</span><b>Dr. Ayman Al-Bimani</b></div><div><span>In collaboration with</span><b>Nama Electricity Distribution Company (NEDC)</b></div></div>
   <div class="hstats">${st(n,'Transformers mapped')}${st(ins,'Transformers inspected')}${st(D?D.ins.length:null,'Inspection records')}${st(crit,'Critical now')}</div>
  </section>
  <div class="grid three hcards">
   <div class="card"><span class="hn">01</span><h3>The challenge</h3><p class="note">Transformer inspections were recorded on paper. Condition data was scattered, hard to check for errors, and there was no map showing where the high-risk assets are.</p></div>
   <div class="card"><span class="hn">02</span><h3>Our solution</h3><p class="note">A Survey123 field form feeds ArcGIS Online. Every inspection gets a Health Index and Risk Score, appears on the web map, produces a PDF report through Make.com, and flows into Power BI and an AI assistant.</p></div>
   <div class="card"><span class="hn">03</span><h3>The value</h3><p class="note">Better data quality, a clear view of critical transformers, faster reports, and inspection priorities set by risk and location instead of by habit.</p></div>
  </div>
  <div class="card hvid"><div class="wshead" style="margin:0 0 10px"><div><h3 style="margin:0">The field inspection story</h3><div class="note">One minute, from the engineer on site to the decision on the map</div></div></div>
   <video controls preload="metadata" playsinline poster="assets/img/story-poster.webp"><source src="assets/video/stis-story.mp4" type="video/mp4">Your browser cannot play this video.</video></div>
  <div class="card hflow"><h3>How the system works</h3><div class="hfl">${[['form','Field inspection','Survey123 form, checked by GPS location'],['map','ArcGIS Online','Feature service and web map'],['gauge','Health Index','13 condition fields, 100 points, Risk = 100 − HI'],['flow','Automation','Make.com builds and emails the PDF report'],['chart','Analytics','Power BI and ArcGIS dashboards'],['bot','AI assistant','Questions about the live data']].map(([i,t,d],k)=>`${k?'<span class="har">→</span>':''}<div class="hfs"><div class="ico">${ic(i)}</div><b>${t}</b><span class="note">${d}</span></div>`).join('')}</div></div>
  <div class="hgo"><button class="btn pri" data-scroll="opsTop">Operations overview ↓</button></div>`;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-scroll]');if(b)document.getElementById(b.dataset.scroll)?.scrollIntoView({behavior:'smooth',block:'start'})});
function overview(){
  const total=apps.length,conf=apps.filter(a=>a.url).length,auth=apps.filter(a=>a.status==='auth').length,missing=apps.filter(a=>!a.url).length;
  const alerts=[...apps.filter(a=>!a.url).map(a=>[a.name+' needs a URL','none']),...apps.filter(a=>a.status==='auth').map(a=>[a.name+' requires '+a.auth+' sign-in','auth']),...(apis.length?[]:[['No APIs configured in the API Center','none']])];
  return `${introHero()}<h1 id="opsTop">Operations overview</h1><p class="lead">Live condition of the NEDC transformer network, followed by every connected platform.</p>${liveBlock()}
  <div class="grid kpis">
    <div class="card kpi"><div class="v">${total}</div><div class="l">Registered applications</div></div>
    <div class="card kpi"><div class="v">${conf}</div><div class="l">Applications with a link</div></div>
    <div class="card kpi"><div class="v">${auth}</div><div class="l">Need sign-in</div></div>
    <div class="card kpi"><div class="v">${missing}</div><div class="l">Not configured</div></div>
  </div>
  <div class="grid two" style="margin-top:16px">
    <div class="card"><h3>Quick access</h3><div class="grid tiles">${apps.map(a=>{const v=viewFor(a);return `<a class="card tile" href="#${v?v.id:'registry'}" data-open="${a.id}"><div class="top"><div class="ico">${ic(a.icon)}</div><b style="font-size:14px">${esc(a.name)}</b></div><p>${esc(a.desc)}</p>${pill(a.status)}</a>`}).join('')}</div></div>
    <div class="grid" style="align-content:start">
      <div class="card"><h3>Notifications</h3>${alerts.map(([t,s])=>`<div class="row"><span class="dot" style="background:${STATUS[s][1]}"></span>${esc(t)}</div>`).join('')||'<div class="note">Everything is configured.</div>'}</div>
      <div class="card"><h3>Recent activity</h3>${activity.length?activity.map(x=>`<div class="row">${esc(x.t)}<small>${ago(x.at)}</small></div>`).join(''):'<div class="note">Activity in this browser appears here as you open workspaces.</div>'}</div>
    </div>
  </div>`;
}

const workspaceLite=list=>`<div class="grid tiles">${list.map(a=>`<div class="card tile"><div class="top"><div class="ico">${ic(a.icon)}</div><b style="font-size:14px">${esc(a.name)}</b></div><p>${esc(a.desc)}</p>${pill(a.status)}${a.url?`<a class="btn" href="${esc(a.url)}" target="_blank" rel="noopener">${ic('ext')}Launch</a>`:''}</div>`).join('')}</div>`;
