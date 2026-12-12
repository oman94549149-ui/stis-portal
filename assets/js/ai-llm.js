// STIS Unified Operations Portal · AI model connection for the STIS Assistant.
// The API key is typed by the user and kept only in this browser (localStorage). It is never written into the code or the repository.
const AI_PROVIDERS={
 groq:{name:'Groq',model:'openai/gpt-oss-120b',keyUrl:'https://console.groq.com/keys',url:'https://api.groq.com/openai/v1/chat/completions'},
 gemini:{name:'Google Gemini',model:'gemini-2.5-flash',keyUrl:'https://aistudio.google.com/apikey'},
 server:{name:'Portal server (/api/chat)',model:'set on the server',keyUrl:''}
};
const aiCfg=()=>store.get('portal.ai',{provider:'none',key:'',model:''});
function aiSave(c){store.set('portal.ai',c)}
const aiOn=()=>{const c=aiCfg();return c.provider==='server'||(c.provider&&c.provider!=='none'&&c.key)};
async function llmCall(c,messages,maxTokens=900){
  if(c.provider==='groq'){
    const r=await fetch(AI_PROVIDERS.groq.url,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+c.key},body:JSON.stringify({model:c.model||AI_PROVIDERS.groq.model,messages,temperature:0.2,max_tokens:maxTokens})});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error?.message||'HTTP '+r.status);return j.choices?.[0]?.message?.content||'';
  }
  if(c.provider==='gemini'){
    const sys=messages.filter(m=>m.role==='system').map(m=>m.content).join('\n\n');
    const contents=messages.filter(m=>m.role!=='system').map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]}));
    const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(c.model||AI_PROVIDERS.gemini.model)}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':c.key},body:JSON.stringify({systemInstruction:{parts:[{text:sys}]},contents,generationConfig:{temperature:0.2,maxOutputTokens:maxTokens}})});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error?.message||'HTTP '+r.status);return (j.candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('');
  }
  if(c.provider==='server'){
    const r=await fetch('api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages,max_tokens:maxTokens})});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'HTTP '+r.status);return j.content||'';
  }
  throw new Error('No AI model configured');
}
async function llmPing(c){const t=await llmCall(c,[{role:'user',content:'Reply with the single word OK.'}],20);if(!t)throw new Error('Empty reply');return t}
// Compact, factual context built from the live data. The model is told to use nothing else.
function buildContext(D,question){
  const Ls=Object.values(D.latest),total=D.total||D.tx.length,r1=v=>v==null?'':Math.round(v*10)/10;
  const avg=k=>{const v=D.ins.map(i=>i[k]).filter(x=>x!=null);return v.length?r1(v.reduce((a,b)=>a+b,0)/v.length):'n/a'};
  const dist=Object.entries(D.dc).map(([d,n])=>{const I=Ls.filter(i=>i.tx.dist===d);return `${d}: ${n} transformers, ${I.length} inspected${I.length?', average risk '+r1(I.reduce((s,i)=>s+(i.RISK_SCORE||0),0)/I.length):''}`}).join('\n');
  const man={};D.tx.forEach(t=>{if(!t.manu)return;const m=man[t.manu]=man[t.manu]||{n:0,r:[]};m.n++});Ls.forEach(i=>{const m=man[i.tx.manu||'Unknown']=man[i.tx.manu||'Unknown']||{n:0,r:[]};m.r.push(i.RISK_SCORE||0)});
  const manS=Object.entries(man).map(([k,v])=>`${k}: ${v.n||'?'} in network, ${v.r.length} inspected${v.r.length?', average risk '+r1(v.r.reduce((a,b)=>a+b,0)/v.r.length):''}`).join('\n');
  const cols=['NEDC_ID','FACILITYID','DISTRICT','MANUFACTURER','RATED_KVA','INSP_DATE','INSP_TYPE','INSPECTOR','OVERALL','OIL_LEAK','OIL_LEVEL','CORROSION','BUSHING','CABLE','HEAT','HEALTH_IDX','RISK_SCORE','PRIORITY','ACTION_REQ','SHUTDOWN'];
  const ins=Ls.sort((a,b)=>(b.RISK_SCORE||0)-(a.RISK_SCORE||0)).map(i=>[i.tx.nedc?'ZONE2_'+i.tx.nedc:'(none)',i.tx.fac,i.tx.dist,i.tx.manu,i.tx.kva??'',new Date(i.INSP_DATE).toISOString().slice(0,10),i.INSP_TYPE,i.INSPECTOR,i.OVERALL,i.OIL_LEAK,i.OIL_LEVEL,i.CORROSION,i.BUSHING,i.CABLE_COND,i.HEAT_SIGN,i.HEALTH_IDX,i.RISK_SCORE,i.PRIORITY,i.ACTION_REQ,i.SHUTDOWN_||''].map(v=>v??'').join(' | ')).join('\n');
  // transformers the question mentions by number (inspected or not)
  const ids=[...new Set([...(question||'').matchAll(/(?:zone2_?)?\b(\d{3,6})\b/gi)].map(m=>m[1]))].slice(0,10);
  const hits=ids.flatMap(id=>D.tx.filter(t=>t.nedc===id)).map(t=>`ZONE2_${t.nedc} | ${t.fac||''} | ${t.dist||''} | ${t.manu||''} | ${t.kva??''} kVA | age ${t.age??'?'} | ${D.latest[t.gid]?'inspected':'not inspected'} | lon ${t.x?.toFixed(5)}, lat ${t.y?.toFixed(5)}`).join('\n');
  return `DATA (NEDC transformer network, ${D.live?'live from ArcGIS Online':'snapshot'}, read ${new Date(D.at).toISOString().slice(0,16).replace('T',' ')} UTC)
Definitions: Health Index 0–100 (higher is better). Risk Score = 100 − Health Index. StoryMap risk bands: Low 0–25, Medium 26–50, High 51–75, Critical 76–100. The web map shows Critical at Risk Score 80 or above. Priority and Action Required are the inspector's judgement and can differ from the calculated risk.
Totals: ${total} transformers; ${Ls.length} inspected (latest inspection per transformer); ${total-Ls.length} not inspected; ${D.ins.length} inspection records. Average Health Index ${avg('HEALTH_IDX')}; average Risk Score ${avg('RISK_SCORE')}.
By district:
${dist}
By manufacturer:
${manS}
Latest inspection of every inspected transformer (${cols.join(' | ')}):
${ins}
${hits?'Transformers mentioned in the question:\n'+hits:''}`;
}
const AI_SYSTEM=`You are the STIS Assistant inside the NEDC Smart Transformer Inspection System portal (Oman).
Answer questions about the transformer network using ONLY the DATA block. Never invent numbers, transformers or inspections. If the DATA does not contain the answer, say so plainly and suggest what data would be needed.
You may explain general concepts (Health Index, Risk Score, oil leakage, corrosion, maintenance practice) from general engineering knowledge, and say when you are doing so.
Reply in the language of the question (Arabic or English). Be concise and well structured: short paragraphs or bullet points. Use numbers exactly as in DATA.
Whenever you mention a specific transformer, write its NEDC ID in the form ZONE2_<number> so the portal can link it on the map.`;
async function llmAnswer(question){
  const D=await ensureData(),c=aiCfg();
  const hist=chats.filter(m=>m.r==='u'||m.r==='a').slice(-7,-1).map(m=>({role:m.r==='u'?'user':'assistant',content:m.t}));
  const text=await llmCall(c,[{role:'system',content:AI_SYSTEM+'\n\n'+buildContext(D,question+' '+hist.map(h=>h.content).join(' '))},...hist,{role:'user',content:question}]);
  const ids=[...new Set([...text.matchAll(/ZONE2_(\d+)/g)].map(m=>m[1]))];
  const chips=ids.map(id=>Object.values(D.latest).find(i=>i.tx.nedc===id)||D.tx.find(t=>t.nedc===id)).filter(Boolean).slice(0,10).map(x=>x.TX_GUID?{g:x.TX_GUID,l:txLabel(x),r:x.RISK_SCORE}:{g:x.gid,l:`${x.fac||'TX'} (ZONE2_${x.nedc})`,r:null}).filter(c=>c.g);
  return {t:text.trim(),chips,ai:true};
}
function aiSettings(){
  const c=aiCfg(),p=AI_PROVIDERS[c.provider];
  return `<details class="card f" id="aiSet" ${aiOn()?'':'open'} style="margin-bottom:14px"><summary style="cursor:pointer;font-weight:600">AI settings · ${aiOn()?`<span style="color:var(--ok)">${esc(p.name)} · ${esc(c.model||p.model)}</span>`:'<span style="color:var(--warn)">not connected: answers use built-in rules only</span>'}</summary>
  <p class="note" style="margin:10px 0 0">Connect a language model so the assistant can answer any question about the data, in English or Arabic, like a chatbot. Groq and Google Gemini both offer free API keys.</p>
  <div class="exf"><div><label for="aiP">Provider</label><select id="aiP">${[['none','Built-in rules (no AI)'],['groq','Groq'],['gemini','Google Gemini'],['server','Portal server (/api/chat)']].map(([v,l])=>`<option value="${v}" ${v===c.provider?'selected':''}>${l}</option>`).join('')}</select></div>
  <div><label for="aiK">API key</label><input id="aiK" type="password" autocomplete="off" value="${esc(c.key)}" placeholder="${c.provider==='server'?'Kept on the server':'Paste your key'}"></div>
  <div><label for="aiM">Model</label><input id="aiM" value="${esc(c.model||p?.model||'')}" placeholder="${esc(p?.model||'')}"></div></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;align-items:center"><button class="btn pri" data-ai="save">Save and test</button><button class="btn" data-ai="clear">Remove key</button>
  <span class="note">Get a free key: <a href="https://console.groq.com/keys" target="_blank" rel="noopener">Groq</a> · <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a></span><span id="aiMsg" class="note"></span></div>
  <p class="note" style="margin:10px 0 0">The key is saved only in this browser and sent only to the provider you choose. Do not save it on a shared computer. The model receives a summary of the transformer data with each question.</p></details>`;
}
document.addEventListener('change',e=>{if(e.target.id==='aiP'){const p=AI_PROVIDERS[e.target.value];$('aiM').value=p?.model||'';$('aiK').placeholder=e.target.value==='server'?'Kept on the server':'Paste your key'}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-ai]');if(!b)return;
  if(b.dataset.ai==='clear'){aiSave({provider:'none',key:'',model:''});route();return}
  const c={provider:$('aiP').value,key:$('aiK').value.trim(),model:$('aiM').value.trim()};
  if(c.provider!=='none'&&c.provider!=='server'&&!c.key){$('aiMsg').textContent='Paste an API key first.';return}
  $('aiMsg').textContent='Testing…';
  try{if(c.provider!=='none')await llmPing(c);aiSave(c);$('aiMsg').innerHTML='<span style="color:var(--ok)">Connected.</span>';setTimeout(route,700)}
  catch(err){$('aiMsg').innerHTML=`<span style="color:var(--err)">${esc(err.message)}</span>`}
});
