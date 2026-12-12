// STIS Unified Operations Portal · STIS Assistant: answers questions from the live ArcGIS data.
// ---- STIS Assistant: answers questions from the live ArcGIS data (no external AI server) ----
const AR=t=>/[؀-ۿ]/.test(t||'');
const DIST={Nizwah:['nizwa','nizwah','nazwa','نزوى','نزوي','نزوه'],Sumail:['sumail','samail','smail','سمائل','سمايل','سماءل'],Rustaq:['rustaq','rustaq','الرستاق','رستاق'],Izki:['izki','izkī','إزكي','ازكي','أزكي','إزكى','ازكى','أزكى'],Nakhl:['nakhl','نخل']};
const has=(q,words)=>words.some(w=>q.includes(w));
const L=(ar,en,a)=>a?ar:en;
async function ensureData(){if(!DATA)loadData();for(let k=0;!DATA&&k<200;k++)await new Promise(r=>setTimeout(r,100));return DATA}
function latestList(D){return Object.values(D.latest)}
function txLabel(i){const t=i.tx;return `${t.fac||'—'}${t.nedc?' (ZONE2_'+t.nedc+')':''}`}
function findTX(D,q){
  const m=q.match(/zone2_?(\d+)/i)||q.match(/\b(\d{3,6})\b/);if(!m)return [];
  const id=m[1];return latestList(D).filter(i=>i.tx.nedc===id);
}
function answer(D,raw){
  const q=raw.toLowerCase(),a=AR(raw),Ls=latestList(D),out={t:'',chips:[]};
  const chip=i=>out.chips.push({g:i.TX_GUID,l:txLabel(i),r:i.RISK_SCORE});
  const sortR=arr=>[...arr].sort((x,y)=>(y.RISK_SCORE??-1)-(x.RISK_SCORE??-1));
  const bandName=r=>{const b=band(r);return b?(a?{Low:'منخفض',Medium:'متوسط',High:'مرتفع',Critical:'حرج'}[b[0]]:b[0]):'—'};
  const avg=k=>{const v=D.ins.map(i=>i[k]).filter(x=>x!=null);return v.length?(v.reduce((s,x)=>s+x,0)/v.length).toFixed(1):'—'};
  const total=D.total||D.tx.length;
  // compare two transformers
  const ids=[...raw.matchAll(/zone2_?(\d+)|\b(\d{3,6})\b/gi)].map(m=>m[1]||m[2]);
  if((has(q,['compare','vs','قارن','مقارنة']))&&ids.length>=2){
    const rows=ids.slice(0,2).map(id=>Ls.find(i=>i.tx.nedc===id));
    if(rows.some(r=>!r))return {t:L('ما لقيت فحصاً لأحد المحوّلين. تأكد من رقم NEDC.','I could not find an inspection for one of those transformers. Check the NEDC ID.',a),chips:[]};
    const f=[['HEALTH_IDX',L('مؤشر الصحة','Health Index',a)],['RISK_SCORE',L('درجة الخطورة','Risk Score',a)],['OVERALL',L('الحالة العامة','Overall',a)],['OIL_LEAK',L('تسرب الزيت','Oil leak',a)],['CORROSION',L('التآكل','Corrosion',a)],['BUSHING',L('العوازل','Bushings',a)],['CABLE_COND',L('الكابلات','Cables',a)],['ACTION_REQ',L('الإجراء','Action',a)]];
    out.t=L('مقارنة','Comparison',a)+`: ${txLabel(rows[0])} ↔ ${txLabel(rows[1])}\n`+f.map(([k,l])=>`• ${l}: ${rows[0][k]??'—'} | ${rows[1][k]??'—'}`).join('\n');
    const w=rows[0].RISK_SCORE>=rows[1].RISK_SCORE?rows[0]:rows[1];out.t+='\n'+L(`الأولوية لـ ${txLabel(w)} لأن خطورته أعلى.`,`${txLabel(w)} should come first: its Risk Score is higher.`,a);rows.forEach(chip);return out;
  }
  // single transformer lookup
  const one=findTX(D,raw);
  if(one.length&&!has(q,['compare','قارن'])){const i=one[0];chip(i);
    out.t=`${txLabel(i)} · ${i.tx.dist} · ${i.tx.manu}\n`+[
      [L('مؤشر الصحة','Health Index',a),i.HEALTH_IDX],[L('درجة الخطورة','Risk Score',a),`${i.RISK_SCORE} (${bandName(i.RISK_SCORE)})`],[L('الحالة العامة','Overall condition',a),i.OVERALL],[L('تسرب الزيت','Oil leak',a),i.OIL_LEAK],[L('مستوى الزيت','Oil level',a),i.OIL_LEVEL],[L('التآكل','Corrosion',a),i.CORROSION],[L('العوازل','Bushings',a),i.BUSHING],[L('الكابلات','Cables',a),i.CABLE_COND],[L('علامات حرارة','Heat signs',a),i.HEAT_SIGN],[L('الإجراء المطلوب','Action required',a),i.ACTION_REQ],[L('الأولوية','Priority',a),i.PRIORITY],[L('آخر فحص','Last inspection',a),`${fmtD(i.INSP_DATE)} · ${i.INSP_TYPE} · ${i.INSPECTOR}`]].map(([k,v])=>`• ${k}: ${v??'—'}`).join('\n');
    return out}
  if(!one.length&&(/zone2/i.test(raw)||(/\b\d{3,6}\b/.test(raw)&&raw.trim().length<25)))return {t:L('هذا المحوّل ما عليه فحص مسجّل في Survey123 حتى الآن.','That transformer has no inspection recorded in Survey123 yet.',a),chips:[]};
  // district
  const dk=Object.keys(DIST).find(k=>has(q,DIST[k]));
  if(dk){const n=D.dc[dk]||0,I=Ls.filter(i=>i.tx.dist===dk),crit=I.filter(i=>(i.RISK_SCORE??0)>75);sortR(I).slice(0,5).forEach(chip);
    out.t=L(`منطقة ${({Nizwah:'نزوى',Sumail:'سمائل',Rustaq:'الرستاق',Izki:'إزكي',Nakhl:'نخل'})[dk]}: ${n} محوّل، تم فحص ${I.length} منها.`,`${dk}: ${n} transformers, ${I.length} inspected.`,a)+(I.length?'\n'+L(`متوسط الخطورة ${(I.reduce((s,i)=>s+(i.RISK_SCORE||0),0)/I.length).toFixed(1)}، والحرجة ${crit.length}.`,`Average Risk Score ${(I.reduce((s,i)=>s+(i.RISK_SCORE||0),0)/I.length).toFixed(1)}; ${crit.length} in the Critical band.`,a):'');return out}
  // oil leak
  if(has(q,['oil','leak','تسرب','زيت'])){const I=sortR(Ls.filter(i=>i.OIL_LEAK&&i.OIL_LEAK!=='None'));I.slice(0,8).forEach(chip);
    const c=s=>I.filter(i=>i.OIL_LEAK===s).length;
    out.t=L(`حالات تسرب الزيت في آخر فحص: ${I.length} (شديد ${c('Severe')}، متوسط ${c('Moderate')}، بسيط ${c('Minor')}).`,`Oil leakage in the latest inspection: ${I.length} transformers (Severe ${c('Severe')}, Moderate ${c('Moderate')}, Minor ${c('Minor')}).`,a)+'\n'+I.slice(0,5).map(i=>`• ${txLabel(i)} — ${i.OIL_LEAK}, ${L('مستوى الزيت','oil level',a)} ${i.OIL_LEVEL}, ${L('خطورة','risk',a)} ${i.RISK_SCORE}`).join('\n');return out}
  // manufacturer
  if(has(q,['manufactur','maker','brand','مصنع','الشركة','شركة','مصنّع'])){const m={};Ls.forEach(i=>{const k=i.tx.manu||'Unknown';(m[k]=m[k]||[]).push(i)});
    const rows=Object.entries(m).map(([k,v])=>[k,v.length,v.reduce((s,i)=>s+(i.RISK_SCORE||0),0)/v.length,v.filter(i=>(i.RISK_SCORE??0)>50).length]).sort((x,y)=>y[2]-x[2]);
    out.t=L('متوسط الخطورة حسب الشركة المصنّعة (المحوّلات المفحوصة):','Average Risk Score by manufacturer (inspected transformers):',a)+'\n'+rows.map(r=>`• ${r[0]}: ${r[2].toFixed(1)} · n=${r[1]} · ${L('مرتفع/حرج','High/Critical',a)} ${r[3]}`).join('\n')+'\n'+L(`الأسوأ: ${rows[0][0]}، لكن العينة صغيرة (${rows[0][1]}) فخذ النتيجة بحذر.`,`Worst: ${rows[0][0]}, but the sample is small (n=${rows[0][1]}), so treat it with care.`,a);
    sortR(m[rows[0][0]]).forEach(chip);return out}
  // shutdown
  if(has(q,['shutdown','shut down','إيقاف','ايقاف','فصل'])){const I=sortR(Ls.filter(i=>i.SHUTDOWN_==='Immediate'));I.forEach(chip);
    out.t=L(`${I.length} محوّلات تحتاج إيقافاً فورياً حسب آخر فحص.`,`${I.length} transformers need an immediate shutdown according to their latest inspection.`,a);return out}
  // data quality
  if(has(q,['quality','missing','جودة','ناقص','مفقود'])){
    const noOverall=Ls.filter(i=>!i.OVERALL),noId=D.tx.filter(t=>!t.nedc).length,mismatch=Ls.filter(i=>{const b=band(i.RISK_SCORE);return b&&i.PRIORITY&&b[0]!==i.PRIORITY});
    mismatch.forEach(chip);
    out.t=L('فحص جودة البيانات:','Data quality check:',a)+'\n'+[
      L(`• فحوصات بدون الحالة العامة: ${noOverall.length}`,`• Inspections without Overall condition: ${noOverall.length}`,a),
      D.live||D.tx.every(t=>'nedc' in t)?L(`• محوّلات بدون رقم NEDC: ${noId}`,`• Transformers without an NEDC ID: ${noId}`,a):'',
      L(`• فحوصات تختلف فيها الأولوية عن فئة الخطورة المحسوبة: ${mismatch.length}`,`• Inspections whose Priority differs from the calculated Risk band: ${mismatch.length}`,a),
      ...mismatch.slice(0,5).map(i=>`   – ${txLabel(i)}: ${L('خطورة','risk',a)} ${i.RISK_SCORE} (${bandName(i.RISK_SCORE)}) ↔ ${L('أولوية','priority',a)} ${i.PRIORITY}`)
    ].filter(Boolean).join('\n')+'\n'+L('الأولوية والإجراء يعكسان تقدير المفتش، وقد يختلفان عن الخطورة المحسوبة.','Priority and Action reflect the inspector’s judgement and can differ from the calculated Risk Score.',a);return out}
  // latest
  if(has(q,['latest','recent','last','آخر','اخر','أحدث','احدث'])){const I=D.ins.slice(0,6);I.forEach(chip);
    out.t=L('آخر الفحوصات:','Latest inspections:',a)+'\n'+I.map(i=>`• ${fmtD(i.INSP_DATE)} — ${txLabel(i)} · ${i.INSP_TYPE} · ${L('خطورة','risk',a)} ${i.RISK_SCORE} · ${i.INSPECTOR}`).join('\n');return out}
  // highest / critical / plan
  if(has(q,['critical','highest','top','worst','priority','plan','recommend','حرج','أعلى','اعلى','خطور','أخطر','اخطر','أولوية','اولوية','خطة','توصي'])){
    const crit=has(q,['critical','حرج'])&&!has(q,['highest','أعلى','اعلى']);
    const I=sortR(crit?Ls.filter(i=>(i.RISK_SCORE??0)>75):Ls).slice(0,crit?20:5);I.forEach(chip);
    out.t=(crit?L(`المحوّلات في فئة الخطورة الحرجة (76–100): ${I.length}`,`Transformers in the Critical band (76–100): ${I.length}`,a):L('أعلى المحوّلات خطورة:','Highest-risk transformers:',a))+'\n'+I.map((i,n)=>`${n+1}. ${txLabel(i)} · ${i.tx.dist} — ${L('خطورة','risk',a)} ${i.RISK_SCORE}, ${i.ACTION_REQ}${i.SHUTDOWN_==='Immediate'?L(' · إيقاف فوري',' · immediate shutdown',a):''}`).join('\n');return out}
  // summary (default for summary words)
  if(has(q,['summary','overview','status','report','ملخص','تنفيذي','وضع','تقرير','عام'])||q.trim().length<3){
    const cnt=b=>Ls.filter(i=>band(i.RISK_SCORE)===b).length,top=sortR(Ls)[0];if(top)chip(top);
    out.t=L('الملخص التنفيذي:','Executive summary:',a)+'\n'+[
      L(`• إجمالي المحوّلات: ${total}`,`• Total transformers: ${total}`,a),
      L(`• المفحوصة: ${Ls.length}، وغير المفحوصة: ${total-Ls.length}`,`• Inspected: ${Ls.length}; not inspected: ${total-Ls.length}`,a),
      L(`• متوسط مؤشر الصحة ${avg('HEALTH_IDX')} ومتوسط الخطورة ${avg('RISK_SCORE')}`,`• Average Health Index ${avg('HEALTH_IDX')}, average Risk Score ${avg('RISK_SCORE')}`,a),
      L(`• الخطورة: حرج ${cnt(BANDS[3])}، مرتفع ${cnt(BANDS[2])}، متوسط ${cnt(BANDS[1])}، منخفض ${cnt(BANDS[0])}`,`• Risk bands: Critical ${cnt(BANDS[3])}, High ${cnt(BANDS[2])}, Medium ${cnt(BANDS[1])}, Low ${cnt(BANDS[0])}`,a),
      L(`• تسرب زيت في آخر فحص: ${Ls.filter(i=>i.OIL_LEAK&&i.OIL_LEAK!=='None').length}`,`• Oil leakage in latest inspection: ${Ls.filter(i=>i.OIL_LEAK&&i.OIL_LEAK!=='None').length}`,a),
      top?L(`• الأعلى خطورة: ${txLabel(top)} بدرجة ${top.RISK_SCORE}`,`• Highest risk: ${txLabel(top)} at ${top.RISK_SCORE}`,a):''
    ].filter(Boolean).join('\n');return out}
  return {t:L((aiOn()?'':'تلميح: اربط نموذج ذكاء اصطناعي من AI settings فوق عشان تسأل أي سؤال بأسلوبك.\n\n')+'أقدر أجاوب عن: الملخص التنفيذي، أعلى المحوّلات خطورة، المحوّلات الحرجة، تسرب الزيت، الشركات المصنّعة، جودة البيانات، آخر الفحوصات، الإيقاف الفوري، أي منطقة (نزوى، سمائل، الرستاق، إزكي، نخل)، أو محوّل برقم NEDC مثل 8132، أو مقارنة محوّلين مثل "قارن 8132 و 7940".',
    (aiOn()?'':'Tip: connect an AI model in AI settings above to ask anything in your own words.\n\n')+'I can answer about: executive summary, highest-risk transformers, critical transformers, oil leakage, manufacturers, data quality, latest inspections, immediate shutdowns, any district (Nizwah, Sumail, Rustaq, Izki, Nakhl), a transformer by NEDC ID such as 8132, or a comparison such as "compare 8132 and 7940".',a),chips:[]};
}

