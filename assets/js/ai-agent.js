// STIS Unified Operations Portal · AI Agent: the NEDC AI GIS Assistant, shown inside the portal.
function aiView(){
  const a=apps.find(x=>x.id==='ai')||appsIn('ai')[0];
  return `<h1>AI Agent</h1><p class="lead">The NEDC AI GIS Assistant reads live ArcGIS Online data: transformer cards, inspection history, comparisons, executive summaries and PDF reports, in English and Arabic.</p>
  <div class="wshead"><div class="ico">${ic('bot')}</div><div><b>${esc(a.name)}</b><div class="note">${esc(a.url)}</div></div>${pill(a.status)}<div class="sp"><a class="btn" href="${esc(a.url)}" target="_blank" rel="noopener">${ic('ext')}Open in new tab</a><button class="btn" data-full="fr">${ic('full')}Full screen</button></div></div>
  <div class="frame" id="fr">${frameFor(a)}</div>
  <p class="note" style="margin-top:10px">The assistant runs on a free Render server. After a quiet period its first answer can take up to a minute while the server wakes up.</p>`;
}
