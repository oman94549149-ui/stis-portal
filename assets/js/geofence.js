// STIS Unified Operations Portal · Location check: the Survey123 form opens only when the inspector is next to the transformer.
const GEOFENCE_M=30;          // maximum distance between the inspector and the transformer
const GPS_MAX_ACC_M=25;       // reject GPS fixes less accurate than this
const SURVEY_URL='https://survey123.arcgis.com/share/637eb3dff56e498eb54ec2251a1b453f';
const distM=(a,b)=>hav(a,b)*1000;
// Same pre-filled fields as the web map popup link (transformer, manufacturer, model, rating, age, district…),
// plus the check-in position and distance.
let GF_BASE={};               // popup link of a transformer, when the inspection was started from the web map popup
function surveyLink(t,dev,d){
  const f={TX_GUID:t.gid,asset_facilityid:t.fac,asset_nedc_id:t.rawNedc||(t.nedc?'ZONE2_'+t.nedc:''),asset_manufacturer:t.manu,asset_model:t.model,asset_ratedkva:t.kva,asset_installation:t.inst,asset_age:t.age,asset_district:t.dist,asset_governorate:t.gov,asset_flood_risk:t.flood};
  let u;try{u=new URL(GF_BASE[t.gid]||SURVEY_URL)}catch(_){u=new URL(SURVEY_URL)}
  if(!u.searchParams.has('open'))u.searchParams.set('open','web');
  Object.entries(f).forEach(([k,v])=>{if(v!==undefined&&v!==null&&v!==''&&!u.searchParams.get('field:'+k))u.searchParams.set('field:'+k,v)});
  if(dev){u.searchParams.set('field:checkin_x',dev[0].toFixed(6));u.searchParams.set('field:checkin_y',dev[1].toFixed(6));u.searchParams.set('field:checkin_dist_m',d.toFixed(1))}
  u.searchParams.set('field:asset_x',t.x.toFixed(6));u.searchParams.set('field:asset_y',t.y.toFixed(6));
  return u.origin+u.pathname+'?'+[...u.searchParams].map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');   // keep "field:" readable, like the popup link
}
function bestFix(ms=15000){
  return new Promise((ok,no)=>{
    if(!navigator.geolocation)return no(new Error('This browser cannot read the device location.'));
    let best=null;const id=navigator.geolocation.watchPosition(p=>{if(!best||p.coords.accuracy<best.coords.accuracy)best=p;if(best.coords.accuracy<=10){navigator.geolocation.clearWatch(id);ok(best)}},
      e=>{navigator.geolocation.clearWatch(id);no(new Error(e.code===1?'Location permission was refused. Allow location for this site and try again.':'The device location is not available. Turn on GPS and try again.'))},
      {enableHighAccuracy:true,maximumAge:0,timeout:ms});
    setTimeout(()=>{navigator.geolocation.clearWatch(id);best?ok(best):no(new Error('No GPS fix yet. Move to open sky and try again.'))},ms);
  });
}
function gfModal(html){let d=$('gfDlg');if(!d){d=document.createElement('dialog');d.id='gfDlg';document.body.appendChild(d)}d.innerHTML=html+`<div style="display:flex;justify-content:flex-end;margin-top:16px"><button class="btn" data-gfclose="1">Close</button></div>`;if(!d.open)d.showModal()}
async function startInspection(gid){
  const t=DATA.tx.find(x=>x.gid===gid);if(!t)return;
  const name=esc(t.fac||'Transformer')+(t.nedc?' · ZONE2_'+esc(t.nedc):'');
  gfModal(`<h3 style="margin:0 0 8px">Start inspection · ${name}</h3><p class="note">Checking your location. The form opens only within ${GEOFENCE_M} m of the transformer.</p><p id="gfMsg">Reading GPS…</p>`);
  try{
    const p=await bestFix();const dev=[p.coords.longitude,p.coords.latitude],acc=p.coords.accuracy,d=distM(dev,[t.x,t.y]);
    const nav=`https://www.google.com/maps/dir/?api=1&destination=${t.y.toFixed(6)},${t.x.toFixed(6)}`;
    if(acc>GPS_MAX_ACC_M){$('gfMsg').innerHTML=`<b style="color:var(--warn)">GPS accuracy is ${Math.round(acc)} m.</b> It must be ${GPS_MAX_ACC_M} m or better. Move to open sky, wait a few seconds, and try again.<div style="margin-top:12px"><button class="btn pri" data-inspect="${esc(gid)}">Try again</button></div>`;return}
    if(d>GEOFENCE_M){$('gfMsg').innerHTML=`<b style="color:var(--err)">You are ${d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km'} from this transformer.</b> Move within ${GEOFENCE_M} m to open the inspection form.<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><a class="btn pri" href="${nav}" target="_blank" rel="noopener">Navigate to the transformer</a><button class="btn" data-inspect="${esc(gid)}">Check again</button></div>`;return}
    const url=surveyLink(t,dev,d);
    $('gfMsg').innerHTML=`<b style="color:var(--ok)">Location confirmed: ${d.toFixed(0)} m from the transformer (GPS ±${Math.round(acc)} m).</b><div style="margin-top:12px"><a class="btn pri" href="${esc(url)}" target="_blank" rel="noopener">Open the inspection form</a></div>`;
    try{window.open(url,'_blank','noopener')}catch(e){}
  }catch(e){$('gfMsg').innerHTML=`<b style="color:var(--err)">${esc(e.message)}</b><div style="margin-top:12px"><button class="btn" data-inspect="${esc(gid)}">Try again</button></div>`}
}
const onOverview=()=>(location.hash.slice(1)||'overview')==='overview';
// On the Overview the form opens straight away; everywhere else (Web Map, Explorer, Spatial Analysis…) the 30 m check applies.
function openDirect(gid){const t=DATA&&DATA.tx.find(x=>x.gid===gid);if(!t)return;window.open(surveyLink(t),'_blank','noopener');log('Opened the inspection form for '+(t.fac||'transformer')+(t.nedc?' ZONE2_'+t.nedc:''))}
document.addEventListener('click',e=>{const b=e.target.closest('[data-inspect]');if(b){e.preventDefault();e.stopPropagation();if(onOverview())openDirect(b.dataset.inspect);else startInspection(b.dataset.inspect)}const c=e.target.closest('[data-gfclose]');if(c)$('gfDlg').close()},true);

// The NEDC web map popup has its own "Start Transformer Inspection" link straight to Survey123.
// Inside the portal that link goes through the same location check first.
document.addEventListener('click',async e=>{
  const a=e.target.closest('a[href*="survey123.arcgis.com/share/637eb3dff56e498eb54ec2251a1b453f"]');
  if(!a||!a.closest('.esri-popup,.esri-features,.esri-feature,#amap,#wmap,#samap,#pmap'))return;
  if(onOverview())return;   // Overview: the popup link opens the pre-filled form directly
  e.preventDefault();e.stopPropagation();
  let g='';try{g=new URL(a.href).searchParams.get('field:TX_GUID')||''}catch(_){}
  g=g.replace(/[{}]/g,'').toLowerCase();
  const D=await ensureData();const t=D&&D.tx.find(x=>String(x.gid||'').replace(/[{}]/g,'').toLowerCase()===g);
  if(t){GF_BASE[t.gid]=a.href;startInspection(t.gid)}else gfModal('<h3 style="margin:0 0 8px">Start inspection</h3><p class="note">This transformer could not be matched to the portal data, so the location check cannot run. Refresh the data and try again.</p>');
},true);
