// STIS Unified Operations Portal · Interactive risk map built with the ArcGIS Maps SDK for JavaScript.
// ---- Interactive ArcGIS map (official ArcGIS Maps SDK for JavaScript) ----
let AV=null,AVL=null,PENDZ=null;
function loadSDK(){return new Promise((ok,no)=>{if(window.require&&window.require.on)return ok();
  const l=document.createElement('link');l.rel='stylesheet';l.href='https://js.arcgis.com/4.30/esri/themes/dark/main.css';document.head.appendChild(l);
  const s=document.createElement('script');s.src='https://js.arcgis.com/4.30/';s.onload=ok;s.onerror=()=>no(new Error('sdk'));document.head.appendChild(s)})}
// Dark, realistic base map: dark hillshade relief, dark gray canvas, roads and place names (all public Esri tile services).
function darkBasemap(TileLayer,Basemap,dark){
  const A='https://services.arcgisonline.com/arcgis/rest/services/';
  return dark?new Basemap({title:'Dark terrain',id:'stis-dark',
      baseLayers:[new TileLayer({url:A+'Elevation/World_Hillshade_Dark/MapServer'}),new TileLayer({url:A+'Canvas/World_Dark_Gray_Base/MapServer',opacity:0.55,blendMode:'multiply'}),new TileLayer({url:A+'Reference/World_Transportation/MapServer',opacity:0.28})],
      referenceLayers:[new TileLayer({url:A+'Canvas/World_Dark_Gray_Reference/MapServer'})]})
    :new Basemap({title:'Light terrain',id:'stis-light',
      baseLayers:[new TileLayer({url:A+'Elevation/World_Hillshade/MapServer'}),new TileLayer({url:A+'Canvas/World_Light_Gray_Base/MapServer',opacity:0.6,blendMode:'multiply'}),new TileLayer({url:A+'Reference/World_Transportation/MapServer',opacity:0.35})],
      referenceLayers:[new TileLayer({url:A+'Canvas/World_Light_Gray_Reference/MapServer'})]});
}
const WEBMAP_ID='9bc3acdee8184f3483bb3d3a19b00d89',WEBMAP_PORTAL='https://medco.maps.arcgis.com';
let AVHL=null;
async function initMap(){
  const el=$('amap');if(!el||PREVIEW)return;
  try{await loadSDK()}catch(e){el.outerHTML=mapSVG(DATA);return}
  window.require(['esri/WebMap','esri/views/MapView','esri/layers/TileLayer','esri/Basemap','esri/widgets/Legend','esri/widgets/Home','esri/widgets/BasemapToggle','esri/widgets/Expand','esri/layers/GraphicsLayer','esri/Graphic'],(WebMap,MapView,TileLayer,Basemap,Legend,Home,BasemapToggle,Expand,GraphicsLayer,Graphic)=>{
    if(!$('amap'))return;
    const dark=(document.documentElement.dataset.theme||'dark')==='dark';
    const sat=new Basemap({baseLayers:[new TileLayer({url:'https://services.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer'})],referenceLayers:[new TileLayer({url:'https://services.arcgisonline.com/arcgis/rest/services/Reference/World_Boundaries_and_Places/MapServer'})],title:'Imagery',id:'stis-sat'});
    const map=new WebMap({portalItem:{id:WEBMAP_ID,portal:{url:WEBMAP_PORTAL}}});
    const view=new MapView({container:'amap',map,center:[57.72,23.13],zoom:10,constraints:{snapToZoom:false},popup:{dockEnabled:false}});
    AV=view;
    map.load().then(()=>{
      map.basemap=darkBasemap(TileLayer,Basemap,dark);
      const layer=map.allLayers.find(l=>l.type==='feature');if(!layer)return;
      layer.outFields=['*'];AVL=layer;
      view.ui.add(new Home({view}),'top-left');
      view.ui.add(new BasemapToggle({view,nextBasemap:sat}),'bottom-right');
      view.ui.add(new Expand({view,content:new Legend({view}),expandTooltip:'Legend',expanded:innerWidth>900}),'bottom-left');
      layer.when(()=>layer.queryExtent()).then(r=>{if(r.extent)return view.goTo(r.extent.expand(1.15),{animate:false})}).catch(()=>{}).then(()=>{
        if(PENDZ){const g=PENDZ;PENDZ=null;highlightTX(g,true)}else if(SELG)highlightTX(SELG,false);
      });
      view.on('click',ev=>view.hitTest(ev,{include:[layer]}).then(h=>{const g=h.results[0]?.graphic?.attributes?.GlobalID_1;if(g&&DATA.latest[g])selectTX(g,false)}));
      addCriticalPulse(view,GraphicsLayer,Graphic);
    }).catch(()=>{el.outerHTML=mapSVG(DATA)});
  });
}
function highlightTX(g,zoom){
  if(!AV||!AVL)return;
  AV.whenLayerView(AVL).then(lv=>AVL.queryFeatures({where:`GlobalID_1='${String(g).replace(/[^0-9a-fA-F{}-]/g,'')}'`,returnGeometry:true,outFields:['OBJECTID_1']}).then(r=>{
    if(AVHL){AVHL.remove();AVHL=null}
    const f=r.features[0];if(!f)return;AVHL=lv.highlight(f);
    if(zoom)AV.goTo({target:f.geometry,zoom:15}).catch(()=>{});
  })).catch(()=>{});
}
function selectTX(g,zoom){
  SELG=g;const d=$('detail');if(d)d.innerHTML=detail(DATA);
  document.querySelectorAll('tr.tr').forEach(r=>r.classList.toggle('on',r.dataset.g===g));
  const sv=document.querySelector('svg.rmap');if(sv)sv.outerHTML=mapSVG(DATA);
  if(AV&&AVL)highlightTX(g,zoom);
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
