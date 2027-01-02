import {t} from '../../tyotila/language.mjs';
const labels={open:t('Avoin'),preparing:t('Valmistelussa'),review:t('Arvioitavana'),published:t('Julkaistu')};
const names={'kaakkois-suomi':t('Kaakkois-Suomi'),'jarvi-suomi':t('Järvi-Suomi'),'pohjois-suomi':t('Pohjois-Suomi')};
const fields={goal:t('Tavoite'),basis:t('Tietopohja ja vaihtoehdot'),questions:t('Avoimet kysymykset ja riskit'),evaluation:t('Kustannukset, mittarit ja etenemiskriteerit'),sources:t('Lähteet'),summary:t('Julkinen yhteenveto (julkaistaan vasta arvioinnin jälkeen)')};
export async function renderPreparation({call,role,node,action,status}){
 const root=document.getElementById('preparation-list');
 const project=document.getElementById('preparation-project').value;
 const {sections}=await call('/api/preparation');
 const admin=role==='admin';
 const members=admin?(await call('/api/members')).members.filter(m=>['influencer','admin'].includes(m.role)):[];
 root.replaceChildren();
 const reload=()=>renderPreparation({call,role,node,action,status});
 for(const s of sections.filter(x=>x.project===project)){
  const card=node('details');card.className='card preparation-card';const summary=node('summary');summary.append(node('b',String(s.number).padStart(2,'0')+' '+t(s.title)),node('span',labels[s.state]+(s.january?t(' · Tammikuu'):t(' · Jatkovalmistelu'))));card.append(summary);
  card.append(node('p',t(s.task)),node('p',s.assigned?t('Vastuuvaikuttaja nimetty')+(s.is_responsible?t(' – olet vastuuhenkilö'):''):t('Vastuuvaikuttaja nimeämättä')));
  if(s.workpackages.length)card.append(node('p',t('Nykyiset työpaketit: ')+s.workpackages.join(', ')));
  if(admin){
   const pick=node('select');pick.setAttribute('aria-label',t('Vastuuvaikuttaja'));let empty=node('option',t('Ei nimetty'));empty.value='';pick.append(empty);
   for(const m of members){const opt=node('option',m.email);opt.value=m.user_id;opt.selected=m.user_id===s.responsible_id;pick.append(opt);}
   const consent=node('input');consent.type='checkbox';const label=node('label',t(' Henkilön suostumus tehtävään on varmistettu'));label.prepend(consent);
   card.append(pick,label,action(t('Tallenna vastuu'),async()=>{if(pick.value&&!consent.checked){status(t('Varmista henkilön suostumus ensin.'));return;}await call('/api/preparation/assign',{body:{id:s.id,version:s.version,userId:pick.value||null,consent:consent.checked}});await reload();status(t('Vastuu tallennettu.'));}));
  }
  const editable=admin||(role==='influencer'&&s.is_responsible);
  const inputs={};
  if(editable){
   for(const [k,v] of Object.entries(fields)){const l=node('label',v),t=node('textarea');t.rows=k==='summary'?3:4;t.maxLength=8000;t.value=s.fields[k]||'';l.append(t);inputs[k]=t;card.append(l);}
   const save=async submit=>{const values=Object.fromEntries(Object.entries(inputs).map(([k,t])=>[k,t.value]));if(submit&&Object.values(values).some(v=>!v.trim())){status(t('Täytä kaikki kentät ja julkinen yhteenveto ennen arviointia.'));return;}await call('/api/preparation/save',{body:{id:s.id,version:s.version,fields:values,submit}});await reload();status(submit?t('Versio lähetetty arviointiin.'):t('Luonnos tallennettu.'));};
   card.append(action(t('Tallenna luonnos'),()=>save(false)),action(t('Lähetä arvioitavaksi'),()=>save(true)));
  }else{
   for(const [k,v] of Object.entries(fields)){if(s.fields[k]){const p=node('p',s.fields[k]);p.className='draft-body';card.append(node('h4',v),p);}}
  }
  const feedback=node('div');const load=async()=>{const {notes,reviews}=await call('/api/preparation/feedback?id='+encodeURIComponent(s.id));feedback.replaceChildren(node('h4',t('Täydennykset ja arviot')));for(const r of reviews)feedback.append(node('p',t('Versio ')+r.version+' · '+(r.verdict==='ready'?t('Julkaisukelpoinen'):t('Täydennettävä'))+' – '+r.body));for(const n of notes)feedback.append(node('p',n.body));if(!notes.length&&!reviews.length)feedback.append(node('p',t('Ei vielä palautetta.')));};
  card.append(action(t('Näytä täydennykset ja arviot'),load),feedback);
  const note=node('textarea');note.maxLength=4000;note.placeholder=t('Täydennys tai havainto');note.setAttribute('aria-label',t('Täydennys tai havainto'));card.append(note,action(t('Tallenna täydennys'),async()=>{await call('/api/preparation/note',{body:{id:s.id,body:note.value}});note.value='';await load();status(t('Täydennys tallennettu.'));}));
  if(role==='expert'&&s.state==='review'){
   const review=node('textarea');review.maxLength=4000;review.placeholder=t('Arvion perustelut');review.setAttribute('aria-label',t('Arvion perustelut'));
   card.append(node('h4',t('Asiantuntija-arvio')),review);
   for(const [verdict,label] of [['ready',t('Arvioi julkaisukelpoiseksi')],['revise',t('Palauta täydennettäväksi')]])card.append(action(label,async()=>{await call('/api/preparation/review',{body:{id:s.id,version:s.version,verdict,body:review.value}});await reload();status(t('Arvio tallennettu.'));}));
  }
  if(admin&&s.state==='review')card.append(node('p',t('Julkaiseminen edellyttää saman version asiantuntija-arviota. Julkinen yhteenveto on ainoa julkaistava sisältö.')),action(t('Julkaise arvioitu yhteenveto'),async()=>{if(!confirm(t('Julkaistaanko tämän version yhteenveto kaikille?')))return;await call('/api/preparation/publish',{body:{id:s.id,version:s.version}});await reload();status(t('Yhteenveto julkaistu.'));}));
  root.append(card);
 }
}
