// STIS Unified Operations Portal · Navigation and embedded workspace rendering.
function renderNav(cur){
  let g='',html='';
  VIEWS.forEach(v=>{if(v.grp!==g){g=v.grp;html+=`<div class="grp">${g}</div>`}
    const va=v.app&&apps.find(a=>a.id===v.app);const st=va?va.status:v.cat?worst(appsIn(v.cat)):null;
    html+=`<a href="#${v.id}" class="${cur===v.id?'on':''}">${ic(v.icon)}${v.name}${st?`<span class="dot" title="${STATUS[st][0]}" style="background:${STATUS[st][1]}"></span>`:''}</a>`});
  $('nav').innerHTML=html;
}

function frameFor(a){
  if(!a.url) return `<div class="empty"><div>${ic(a.icon,'i')}<h4>${esc(a.name)} is not configured</h4><p>Add the application URL in the registry. If the platform allows embedding, it opens here; otherwise the portal shows a launch panel.</p><button class="btn pri" data-edit="${a.id}">Configure application</button></div></div>`;
  if(a.cat==='bi'&&!/reportEmbed|view\?r=/.test(a.url)) return `<div class="empty"><div>${ic(a.icon,'i')}<h4>${esc(a.name)}</h4><p>Executive Power BI analytics: transformer condition, risk levels, inspection trends and high-risk assets. The report opens in Power BI with your Microsoft account.</p><a class="btn pri" href="${esc(a.url)}" target="_blank" rel="noopener">${ic('ext')}Open report in Power BI</a></div></div>`;
  if(a.type==='external') return `<div class="empty"><div>${ic(a.icon,'i')}<h4>${esc(a.name)} opens in its own window</h4><p>This platform does not allow other websites to embed its editor, so the portal launches it in a new tab.</p><a class="btn pri" href="${esc(a.url)}" target="_blank" rel="noopener">${ic('ext')}Launch ${esc(a.name)}</a></div></div>`;
  if(a.webmap&&!PREVIEW) return `<div id="wmap" class="wmap" data-webmap="${esc(a.webmap)}" data-portal="${esc(a.portal||'https://www.arcgis.com')}"></div>`;
  if(PREVIEW) return `<div class="empty"><div>${ic(a.icon,'i')}<h4>Embedded view</h4><p>This preview cannot load other websites inside the page. In the deployed portal, ${esc(a.name)} loads here in a secure frame${a.status==='auth'?' after you sign in with your '+esc(a.auth):''}.</p><a class="btn pri" href="${esc(a.open||a.url)}" target="_blank" rel="noopener">${ic('ext')}Open in new tab</a></div></div>`;
  return `<iframe src="${esc(a.url)}" title="${esc(a.name)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="fullscreen; geolocation"></iframe>`;
}

function workspace(v){
  const list=v.app?apps.filter(a=>a.id===v.app):appsIn(v.cat);
  let sel=store.get('portal.sel2.'+v.id,list[0]?.id);
  if(!list.find(a=>a.id===sel)) sel=list[0]?.id;
  const a=list.find(x=>x.id===sel);
  const intro=v.app?'':{gis:'ArcGIS Online maps, dashboards, Survey123 and Experience Builder apps.',bi:'Power BI reports, embedded with Microsoft sign-in.',microdot:'Dedicated workspace for the MicroDOT platform.',builder:'Dedicated workspace for the AI Builder platform.'}[v.cat]||'';
  return `<h1>${v.name}</h1>${intro?`<p class="lead">${intro}</p>`:''}
  ${list.length>1?`<div class="tabs">${list.map(x=>`<button data-sel="${x.id}" data-view="${v.id}" class="${x.id===sel?'on':''}">${esc(x.name)}</button>`).join('')}</div>`:''}
  ${a?`<div class="wshead"><div class="ico">${ic(a.icon)}</div><div><b>${esc(a.name)}</b><div class="note">${esc(a.desc)}</div></div>${pill(a.status)}
   <div class="sp">${a.url?`<a class="btn" href="${esc(a.open||a.url)}" target="_blank" rel="noopener">${ic('ext')}Open in Map Viewer</a>`.replace('Open in Map Viewer',a.open?'Open in Map Viewer':'Open in new tab'):''}<button class="btn" data-full="fr">${ic('full')}Full screen</button><button class="btn" data-edit="${a.id}">Configure</button></div></div>
   <div class="frame" id="fr">${frameFor(a)}</div>`:`<div class="card">No applications in this workspace yet. <a href="#registry">Add one in the registry</a>.</div>`}`;
}