const AI_CHIPS=['Executive summary','Highest-risk transformers','Critical transformers','Oil leakage','Manufacturers','Data quality','الملخص التنفيذي','حالات تسرب الزيت','نزوى'];
let AITAB=store.get('portal.aitab2','stis'),AIBUSY=false;
function aiView(){
  const a=apps.find(x=>x.id==='ai')||appsIn('ai')[0];
  const head=`<h1>AI Agent</h1><p class="lead">The STIS Assistant answers questions from the live transformer and inspection data in ArcGIS Online, in English or Arabic.</p>
  <div class="tabs"><button data-aitab="stis" class="${AITAB==='stis'?'on':''}">STIS Assistant</button><button data-aitab="app" class="${AITAB==='app'?'on':''}">NEDC AI GIS Assistant</button></div>`;
  if(AITAB==='app') return head+`<div class="wshead"><div class="ico">${ic('bot')}</div><div><b>${esc(a.name)}</b><div class="note">${esc(a.url)}</div></div>${pill(a.status)}<div class="sp"><a class="btn" href="${esc(a.url)}" target="_blank" rel="noopener">${ic('ext')}Open in new tab</a><button class="btn" data-full="fr">${ic('full')}Full screen</button></div></div><div class="frame" id="fr">${frameFor(a)}</div>`;
  const src=DATA?(DATA.live?'<span class="dot" style="background:var(--ok)"></span>Live ArcGIS data':'<span class="dot" style="background:var(--warn)"></span>Data snapshot of '+fmtT(DATA.at)):'Loading data…';
  return head+aiSettings()+`<div class="card chat" style="padding:0"><div class="wshead" style="padding:14px 16px;margin:0;border-bottom:1px solid var(--line)"><div class="ico">${ic('bot')}</div><div><b>STIS Assistant</b> ${aiOn()?'<span class="tg" style="--c:var(--acc)">AI</span>':''}<div class="note" style="display:flex;gap:6px;align-items:center">${src}</div></div><button class="btn" id="chatClear" style="margin-left:auto;height:34px">Clear</button></div>
  <div class="msgs" id="msgs">${chats.length?chats.map(chatMsg).join(''):`<div class="m a">Hello. Ask me about transformers, inspections, risk, districts or manufacturers. You can also type a transformer's NEDC ID, for example 8132.<div dir="rtl" style="margin-top:6px">مرحباً، اسألني عن المحوّلات والفحوصات والخطورة والمناطق والشركات المصنّعة، أو اكتب رقم NEDC لأي محوّل.</div></div>`}${AIBUSY?'<div class="m a note">Reading the data…</div>':''}</div>
  <div class="tabs scroll" style="padding:0 12px;margin:0;flex-wrap:nowrap">${AI_CHIPS.map(c=>`<button data-chip="${esc(c)}" style="height:34px;flex:none">${esc(c)}</button>`).join('')}</div>
  <form class="compose" id="chatForm"><input id="chatIn" placeholder="Ask about transformers, risk, districts… / اسأل عن المحوّلات" aria-label="Message" ${AIBUSY?'disabled':''}><button class="btn pri" ${AIBUSY?'disabled':''}>Send</button></form></div>`;
}
const rtl=t=>AR(t)?' dir="rtl"':'';
// Minimal, safe Markdown: text is escaped first, then **bold**, `code`, headings, bullet and numbered lists, and simple tables.
function md(t){
  const lines=esc(t||'').split('\n');let out='',list=null,tbl=[];
  const inl=x=>x.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<code>$1</code>');
  const flushT=()=>{if(!tbl.length)return;const rows=tbl.filter(r=>!/^\|?\s*:?-{2,}/.test(r)).map(r=>r.replace(/^\||\|$/g,'').split('|').map(c=>inl(c.trim())));out+=`<div class="scroll"><table>${rows.map((r,k)=>`<tr>${r.map(c=>k?`<td>${c}</td>`:`<th>${c}</th>`).join('')}</tr>`).join('')}</table></div>`;tbl=[]};
  const flushL=()=>{if(list){out+=`</${list}>`;list=null}};
  for(const l of lines){
    if(/^\s*\|.*\|\s*$/.test(l)){flushL();tbl.push(l.trim());continue}flushT();
    let m;
    if(m=l.match(/^\s*(?:[-*•])\s+(.*)/)){if(list!=='ul'){flushL();out+='<ul>';list='ul'}out+=`<li>${inl(m[1])}</li>`}
    else if(m=l.match(/^\s*\d+[.)]\s+(.*)/)){if(list!=='ol'){flushL();out+='<ol>';list='ol'}out+=`<li>${inl(m[1])}</li>`}
    else if(m=l.match(/^#{1,4}\s+(.*)/)){flushL();out+=`<p><b>${inl(m[1])}</b></p>`}
    else if(l.trim()===''){flushL()}
    else{flushL();out+=`<p>${inl(l)}</p>`}
  }
  flushT();flushL();return out;
}
function chatMsg(m){
  if(m.r==='u')return `<div class="m u"${rtl(m.t)}>${esc(m.t)}</div>`;
  const ch=(m.chips||[]).slice(0,10).map(c=>`<button class="btn" style="height:32px;font-size:13px" data-goto="${esc(c.g)}">${esc(c.l)}${c.r!=null?` · ${esc(c.r)}`:''}</button>`).join('');
  return `<div class="m a"><div class="md"${rtl(m.t)}>${md(m.t)}</div>${ch?`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">${ch}</div><div class="note" style="margin-top:6px">${AR(m.t)?'اضغط على محوّل لعرضه على الخريطة':'Select a transformer to show it on the map'}</div>`:''}</div>`;
}
async function askAI(question){
  if(AIBUSY||!question)return;
  chats.push({r:'u',t:question});AIBUSY=true;route();
  const D=await ensureData();
  let r;
  if(aiOn()){try{r=await llmAnswer(question)}catch(e){r=answer(D,question);r.t=(AR(question)?'تعذّر الوصول لنموذج الذكاء الاصطناعي ('+e.message+'). هذا جواب من القواعد المدمجة:\n\n':'The AI model could not be reached ('+e.message+'). Answer from the built-in rules:\n\n')+r.t}}
  else r=answer(D,question);
  chats.push({r:'a',t:r.t,chips:r.chips,ai:!!r.ai});
  AIBUSY=false;store.set('portal.chat2',chats.slice(-40));route();
}
