// STIS Unified Operations Portal · Overview and API Center views.
const ECO_HOT=[[130,110,'assets','GIS database: Transformer Explorer'],[325,110,'webmap','ArcGIS Online: Web Map'],[520,110,'webmap','Web Map'],[705,110,'survey','Survey123 form'],[885,110,'planner','Field inspection: Inspection Planner'],[1068,110,'assets','Inspection records: Transformer Explorer'],[520,285,'api','Python layer updates: API Center',5.4],[387,405,'ai','AI Assistant'],[800,335,'agoldash','GIS Dashboard'],[935,335,'bi','Power BI'],[1075,335,'api','Make.com automation: API Center'],[1078,460,'api','PDF report: API Center',5],[1078,523,'api','Email: API Center',5],[935,612,'exb','Experience Builder']];
// (Earlier SVG version of the workflow, kept for reference.) The project workflow drawn as an SVG diagram (from the StoryMap).
function ecoSVG(){
  const G={db:'<ellipse cx="12" cy="6" rx="7" ry="2.6"/><path d="M5 6v12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6M5 12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6"/>',globe:'<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c-3 3.5-3 12.5 0 16M12 4c3 3.5 3 12.5 0 16"/>',pin:'<path d="M12 21s-6-6-6-10.5a6 6 0 0 1 12 0C18 15 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.2"/>',clip:'<rect x="6" y="5" width="12" height="16" rx="2"/><path d="M9 5V3.5h6V5M9 10h6M9 14h6M9 18h4"/>',worker:'<path d="M7 11a5 5 0 0 1 10 0M6 11h12M9 11v-3M15 11V8"/><path d="M8 13.5a4 4 0 0 0 8 0M6 21c0-3 2.7-4.5 6-4.5s6 1.5 6 4.5"/>',dblink:'<ellipse cx="11" cy="6" rx="6" ry="2.3"/><path d="M5 6v10c0 1.3 2.7 2.3 6 2.3M17 6v5"/><circle cx="17.5" cy="16.5" r="3.2"/><path d="m16 16.5 1 1 2-2"/>',edit:'<path d="M5 19h4L19 9l-4-4L5 15z"/>',table:'<rect x="4" y="5" width="16" height="14" rx="1.5"/><path d="M4 10h16M4 14.5h16M10 5v14"/>',sliders:'<path d="M5 7h14M5 12h14M5 17h14"/><circle cx="9" cy="7" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="8" cy="17" r="1.8"/>',code:'<path d="m9 8-4 4 4 4M15 8l4 4-4 4M13 6l-2 12"/>',bot:'<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V5M9 13h.01M15 13h.01M9.5 16h5"/>',dash:'<rect x="4" y="5" width="16" height="13" rx="1.5"/><path d="M8 14v-3M12 14V9M16 14v-5"/>',bars:'<path d="M6 19v-6M10.5 19V9M15 19V5M19 19v-9"/>',make:'<path d="M5 18 9 6l3 9 3-9 4 12"/>',pdf:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M9.5 15h5"/>',mail:'<rect x="4" y="6" width="16" height="12" rx="1.5"/><path d="m4.5 7 7.5 6 7.5-6"/>',exb:'<rect x="4" y="5" width="16" height="14" rx="1.5"/><path d="M4 9h16M9 9v10"/>'};
  const C={g:'#2fa84f',b:'#1f6fe5',t:'#17a2a2',p:'#7c4dcc',r:'#e5372b'};
  const n=(x,y,r,g,c,l)=>`<g class="en"><circle cx="${x}" cy="${y}" r="${r+4}" fill="${C[c]}" opacity=".22"/><circle cx="${x}" cy="${y}" r="${r}" fill="${C[c]}"/><g transform="translate(${x-r*.62} ${y-r*.62}) scale(${r*1.24/24})" fill="none" stroke="#fff" stroke-width="${2*24/(r*1.24)*0.75}" stroke-linecap="round" stroke-linejoin="round">${G[g]}</g>${l.map((t,k)=>`<text x="${x}" y="${y+r+16+k*14}" text-anchor="middle">${t}</text>`).join('')}</g>`;
  const ln=(d,c)=>`<path d="${d}" fill="none" stroke="${C[c]}" stroke-width="2.2" stroke-dasharray="2 5" stroke-linecap="round"/>`;
  const top=[[80,'db','g',['GIS Database /','Data Preparation']],[245,'globe','g',['ArcGIS Online /','Hosted Feature Layer']],[410,'pin','b',['Web Map']],[575,'clip','t',['Survey123']],[740,'worker','b',['Field Inspection']],[905,'dblink','p',['Inspection Saved +','Linked to Transformer']]];
  let s=ln('M80 70H905','t');
  s+=ln('M80 130V158M20 158H180M20 158V172M100 158V172M180 158V172','g');
  s+=ln('M410 118V160','b');
  s+=ln('M245 130V212Q245 228 262 236','t');
  s+=ln('M905 130V150M640 150H905M640 150V172M760 150V172M880 150V172','p');
  s+=ln('M880 262V284M880 332V349','r');
  s+=ln('M640 248V420H736','g')+ln('M760 248V396','b')+ln('M880 405V420H784','r')+ln('M275 316V420H736','t');
  s+=top.map(([x,g,c,l])=>n(x,70,30,g,c,l)).join('');
  s+=[[20,'edit',['Data','Editing']],[100,'table',['Add Inspection','Table']],[180,'sliders',['Refine','Fields']]].map(([x,g,l])=>n(x,188,16,g,'g',l)).join('');
  s+=n(410,178,18,'code','b',['Python Layer','Updates'])+n(275,262,26,'bot','t',['AI Assistant']);
  s+=n(640,200,26,'dash','g',['GIS Dashboard'])+n(760,200,26,'bars','b',['Power BI'])+n(880,200,26,'make','r',['Make.com','Automation']);
  s+=n(880,300,16,'pdf','r',['PDF Report'])+n(880,365,16,'mail','r',['Email'])+n(760,420,24,'exb','p',['Experience Builder']);
  return `<svg viewBox="-20 -10 1040 490" class="eco" role="img" aria-label="NEDC transformer inspection system workflow: data preparation, ArcGIS Online, web map, Survey123, field inspection and linked inspection records, feeding the GIS dashboard, Power BI, Make.com PDF reports and email, the AI assistant and Experience Builder">${s}</svg>`;
}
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
  <div class="grid two hstory">
   <div class="card hch"><span class="hn">THE CHALLENGE</span><h2>Hundreds of transformers.<br>One critical question.</h2>
    <ul class="hq"><li>Which transformer needs attention first?</li><li>Which assets show signs of deterioration?</li><li>Where are the highest-risk cases?</li><li>How can inspection data support faster decisions?</li></ul></div>
   <div class="card hvis"><span class="hn">OUR VISION</span><h2>From the field to the decision</h2>
    <div class="vsteps">${[['form','Field','The engineer inspects the transformer with a Survey123 form, on site.'],['map','Data','Each inspection is saved in ArcGIS Online and linked to its transformer.'],['gauge','Intelligence','Health Index, Risk Score, maps, dashboards and the AI assistant turn records into insight.'],['target','Decision','Crews go first where the risk is highest.']].map(([i,t,d],k)=>`<div class="vs"><div class="vi">${ic(i)}</div><div><b>${t}</b><span class="note">${d}</span></div></div>${k<3?'<div class="va">↓</div>':''}`).join('')}</div></div>
  </div>
  <div class="card hvid"><div class="wshead" style="margin:0 0 10px"><div><h3 style="margin:0">The field inspection story</h3><div class="note">One minute, from the engineer on site to the decision on the map</div></div></div>
   <video controls preload="metadata" playsinline poster="assets/img/story-poster.webp"><source src="assets/video/stis-story.mp4" type="video/mp4">Your browser cannot play this video.</video></div>
  <div class="card heco"><span class="hn">ONE CONNECTED ECOSYSTEM</span><h2>NEDC Transformer Inspection System workflow</h2><p class="note" style="margin:0 0 10px">Select a component to open it in the portal.</p><div class="ecoi"><img src="assets/img/ecosystem.webp" alt="NEDC Transformer Inspection System workflow: GIS database and data preparation, ArcGIS Online hosted feature layer, web map, Survey123, field inspection, inspection saved and linked to the transformer, then GIS dashboard, Power BI, Make.com automation with PDF report and email, AI assistant, and Experience Builder">${ECO_HOT.map(([x,y,h,l,w])=>`<a href="#${h}" style="left:${(x/1198*100).toFixed(2)}%;top:${(y/679*100).toFixed(2)}%${w?`;width:${w}%`:''}" title="${l}" aria-label="${l}"></a>`).join('')}</div></div>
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
