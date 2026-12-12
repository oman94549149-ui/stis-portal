// STIS Unified Operations Portal · Interactive risk map built with the ArcGIS Maps SDK for JavaScript.
// ---- Interactive ArcGIS map (official ArcGIS Maps SDK for JavaScript) ----
let AV=null,AVL=null,PENDZ=null;
function loadSDK(){return new Promise((ok,no)=>{if(window.require&&window.require.on)return ok();
  const l=document.createElement('link');l.rel='stylesheet';l.href='https://js.arcgis.com/4.30/esri/themes/dark/main.css';document.head.appendChild(l);
  const s=document.createElement('script');s.src='https://js.arcgis.com/4.30/';s.onload=ok;s.onerror=()=>no(new Error('sdk'));document.head.appendChild(s)})}
async function initMap(){
  const el=$('amap');if(!el||PREVIEW)return;
  try{await loadSDK()}catch(e){el.outerHTML=mapSVG(DATA);return}
  window.require(['esri/Map','esri/views/MapView','esri/layers/FeatureLayer','esri/layers/TileLayer','esri/Basemap','esri/widgets/Legend','esri/widgets/Home','esri/widgets/BasemapToggle','esri/layers/GraphicsLayer','esri/Graphic'],(Map,MapView,FeatureLayer,TileLayer,Basemap,Legend,Home,BasemapToggle,GraphicsLayer,Graphic)=>{
    if(!$('amap'))return;
    const dark=(document.documentElement.dataset.theme||'dark')==='dark';
    const base=new Basemap({baseLayers:[new TileLayer({url:`https://services.arcgisonline.com/arcgis/rest/services/Canvas/World_${dark?'Dark':'Light'}_Gray_Base/MapServer`})],title:'Gray canvas',id:'canvas'});
    const sat=new Basemap({baseLayers:[new TileLayer({url:'https://services.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer'})],title:'Imagery',id:'sat'});
    const sym=(c,s)=>({type:'simple-marker',color:c,size:s,outline:{color:dark?'#0b1424':'#ffffff',width:1.2}});
    const layer=new FeatureLayer({url:FS+'/1',outFields:['*'],title:'Transformers',
      renderer:{type:'class-breaks',field:'RISK_SCORE',defaultSymbol:sym(dark?[90,110,140,0.75]:[120,130,150,0.8],6),defaultLabel:'Not inspected',
        classBreakInfos:BANDS.map(b=>({minValue:b[1]===0?0:b[1]+0.0001,maxValue:Math.min(b[2],100),symbol:sym(b[3],13),label:`${b[0]} risk`}))},
      orderBy:[{field:'RISK_SCORE',order:'ascending'}],
      popupTemplate:{title:'{FACILITYID} · {NEDC_ID}',content:[{type:'fields',fieldInfos:[{fieldName:'DISTRICT',label:'District'},{fieldName:'MANUFACTUR',label:'Manufacturer'},{fieldName:'RATEDKVA',label:'Rated kVA'},{fieldName:'HEALTH_IDX',label:'Health Index'},{fieldName:'RISK_SCORE',label:'Risk Score'},{fieldName:'MAINT_PRIO',label:'Maintenance priority'},{fieldName:'LAST_INSP',label:'Last inspection',format:{dateFormat:'short-date'}}]}]}});
    const map=new Map({basemap:base,layers:[layer]});
    const view=new MapView({container:'amap',map,center:[57.72,23.13],zoom:10,constraints:{snapToZoom:false},popup:{dockEnabled:false}});
    view.ui.add(new Home({view}),'top-left');
    view.ui.add(new BasemapToggle({view,nextBasemap:sat}),'bottom-right');
    view.ui.add(new Legend({view,style:{type:'card',layout:'auto'}}),'bottom-left');
    layer.when(()=>layer.queryExtent()).then(r=>{if(r.extent)view.goTo(r.extent.expand(1.15),{animate:false})}).catch(()=>{});
    view.on('click',ev=>view.hitTest(ev,{include:[layer]}).then(h=>{const g=h.results[0]?.graphic?.attributes?.GlobalID_1;if(g&&DATA.latest[g])selectTX(g,false)}));
    AV=view;AVL=layer;
    view.when(()=>addCriticalPulse(view,GraphicsLayer,Graphic)).catch(()=>{});
    if(PENDZ){const p=DATA.tx.find(t=>t.gid===PENDZ);PENDZ=null;if(p)view.when(()=>setTimeout(()=>view.goTo({center:[p.x,p.y],zoom:15}).catch(()=>{}),800))}
  });
}
function selectTX(g,zoom){
  SELG=g;const d=$('detail');if(d)d.innerHTML=detail(DATA);
  document.querySelectorAll('tr.tr').forEach(r=>r.classList.toggle('on',r.dataset.g===g));
  const sv=document.querySelector('svg.rmap');if(sv)sv.outerHTML=mapSVG(DATA);
  if(zoom&&AV){const p=DATA.tx.find(t=>t.gid===g);if(p)AV.goTo({center:[p.x,p.y],zoom:15}).catch(()=>{})}
}

