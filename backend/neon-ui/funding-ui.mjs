import {t} from '../../tyotila/language.mjs';
const areas={'jarvi-suomi':t('Järvi-Suomi'),'kaakkois-suomi':t('Kaakkois-Suomi'),'pohjois-suomi':t('Pohjois-Suomi')};
const states={candidate:t('Tunnistettu, kelpoisuus tarkistettava'),eligibility:t('Kelpoisuutta selvitetään'),contacted:t('Yhteydenotto tehty'),applied:t('Hakemus jätetty'),decision:t('Päätös saatu')};
const format=date=>date?date.split('-').reverse().map(x=>String(Number(x))).join('.'):'–';
export function renderFunding(sources,{node}){
 const root=document.getElementById('funding-list'),area=document.getElementById('funding-project').value,kind=document.getElementById('funding-scope').value;
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Helsinki',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const filtered=sources.filter(s=>(!area||s.projects.includes(area))&&(!kind||s.scope===kind));
 root.replaceChildren();
 document.getElementById('funding-summary').textContent=filtered.length+t(' mahdollisuutta · ')+filtered.filter(s=>s.deadline&&s.deadline>=today).length+t(' tulevaa määräpäivää');
 for(const s of filtered){
  const card=node('article');card.className='card funding-card';
  card.append(node('h3',s.name),node('p',s.kind+' · '+s.stage),node('p',s.projects.map(p=>areas[p]).join(' · ')));
  const d=node('div');d.className='funding-deadline';
  d.append(node('strong',s.deadline?t('Määräaika ')+format(s.deadline):t('Ei yksilöityä määräaikaa')));
  if(s.deadline){const remaining=Math.round((Date.parse(s.deadline)-Date.parse(today))/86400000);d.append(node('span',remaining<0?t(' Määräaika ohitettu'):remaining===0?t(' Tänään'):' '+remaining+t(' pv jäljellä')));if(remaining>=0&&remaining<=30)d.dataset.urgent='true';}
  if(s.opens_on)d.append(node('p',t('Suunniteltu avautuminen ')+format(s.opens_on)));
  d.append(node('p',s.date_note));card.append(d);
  card.append(node('p',s.fit),node('p',t('Hakija: ')+s.applicant),node('p',t('Rahoitus: ')+(s.amount||t('Hankekohtainen'))),node('p',t('Tila: ')+(states[s.status]||t('Selvitettävä'))));
  if(s.owner_note)card.append(node('p',t('Vastuuhuomio: ')+s.owner_note));
  const links=node('p');
  if(s.source_url){try{const u=new URL(s.source_url);if(u.protocol==='https:'){const a=node('a',t('Virallinen lähde'));a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';links.append(a,document.createTextNode(' · '));}}catch{}}
  links.append(document.createTextNode(t('Kartoitettu ')+format(s.checked_on)));card.append(links);root.append(card);
 }
 if(!filtered.length)root.append(node('p',t('Ei näihin valintoihin sopivia rahoituslähteitä.')));
}
