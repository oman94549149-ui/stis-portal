// STIS Unified Operations Portal · Executive Report: a printable summary with recommendations drawn from the data.
function reportData(){
  const D=DATA,Ls=Object.values(D.latest),total=D.total||D.tx.length,avg=k=>{const v=D.ins.map(i=>i[k]).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const sorted=[...Ls].sort((a,b)=>(b.RISK_SCORE||0)-(a.RISK_SCORE||0));
  const crit=sorted.filter(i=>(i.RISK_SCORE??0)>75),shut=sorted.filter(i=>i.SHUTDOWN_==='Immediate'),severeOil=Ls.filter(i=>i.OIL_LEAK==='Severe');
  const mismatch=Ls.filter(i=>{const b=band(i.RISK_SCORE);return b&&i.PRIORITY&&b[0]!==i.PRIORITY});
  const cov=Object.entries(D.dc).map(([d,n])=>[d,n,Ls.filter(i=>i.tx.dist===d).length]).sort((a,b)=>a[2]/a[1]-b[2]/b[1]);
  const man={};Ls.forEach(i=>{const k=i.tx.manu||'Unknown';(man[k]=man[k]||[]).push(i.RISK_SCORE||0)});
  const manR=Object.entries(man).map(([k,v])=>[k,v.length,v.reduce((a,b)=>a+b,0)/v.length]).sort((a,b)=>b[2]-a[2]);
  const recs=[];
  if(shut.length)recs.push(`<b>Isolate ${shut.length} transformer${shut.length>1?'s':''} now.</b> Their latest inspection calls for an immediate shutdown: ${shut.map(i=>esc(txLabel(i))).join(', ')}.`);
  if(crit.length)recs.push(`<b>Schedule work on ${crit.length} transformer${crit.length>1?'s':''} in the Critical band (Risk Score 76–100).</b> The Inspection Planner orders them into one route.`);
  if(severeOil.length)recs.push(`<b>Treat ${severeOil.length} severe oil leak${severeOil.length>1?'s':''} as a priority:</b> all of them also show a very low oil level.`.replace(' all of them also show a very low oil level',severeOil.every(i=>i.OIL_LEVEL==='Very Low')?' all of them also show a very low oil level':''));
  if(mismatch.length)recs.push(`<b>Review ${mismatch.length} inspection${mismatch.length>1?'s':''} where the inspector's priority differs from the calculated risk band,</b> for example ${esc(txLabel(mismatch[0]))}: Risk Score ${mismatch[0].RISK_SCORE} (${band(mismatch[0].RISK_SCORE)[0]}) recorded as ${esc(mismatch[0].PRIORITY)} priority.`);
  if(cov.length)recs.push(`<b>Extend inspection coverage.</b> ${Ls.length} of ${total} transformers (${(Ls.length/total*100).toFixed(1)}%) have been inspected. The lowest coverage is in ${cov.slice(0,2).map(([d,n,k])=>`${esc(d)} (${k} of ${n})`).join(' and ')}.`);
  if(manR.length&&manR[0][1]<5)recs.push(`<b>Treat manufacturer comparisons with care.</b> ${esc(manR[0][0])} has the highest average risk (${manR[0][2].toFixed(1)}) but only ${manR[0][1]} inspected unit${manR[0][1]>1?'s':''}.`);
  return {D,Ls,total,avg,sorted,crit,shut,severeOil,mismatch,cov,manR,recs};
}
function reportView(){
  if(!DATA){loadData().then(()=>{if(location.hash.slice(1)==='report')route()});return `<h1>Executive Report</h1><div class="card note">Loading transformer data…</div>`}
  const R=reportData(),{D,Ls,total,avg,sorted,crit,shut,cov,manR,recs}=R;
  return `<div class="noprint wshead"><div class="sp" style="margin-left:0"><button class="btn pri" data-rp="pdf">Download PDF</button><button class="btn" data-rp="print">Print</button><span class="note" id="rpMsg"></span></div></div>
  <article class="report card" id="rpDoc">
   <div class="rhead"><img src="assets/img/stis-logo.webp" alt="STIS" class="rlogo"><div><h1 style="margin:0">Transformer Inspection · Executive Report</h1><p class="note" style="margin:4px 0 0">NEDC · ${new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})} · ${D.live?'Live data from ArcGIS Online, '+fmtT(D.at):'Data snapshot of '+fmtT(D.at)}</p></div></div>
   <h2>Key figures</h2>
   <div class="grid k6 rk">${[[total,'Transformers'],[Ls.length,'Inspected'],[avg('HEALTH_IDX')?.toFixed(1)??'—','Average Health Index'],[avg('RISK_SCORE')?.toFixed(1)??'—','Average Risk Score'],[crit.length,'Critical risk'],[shut.length,'Immediate shutdown']].map(([v,l])=>`<div class="card kpi"><div class="v">${v}</div><div class="l">${l}</div></div>`).join('')}</div>
   <h2>Recommendations</h2><ol class="recs">${recs.map(r=>`<li>${r}</li>`).join('')}</ol>
   <h2>Transformers requiring action</h2>
   <table><thead><tr><th>Transformer</th><th>District</th><th>Health</th><th>Risk</th><th>Priority</th><th>Action required</th><th>Shutdown</th><th>Inspected</th></tr></thead><tbody>
   ${sorted.filter(i=>(i.RISK_SCORE??0)>50||i.SHUTDOWN_==='Immediate').map(i=>`<tr><td><b>${esc(txLabel(i))}</b></td><td>${esc(i.tx.dist)}</td><td>${i.HEALTH_IDX??'—'}</td><td>${tag(i.RISK_SCORE,(band(i.RISK_SCORE)||BANDS[0])[3])}</td><td>${esc(i.PRIORITY||'—')}</td><td>${esc(i.ACTION_REQ||'—')}</td><td>${esc(i.SHUTDOWN_||'—')}</td><td>${fmtD(i.INSP_DATE)}</td></tr>`).join('')}</tbody></table>
   <div class="grid two" style="margin-top:20px"><div><h2>Inspection coverage by district</h2>${bars(cov.map(([d,n,k])=>[`${d} · ${k}/${n}`,+(k/n*100).toFixed(1),'var(--acc)']),100).replace(/<b>([\d.]+)<\/b>/g,'<b>$1%</b>')}</div>
   <div><h2>Risk Score bands</h2>${bars(BANDS.map(b=>[b[0],Ls.filter(i=>band(i.RISK_SCORE)===b).length,b[3]]),Ls.length)}<p class="note">Risk Score = 100 − Health Index</p></div></div>
   <h2>Average risk by manufacturer</h2><table><thead><tr><th>Manufacturer</th><th>Inspected units</th><th>Average Risk Score</th></tr></thead><tbody>${manR.map(([m,n,v])=>`<tr><td>${esc(m)}</td><td>${n}</td><td>${v.toFixed(1)}</td></tr>`).join('')}</tbody></table>
   <p class="note" style="margin-top:24px">Source: NEDC_Transformer_Inspection_System feature service (ArcGIS Online), layers TX and Inspections. Priority and action fields reflect the inspector's judgement; Risk bands follow Risk Score = 100 − Health Index.</p>
  </article>`;
}
function rpPrint(btn){
  if(btn.dataset.rp==='print'){try{window.print()}catch(e){}$('rpMsg').textContent='If no print window opens, use Download PDF.';return}
  rpPDF(btn);
}
function loadScript(src){return new Promise((ok,no)=>{if(document.querySelector(`script[src="${src}"]`))return ok();const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('Could not load the PDF tool'));document.head.appendChild(s)})}
function logoPNG(){return new Promise(ok=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0);ok({d:c.toDataURL('image/png'),w:c.width,h:c.height})};im.onerror=()=>ok(null);im.src='assets/img/stis-logo.webp'})}
async function rpPDF(btn){
  const msg=$('rpMsg');btn.disabled=true;msg.textContent='Building the PDF…';
  try{
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js');
    const {jsPDF}=window.jspdf,R=reportData(),D=R.D,doc=new jsPDF({unit:'mm',format:'a4'}),W=210,M=14;
    const txt=h=>String(h).replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
    const NAVY=[11,37,69],ACC=[59,130,246],MUTE=[100,110,125];
    const lg=await logoPNG();let y=M;
    if(lg){const h=18,w=h*lg.w/lg.h;doc.addImage(lg.d,'PNG',M,y,w,h)}
    doc.setFont('helvetica','bold');doc.setFontSize(16);doc.setTextColor(...NAVY);doc.text('Transformer Inspection · Executive Report',lg?M+44:M,y+8);
    doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(...MUTE);
    doc.text(`NEDC · ${new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})} · ${D.live?'Live data from ArcGIS Online, '+fmtT(D.at):'Data snapshot of '+fmtT(D.at)}`,lg?M+44:M,y+14);
    y+=24;doc.setDrawColor(220,225,232);doc.line(M,y,W-M,y);y+=7;
    const H=t=>{if(y>270){doc.addPage();y=M}doc.setFont('helvetica','bold');doc.setFontSize(12);doc.setTextColor(...NAVY);doc.text(t,M,y);y+=6};
    H('Key figures');
    const k=[[R.total,'Transformers'],[R.Ls.length,'Inspected'],[R.avg('HEALTH_IDX')?.toFixed(1)??'—','Average Health Index'],[R.avg('RISK_SCORE')?.toFixed(1)??'—','Average Risk Score'],[R.crit.length,'Critical risk'],[R.shut.length,'Immediate shutdown']];
    const cw=(W-2*M-10)/3;k.forEach(([v,l],n)=>{const x=M+(n%3)*(cw+5),yy=y+Math.floor(n/3)*18;doc.setDrawColor(220,225,232);doc.roundedRect(x,yy,cw,15,2,2);doc.setFont('helvetica','bold');doc.setFontSize(14);doc.setTextColor(20,24,32);doc.text(String(v),x+4,yy+7);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(...MUTE);doc.text(l,x+4,yy+12)});
    y+=40;H('Recommendations');
    doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(20,24,32);
    R.recs.forEach((r,n)=>{const lines=doc.splitTextToSize(`${n+1}. ${txt(r)}`,W-2*M);if(y+lines.length*4.6>285){doc.addPage();y=M}doc.text(lines,M,y);y+=lines.length*4.6+2});
    y+=3;H('Transformers requiring action');
    doc.autoTable({startY:y,margin:{left:M,right:M},styles:{fontSize:8,cellPadding:1.8},headStyles:{fillColor:NAVY},
      head:[['Transformer','District','Health','Risk','Priority','Action required','Shutdown','Inspected']],
      body:R.sorted.filter(i=>(i.RISK_SCORE??0)>50||i.SHUTDOWN_==='Immediate').map(i=>[txLabel(i),i.tx.dist,i.HEALTH_IDX??'—',i.RISK_SCORE??'—',i.PRIORITY||'—',i.ACTION_REQ||'—',i.SHUTDOWN_||'—',fmtD(i.INSP_DATE)]),
      didParseCell:d=>{if(d.section==='body'&&d.column.index===3){const b=band(+d.cell.raw);if(b){d.cell.styles.textColor=b[3];d.cell.styles.fontStyle='bold'}}}});
    y=doc.lastAutoTable.finalY+8;H('Inspection coverage by district');
    doc.autoTable({startY:y,margin:{left:M,right:M},styles:{fontSize:8.5,cellPadding:1.8},headStyles:{fillColor:NAVY},head:[['District','Transformers','Inspected','Coverage']],body:R.cov.map(([d,n,k])=>[d,n,k,(k/n*100).toFixed(1)+'%'])});
    y=doc.lastAutoTable.finalY+8;H('Risk Score bands (Risk Score = 100 − Health Index)'.replace('−','-'));
    doc.autoTable({startY:y,margin:{left:M,right:M},styles:{fontSize:8.5,cellPadding:1.8},headStyles:{fillColor:NAVY},head:[['Band','Range','Transformers']],body:BANDS.map(b=>[b[0],`${b[1]===0?0:b[1]+1}-${Math.min(b[2],100)}`,R.Ls.filter(i=>band(i.RISK_SCORE)===b).length])});
    y=doc.lastAutoTable.finalY+8;H('Average risk by manufacturer');
    doc.autoTable({startY:y,margin:{left:M,right:M},styles:{fontSize:8.5,cellPadding:1.8},headStyles:{fillColor:NAVY},head:[['Manufacturer','Inspected units','Average Risk Score']],body:R.manR.map(([m,n,v])=>[m,n,v.toFixed(1)])});
    y=doc.lastAutoTable.finalY+8;if(y>275){doc.addPage();y=M}
    doc.setFont('helvetica','normal');doc.setFontSize(7.5);doc.setTextColor(...MUTE);
    doc.text(doc.splitTextToSize("Source: NEDC_Transformer_Inspection_System feature service (ArcGIS Online), layers TX and Inspections. Priority and action fields reflect the inspector's judgement; risk bands follow Risk Score = 100 - Health Index.",W-2*M),M,y);
    const n=doc.getNumberOfPages();for(let p=1;p<=n;p++){doc.setPage(p);doc.setFontSize(7.5);doc.setTextColor(...MUTE);doc.text(`STIS · Smart Transformer Inspection System · page ${p} of ${n}`,W/2,292,{align:'center'})}
    const name=`STIS-Executive-Report-${new Date().toLocaleDateString('en-CA')}.pdf`;
    if(btn.dataset.test){btn.dataset.out=String(doc.output('blob').size+'|'+n);msg.textContent='Test build OK';}
    else{doc.save(name);msg.textContent=`Saved ${name}`}
  }catch(e){msg.textContent=PREVIEW?'Downloads are blocked in this preview. Open the portal link in Chrome.':'Could not build the PDF: '+e.message}
  btn.disabled=false;
}

