const labels={open:'Avoin',preparing:'Valmistelussa',review:'Arvioitavana',published:'Julkaistu'};
const message=document.getElementById('progress-message');
try{
 const config=await fetch('../../tyotila/config.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()});
 const res=await fetch(new URL('/api/public/preparation',config.workspace),{signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error();
 const {sections}=await res.json();if(!Array.isArray(sections)||sections.length!==36)throw Error();
 for(const row of sections){
  const item=[...document.querySelectorAll('[data-section]')].find(x=>x.dataset.section===row.id);
  if(!item||!labels[row.state])continue;
  const state=item.querySelector('.state');state.dataset.state=row.state;state.textContent=labels[row.state];
  const summary=item.querySelector('.published-summary');if(typeof row.published_summary==='string'&&row.published_summary){summary.textContent=(row.state!=='published'?'Aiemmin julkaistu yhteenveto:\n':'')+row.published_summary;summary.hidden=false;}
 }
 const priorities=sections.filter(s=>s.january),published=priorities.filter(s=>s.state==='published').length,review=priorities.filter(s=>s.state==='review').length;
 message.textContent=published+' / 15 tammikuun osiota julkaistu, '+review+' arvioitavana. Julkaisu ei tarkoita toteutuspäätöstä.';
 document.querySelector('.progressbar i').style.width=(published/15*100)+'%';
}catch{message.textContent='Valmistelun ajantasaisia tiloja ei saatu ladattua. Osiorakenne ja tammikuun tavoitteet näkyvät alla.';}
