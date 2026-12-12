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

const workspaceLite=list=>`<div class="grid tiles">${list.map(a=>`<div class="card tile"><div class="top"><div class="ico">${ic(a.icon)}</div><b style="font-size:14px">${esc(a.name)}</b></div><p>${esc(a.desc)}</p>${pill(a.status)}${a.url?`<a class="btn" href="${esc(a.url)}" target="_blank" rel="noopener">${ic('ext')}Launch</a>`:''}</div>`).join('')}</div>`;