setInterval(()=>{if(DATA&&DATA.live&&!document.hidden)loadData()},5*60*1000);

// Web map from ArcGIS Online, opened with the ArcGIS Maps SDK (keeps the map's own layers, symbols and pop-ups).
function initWebMap(){
  const el=$('wmap');if(!el)return;
  loadSDK().then(()=>window.require(['esri/WebMap','esri/views/MapView','esri/widgets/Legend','esri/widgets/LayerList','esri/widgets/Expand','esri/widgets/Home','esri/widgets/BasemapGallery','esri/widgets/ScaleBar','esri/layers/GraphicsLayer','esri/Graphic'],(WebMap,MapView,Legend,LayerList,Expand,Home,BasemapGallery,ScaleBar,GraphicsLayer,Graphic)=>{
    if(!$('wmap'))return;
    const map=new WebMap({portalItem:{id:el.dataset.webmap,portal:{url:el.dataset.portal}}});
    const view=new MapView({container:'wmap',map,popup:{dockEnabled:true,dockOptions:{position:'top-right',breakpoint:false}}});
    view.ui.add(new Home({view}),'top-left');
    view.ui.add(new Expand({view,content:new LayerList({view}),expandTooltip:'Layers',group:'tr'}),'top-right');
    view.ui.add(new Expand({view,content:new Legend({view}),expandTooltip:'Legend',group:'tr'}),'top-right');
    view.ui.add(new Expand({view,content:new BasemapGallery({view}),expandTooltip:'Basemaps',group:'tr'}),'top-right');
    view.ui.add(new ScaleBar({view,unit:'metric'}),'bottom-left');
    view.when(()=>addCriticalPulse(view,GraphicsLayer,Graphic)).catch(()=>{});
    map.load().catch(e=>{el.innerHTML=`<div class="empty"><div><h4>The web map could not load</h4><p>${esc(e.message||'')}</p></div></div>`});
  })).catch(()=>{el.innerHTML='<div class="empty"><div><h4>The ArcGIS map library could not load</h4><p>Check the internet connection and reload.</p></div></div>'});
}

// Pulsing rings on Critical transformers (same rule as the web map: Risk Score 80 and above).
const CRIT_MIN=80;
function addCriticalPulse(view,GraphicsLayer,Graphic){
  const layer=new GraphicsLayer({title:'Critical (pulsing)',listMode:'hide'});
  view.map.add(layer);
  fetch(`${FS}/1/query?where=RISK_SCORE%3E%3D${CRIT_MIN}&outFields=FACILITYID,NEDC_ID,RISK_SCORE&returnGeometry=true&outSR=4326&f=json`).then(r=>r.json()).then(j=>{
    const rings=(j.features||[]).filter(f=>f.geometry).map(f=>{const g=new Graphic({geometry:{type:'point',longitude:f.geometry.x,latitude:f.geometry.y},symbol:{type:'simple-marker',style:'circle',color:[229,72,77,0.25],size:14,outline:{color:[229,72,77,0.9],width:2}}});layer.add(g);return g});
    if(!rings.length)return;
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t0=performance.now();
    const tick=now=>{
      if(view.destroyed||!document.body.contains(view.container))return;
      const k=((now-t0)/1400)%1, size=14+k*30, a=0.9*(1-k);
      rings.forEach(g=>{g.symbol={type:'simple-marker',style:'circle',color:[229,72,77,0.22*(1-k)],size,outline:{color:[229,72,77,a],width:2.5}}});
      if(!still)requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }).catch(()=>{});
}
