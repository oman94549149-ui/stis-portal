// STIS Unified Operations Portal · Overview and API Center views.
function overview(){
  const total=apps.length,conf=apps.filter(a=>a.url).length,auth=apps.filter(a=>a.status==='auth').length,missing=apps.filter(a=>!a.url).length;
  const alerts=[...apps.filter(a=>!a.url).map(a=>[a.name+' needs a URL','none']),...apps.filter(a=>a.status==='auth').map(a=>[a.name+' requires '+a.auth+' sign-in','auth']),...(apis.length?[]:[['No APIs configured in the API Center','none']])];
  return `<h1>Operations overview</h1><p class="lead">Live condition of the NEDC transformer network, followed by every connected platform.</p>${liveBlock()}
  <div class="grid kpis">
    <div class="card kpi"><div class="v">${total}</div><div class="l">Registered applications</div></div>
    <div class="card kpi"><div class="v">${conf}</div><div class="l">Applications with a link</div></div>
    <div class="card kpi"><div class="v">${auth}</div><div class="l">Need sign-in</div></div>
    <div class="card kpi"><div class="v">${missing}</div><div class="l">Not configured</div></div>
  </div>
  <div class="grid two" style="margin-top:16px">
    <div class="card"><h3>Quick access</h3><div class="grid tiles">${apps.map(a=>{const v=VIEWS.find(x=>x.cat===a.cat);return `<a class="card tile" href="#${v?v.id:'registry'}" data-open="${a.id}"><div class="top"><div class="ico">${ic(a.icon)}</div><b style="font-size:14px">${esc(a.name)}</b></div><p>${esc(a.desc)}</p>${pill(a.status)}</a>`}).join('')}</div></div>
    <div class="grid" style="align-content:start">
      <div class="card"><h3>Notifications</h3>${alerts.map(([t,s])=>`<div class="row"><span class="dot" style="background:${STATUS[s][1]}"></span>${esc(t)}</div>`).join('')||'<div class="note">Everything is configured.</div>'}</div>
      <div class="card"><h3>Recent activity</h3>${activity.length?activity.map(x=>`<div class="row">${esc(x.t)}<small>${ago(x.at)}</small></div>`).join(''):'<div class="note">Activity in this browser appears here as you open workspaces.</div>'}</div>
    </div>
  </div>`;
}

function apiView(){
  const v=VIEWS.find(x=>x.id==='api');
  return `<h1>API Center</h1><p class="lead">Register REST endpoints and automation platforms. Health checks run through the portal's backend proxy, so API keys never reach the browser.</p>
  <div class="grid two"><div class="card"><h3>Endpoints</h3>
  ${apis.length?`<table class="stack"><thead><tr><th>Name</th><th>Endpoint</th><th>Status</th><th></th></tr></thead><tbody>${apis.map((x,i)=>`<tr><td>${esc(x.name)}</td><td style="word-break:break-all">${esc(x.url)}</td><td>${pill('unverified')}</td><td><button class="btn" data-delapi="${i}">Remove</button></td></tr>`).join('')}</tbody></table>`:'<p class="note">No endpoints yet. Add your first API on the right.</p>'}
  <p class="note" style="margin-top:14px">Status stays "Not verified" until the backend proxy (next step) has called the endpoint and received a valid JSON response.</p></div>
  <form class="card f" id="apiForm"><h3>Add endpoint</h3><label for="an">Name</label><input id="an" required placeholder="e.g. Transformer feature service"><label for="au">URL</label><input id="au" required type="url" placeholder="https://"><label for="am">Method</label><select id="am"><option>GET</option><option>POST</option></select><label for="ak">Secret (stored on the server only)</label><input id="ak" disabled placeholder="Set as an environment variable on the backend"><div style="margin-top:14px"><button class="btn pri">Add endpoint</button></div></form></div>
  <h3 style="margin:22px 0 10px;font-size:14px">Automation platforms</h3>${workspaceLite(appsIn('api'))}`;
}
const workspaceLite=list=>`<div class="grid tiles">${list.map(a=>`<div class="card tile"><div class="top"><div class="ico">${ic(a.icon)}</div><b style="font-size:14px">${esc(a.name)}</b></div><p>${esc(a.desc)}</p>${pill(a.status)}${a.url?`<a class="btn" href="${esc(a.url)}" target="_blank" rel="noopener">${ic('ext')}Launch</a>`:''}</div>`).join('')}</div>`;
