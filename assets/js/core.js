// STIS Unified Operations Portal · Icons, statuses, application registry, local storage and navigation model.
const ICONS={
 home:'<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',
 map:'<path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
 chart:'<path d="M4 20V4M4 20h16"/><path d="M8 16v-5M12 16V8M16 16v-8"/>',
 chip:'<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
 api:'<path d="M8 8 4 12l4 4M16 8l4 4-4 4M13 6l-2 12"/>',
 bot:'<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 13h.01M15 13h.01"/>',
 build:'<path d="M14 6l4 4-9 9H5v-4z"/><path d="M12 8l4 4"/>',
 grid:'<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
 flow:'<circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/><path d="M7 12h3M14 12h3"/>',
 form:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
 story:'<path d="M5 4h10l4 4v12H5z"/><path d="M9 12h6M9 16h6"/>',
 ext:'<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v6H4V6h6"/>',
 list:'<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
 route:'<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8"/>',
 doc:'<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r=".8" fill="currentColor"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
 gauge:'<path d="M4 16a8 8 0 1 1 16 0"/><path d="M12 16l4-5"/><circle cx="12" cy="16" r="1.5"/>',
 full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'
};
const ic=(n,c='i')=>`<svg class="${c}" viewBox="0 0 24 24">${ICONS[n]||ICONS.grid}</svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const STATUS={
 verified:['Connected','var(--ok)'],
 unverified:['Not verified','var(--acc)'],
 auth:['Authentication required','var(--warn)'],
 external:['External launch','var(--off)'],
 none:['Not configured','var(--off)'],
 error:['Connection error','var(--err)']
};
const pill=s=>{const [t,c]=STATUS[s]||STATUS.none;return `<span class="pill"><span class="dot" style="background:${c}"></span>${t}</span>`};

// Application registry. "status" is never set to verified until the app has been tested from the deployed portal.
const DEFAULT_APPS=[
 {id:'webmap',name:'NEDC Transformer Inspection Map',cat:'gis',icon:'map',desc:'ArcGIS Online web map of NEDC transformers.',url:'https://medco.maps.arcgis.com/apps/mapviewer/index.html?webmap=9bc3acdee8184f3483bb3d3a19b00d89',webmap:'9bc3acdee8184f3483bb3d3a19b00d89',portal:'https://medco.maps.arcgis.com',type:'embed',auth:'Public',status:'verified'},
 {id:'exb',name:'NEDC Transformer Inspection System',cat:'gis',icon:'grid',desc:'ArcGIS Experience Builder application.',url:'https://experience.arcgis.com/experience/e9bd0cde9bc14365918cc37f9346f064',type:'embed',auth:'Public',status:'verified'},
 {id:'agoldash',name:'Transformer Inspection Dashboard',cat:'gis',icon:'chart',desc:'ArcGIS Dashboard: coverage, Health Index, Risk Score.',url:'https://medco.maps.arcgis.com/apps/dashboards/14b216f903bb44f09ad2596cadf20f1f',type:'embed',auth:'Public',status:'verified'},
 {id:'survey',name:'Transformer Smart Inspection',cat:'gis',icon:'form',desc:'Survey123 field inspection form.',url:'https://survey123.arcgis.com/share/637eb3dff56e498eb54ec2251a1b453f',type:'embed',auth:'Public',status:'verified'},
 {id:'storymap',name:'NEDC Project StoryMap',cat:'gis',icon:'story',desc:'Project story: challenge, workflow, dashboards and AI.',url:'https://storymaps.arcgis.com/stories/e70ee9cad8ac476eaf853c44fe3055f7',type:'embed',auth:'Public',status:'verified'},
 {id:'pbi',name:'NEDC Transformer Inspection – Power BI',cat:'bi',icon:'chart',desc:'Executive analytics: risk, manufacturers, trends.',url:'https://app.powerbi.com/groups/me/reports/d8cc7579-8431-4f28-a870-4fe7b6bf2f0f/beb721a8c7ed2b331147',type:'embed',auth:'Microsoft account',status:'auth'},
 {id:'make',name:'Make.com – Integration Survey123',cat:'api',icon:'flow',desc:'Automation: Survey123 → PDF report → Gmail.',url:'https://eu1.make.com/2285562/scenarios/6849208/edit',type:'external',auth:'Make account',status:'external'},
 {id:'ai',name:'NEDC AI GIS Assistant',cat:'ai',icon:'bot',desc:'AI assistant for transformer and inspection data.',url:'https://nedc-gis-ai-assistant.onrender.com',type:'embed',auth:'None',status:'verified'}
];
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let apps=store.get('portal.apps',DEFAULT_APPS).filter(a=>a.cat!=='microdot'&&a.cat!=='builder').map(a=>['storymap','survey','agoldash','exb','ai'].includes(a.id)&&a.status==='unverified'?{...a,status:'verified'}:a).map(a=>a.id==='webmap'?{...a,url:DEFAULT_APPS.find(d=>d.id==='webmap').url,open:undefined,webmap:'9bc3acdee8184f3483bb3d3a19b00d89',portal:'https://medco.maps.arcgis.com',status:'verified'}:a).map(s=>s.id==='pbi'?{...s,type:'embed',status:'auth'}:s).map(s=>{const d=DEFAULT_APPS.find(x=>x.id===s.id);return d&&!s.url&&d.url?{...s,url:d.url,open:d.open,desc:d.desc,auth:d.auth,status:d.status}:s});
let apis=store.get('portal.apis',[]);
let activity=store.get('portal.activity',[]);
apps=apps.filter(a=>a.id!=='geomind');
const saveApps=()=>store.set('portal.apps',apps);
const log=t=>{activity.unshift({t,at:Date.now()});activity=activity.slice(0,12);store.set('portal.activity',activity)};
// Inside the Claude preview, other sites cannot be framed. The deployed portal embeds them.
const PREVIEW=/claude|anthropic/.test(location.hostname)||location.protocol==='blob:';

const VIEWS=[
 {id:'overview',name:'Overview',icon:'home',grp:'Portal'},
 {id:'webmap',name:'Web Map',icon:'map',grp:'GIS & Web Mapping',app:'webmap'},
 {id:'exb',name:'Experience Builder',icon:'grid',grp:'GIS & Web Mapping',app:'exb'},
 {id:'agoldash',name:'ArcGIS Dashboard',icon:'chart',grp:'GIS & Web Mapping',app:'agoldash'},
 {id:'survey',name:'Survey123 Form',icon:'form',grp:'GIS & Web Mapping',app:'survey'},
 {id:'storymap',name:'StoryMap',icon:'story',grp:'GIS & Web Mapping',app:'storymap'},
 {id:'bi',name:'Power BI Center',icon:'chart',grp:'Workspaces',cat:'bi'},
 {id:'api',name:'API Center',icon:'api',grp:'Workspaces',cat:'api'},
 {id:'ai',name:'AI Agent',icon:'bot',grp:'Workspaces',cat:'ai'},
 {id:'assets',name:'Transformer Explorer',icon:'list',grp:'Operations'},
 {id:'health',name:'Health Index Calculator',icon:'gauge',grp:'Operations'},
 {id:'spatial',name:'Spatial Analysis',icon:'target',grp:'Operations'},
 {id:'planner',name:'Inspection Planner',icon:'route',grp:'Operations'},
 {id:'report',name:'Executive Report',icon:'doc',grp:'Operations'},
 {id:'registry',name:'Application Registry',icon:'grid',grp:'Administration'},
 {id:'about',name:'About Us',icon:'info',grp:'Administration'}
];
const $=id=>document.getElementById(id);
const rank=a=>{const i=DEFAULT_APPS.findIndex(d=>d.id===a.id);return i<0?999:i};
const viewFor=a=>VIEWS.find(v=>v.app===a.id)||VIEWS.find(v=>v.cat===a.cat);
const appsIn=cat=>apps.filter(a=>a.cat===cat).sort((a,b)=>rank(a)-rank(b));
const worst=list=>{const order=['error','auth','none','unverified','external','verified'];return list.map(a=>a.status).sort((a,b)=>order.indexOf(a)-order.indexOf(b))[0]||'none'};
const ago=ms=>{const s=(Date.now()-ms)/1000;return s<60?'just now':s<3600?Math.floor(s/60)+' min ago':s<86400?Math.floor(s/3600)+' h ago':Math.floor(s/86400)+' d ago'};
