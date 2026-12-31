const areas={'jarvi-suomi':'Järvi-Suomi','kaakkois-suomi':'Kaakkois-Suomi','pohjois-suomi':'Pohjois-Suomi'};
const states={candidate:'Tunnistettu, kelpoisuus tarkistettava',eligibility:'Kelpoisuutta selvitetään',contacted:'Yhteydenotto tehty',applied:'Hakemus jätetty',decision:'Päätös saatu'};
const format=date=>date?date.split('-').reverse().map(x=>String(Number(x))).join('.'):'–';
export function renderFunding(sources,{node}){
 const root=document.getElementById('funding-list'),area=document.getElementById('funding-project').value,kind=document.getElementById('funding-scope').value;
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Helsinki',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const filtered=sources.filter(s=>(!area||s.projects.includes(area))&&(!kind||s.scope===kind));
 root.replaceChildren();
 document.getElementById('funding-summary').textContent=filtered.length+' mahdollisuutta · '+filtered.filter(s=>s.deadline&&s.deadline>=today).length+' tulevaa määräpäivää';
 for(const s of filtered){
  const card=node('article');card.className='card funding-card';
  card.append(node('h3',s.name),node('p',s.kind+' · '+s.stage),node('p',s.projects.map(p=>areas[p]).join(' · ')));
  const d=node('div');d.className='funding-deadline';
  d.append(node('strong',s.deadline?'Määräaika '+format(s.deadline):'Ei yksilöityä määräaikaa'));
  if(s.deadline){const remaining=Math.round((Date.parse(s.deadline)-Date.parse(today))/86400000);d.append(node('span',remaining<0?' Määräaika ohitettu':remaining===0?' Tänään':' '+remaining+' pv jäljellä'));if(remaining>=0&&remaining<=30)d.dataset.urgent='true';}
  if(s.opens_on)d.append(node('p','Suunniteltu avautuminen '+format(s.opens_on)));
  d.append(node('p',s.date_note));card.append(d);
  card.append(node('p',s.fit),node('p','Hakija: '+s.applicant),node('p','Rahoitus: '+(s.amount||'Hankekohtainen')),node('p','Tila: '+(states[s.status]||'Selvitettävä')));
  if(s.owner_note)card.append(node('p','Vastuuhuomio: '+s.owner_note));
  const links=node('p');
  if(s.source_url){try{const u=new URL(s.source_url);if(u.protocol==='https:'){const a=node('a','Virallinen lähde');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';links.append(a,document.createTextNode(' · '));}}catch{}}
  links.append(document.createTextNode('Kartoitettu '+format(s.checked_on)));card.append(links);root.append(card);
 }
 if(!filtered.length)root.append(node('p','Ei näihin valintoihin sopivia rahoituslähteitä.'));
}
