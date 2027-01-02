import {t,initWorkspaceLanguage,translateStatic} from '../../tyotila/language.mjs';
import {renderEditorial} from './editorial-ui.mjs';
import {mountScenarioPanels,clearScenarioPanels} from '../../tyotila/scenario-panels.mjs';
import {renderFunding} from './funding-ui.mjs';
import {getPreview,setPreview,previewControl} from '../../kirjaudu/preview.mjs';
import {renderPreparation} from './preparation-ui.mjs';
const el=id=>document.getElementById(id);
const show=(id,visible)=>el(id).hidden=!visible;
const status=t=>el('status').textContent=t;
const roles={member:t('Kirjautunut'),influencer:t('Vaikuttaja'),expert:t('Asiantuntija tai päättäjä'),admin:t('Ylläpitäjä'),revoked:t('Käyttöoikeus suljettu')};
const roleInfo={member:t('Voit seurata valmistelun etenemistä, äänestää ja keskustella kärkihankekysymyksistä. Jos haluat kehittää hankkeita ja lisätä aineistoa, hae vaikuttajaksi alempana.'),influencer:t('Voit äänestää, keskustella ja kehittää hankkeita: lukea luonnoksia sekä lisätä luonnoksia ja PDF-aineistoja.'),expert:t('Sinut on kutsuttu tutustumaan valmisteluun. Näet kaikki luonnokset ja aineistot ja voit kommentoida, äänestää ja lisätä aineistoa. Kommenteissasi näkyy merkintä Asiantuntija tai päättäjä.'),admin:t('Hallitset käyttöoikeuksia ja kutsuja sekä hyväksyt luonnokset julkaistaviksi.'),revoked:t('Käyttöoikeutesi on suljettu. Ota yhteyttä ylläpitoon osoitteessa info@suomi2050.fi.')};
const canDiscuss=r=>['member','influencer','expert','admin'].includes(r),canDevelop=r=>['influencer','expert','admin'].includes(r);
const tagLabel={influencer:t('Vaikuttaja'),expert:t('Asiantuntija tai päättäjä'),admin:t('Ylläpito')};
function comment(c){const p=node('p');if(tagLabel[c.role]){const t=node('span',tagLabel[c.role]);t.className='tag '+c.role;p.append(t);}p.append(document.createTextNode(c.body));return p;}
let fundingSources=[];
let conf,auth,email='',activeRole='',activeUserId='',previewMode='admin',actualAdmin=false,live,liveClient,liveTimer,liveEpoch=0;
function node(tag,text){const n=document.createElement(tag);if(text)n.textContent=text;return n;}
async function call(path,{body,method=body===undefined?'GET':'POST',mail=false,type='application/json',raw=false}={}){
 if(previewMode!=='admin'&&method!=='GET')throw Error('Preview is read-only');
 const session=await auth.getSession();if(!activeUserId||session.data?.user?.id!==activeUserId){stopLive();location.reload();throw Error('Authentication changed');}
 const {data,error}=await auth.token();if(error||!data?.token)throw Error('Authentication required');
 const target=new URL(path,mail?conf.mail:conf.workspace);
 const response=await fetch(target,{method,headers:{Authorization:'Bearer '+data.token,...(previewMode!=='admin'?{'X-Suomi2050-Preview':previewMode}:{}),...(body===undefined?{}:{'Content-Type':type})},body:body===undefined?undefined:type==='application/json'?JSON.stringify(body):body,cache:'no-store'});
 if(!response.ok){const e=Error('Service unavailable');e.status=response.status;throw e;}return raw?response:response.json();
}
function action(text,fn){const b=node('button',text);b.type='button';if(previewMode!=='admin'&&!/^(Näytä|Show|.*lataa PDF$|.*download PDF$)/i.test(text)){b.disabled=true;b.title=t('Esikatselussa ei tallenneta muutoksia');}b.addEventListener('click',async()=>{b.disabled=true;try{await fn();}catch{status(t('Toiminto ei onnistunut. Yritä uudelleen.'));}finally{b.disabled=false;}});return b;}
function stopLive(){liveEpoch++;clearTimeout(liveTimer);try{live?.unsubscribe?.();liveClient?.close?.();}catch{}live=null;liveClient=null;}
async function liveDrafts(){
 stopLive();const epoch=liveEpoch;
 try{
  const open=()=>call('/api/drafts/live',{body:{}});
  const first=await open();if(epoch!==liveEpoch)return;
  const {createRealtimeClient}=await import('@neon/realtime/client');if(epoch!==liveEpoch)return;liveClient=createRealtimeClient({url:first.url});live=liveClient.subscribe(first.query);
  let initial=true;
  live.onChange(()=>{if(epoch!==liveEpoch)return;if(initial){initial=false;return;}renderDrafts().catch(()=>{});});
  const renew=async()=>{if(epoch!==liveEpoch)return;try{const next=await open();if(epoch!==liveEpoch)return;await live.renew(next.query);liveTimer=setTimeout(renew,Math.max(1000,next.query.expiresAt-Date.now()-10000));}catch{stopLive();}};
  liveTimer=setTimeout(renew,Math.max(1000,first.query.expiresAt-Date.now()-10000));
 }catch{stopLive();}
}
async function renderDrafts(){
 const {drafts}=await call('/api/drafts');const list=el('draft-list');list.replaceChildren();
 for(const d of drafts){
  const card=node('article');card.className='card';const body=node('p',d.body);body.className='draft-body';card.append(node('h3',d.title),body,node('p',d.approved?t('Hyväksytty julkaistavaksi'):t('Valmisteluluonnos')));
  if(activeRole==='admin')card.append(action(d.approved?t('Peru hyväksyntä'):t('Hyväksy julkaistavaksi'),async()=>{await call('/api/drafts/approve',{body:{draft:d.id,approved:!d.approved}});await renderDrafts();}));
  const details=node('div');card.append(action(t('Näytä kommentit ja äänet'),async()=>{const {comments}=await call('/api/comments?draft='+d.id),{votes}=await call('/api/votes?draft='+d.id);details.replaceChildren(node('h4',t('Kommentit')),...comments.map(comment),node('p',t('Äänet: ')+votes.map(v=>({support:t('Puolesta'),oppose:t('Vastaan'),abstain:t('Tyhjä')}[v.choice]+': '+v.count)).join(', ')));}));card.append(details);
  const c=node('textarea');c.placeholder=t('Kommentti');c.maxLength=4000;card.append(c,action(t('Lähetä kommentti'),async()=>{await call('/api/comments',{body:{draft:d.id,body:c.value}});c.value='';status(t('Kommentti tallennettu.'));}));
  for(const [choice,label] of [['support',t('Puolesta')],['oppose',t('Vastaan')],['abstain',t('Tyhjä ääni')]])card.append(action(label,async()=>{await call('/api/votes',{body:{draft:d.id,choice}});status(t('Äänesi on tallennettu.'));}));
  list.append(card);
 }
 if(!drafts.length)list.append(node('p',t('Ei vielä valmisteluaineistoja.')));
}
const projectNames={'etela-kymenlaakso':t('Kaakkois-Suomi'),'etela-savo':t('Järvi-Suomi'),'oulu-kemi':t('Pohjois-Suomi')};
const choices=[['support',t('Kannatan')],['oppose',t('En kannata')],['abstain',t('Tyhjä ääni')]];
async function renderProgress(){
 const {sections}=await call('/api/preparation/progress');
 const list=el('progress-list');list.replaceChildren();
 const labels={open:t('Avoin'),preparing:t('Valmistelussa'),review:t('Arvioitavana'),published:t('Julkaistu')};
 const priorities=sections.filter(s=>s.january);
 el('progress-summary').textContent=priorities.filter(s=>s.state==='published').length+' / '+priorities.length+t(' tammikuun osiota julkaistu · ')+priorities.filter(s=>s.state==='review').length+t(' arvioitavana');
 for(const [project,name] of [['jarvi-suomi',t('Järvi-Suomi')],['kaakkois-suomi',t('Kaakkois-Suomi')],['pohjois-suomi',t('Pohjois-Suomi')]]){
  const card=node('article');card.className='card progress-card';card.append(node('h3',name));
  const rows=node('ul');rows.className='progress-rows';
  for(const s of sections.filter(s=>s.project===project)){
   const li=node('li'),title=node('div'),label=node('span',labels[s.state]??t('Tuntematon'));
   title.append(node('b',String(s.number).padStart(2,'0')+' '+t(s.title)),node('small',s.january?t('Tammikuu'):t('Jatkovalmistelu')));
   label.className='progress-state';label.dataset.state=s.state;li.append(title,label);
   if(s.published_summary){const summary=node('p',s.published_summary);summary.className='progress-release';li.append(summary);}
   rows.append(li);
  }
  card.append(rows);list.append(card);
 }
}
async function renderPolls(){
 const {questions,counts,own}=await call('/api/project-polls');const list=el('poll-list');list.replaceChildren();
 for(const [project,name] of Object.entries(projectNames)){
  const group=node('section');group.id=project;group.append(node('h3',name));
  for(const q of questions.filter(q=>q.project===project)){
   const card=node('article');card.className='card';card.id=q.id;
   card.append(node('h4',t(q.question)),node('p',t('Mitä tehtäisiin: ')+t(q.action)),node('p',t('Kustannus: ')+t(q.cost)));
   const summary=node('p');summary.textContent=choices.map(([c,l])=>l+': '+(counts.find(v=>v.question_id===q.id&&v.choice===c)?.count??0)).join(' · ');
   const current=own.find(v=>v.question_id===q.id)?.choice;card.append(summary,node('p',current?t('Oma ääni: ')+choices.find(v=>v[0]===current)[1]:t('Et ole vielä äänestänyt.')));
   for(const [choice,label] of choices){const b=action(label,async()=>{await call('/api/project-votes',{body:{question:q.id,choice}});await renderPolls();status(t('Äänesi on tallennettu.'));});b.setAttribute('aria-pressed',String(choice===current));card.append(b);}
   const comments=node('div');const load=async()=>{const r=await call('/api/project-comments?question='+encodeURIComponent(q.id));comments.replaceChildren(...r.comments.map(comment));if(!r.comments.length)comments.append(node('p',t('Ei vielä kommentteja.')));};
   card.append(action(t('Näytä keskustelu'),load),comments);const input=node('textarea');input.maxLength=4000;input.setAttribute('aria-label',t('Kommentti kysymykseen'));card.append(input,action(t('Lähetä kommentti'),async()=>{await call('/api/project-comments',{body:{question:q.id,body:input.value}});input.value='';await load();status(t('Kommentti tallennettu.'));}));group.append(card);
  }
  list.append(group);
 }
}
async function renderFiles(){const {files}=await call('/api/files');const list=el('file-list');list.replaceChildren();for(const f of files){list.append(action(f.title+t(' – lataa PDF'),async()=>{const r=await call('/api/files/download?id='+f.id,{raw:true}),url=URL.createObjectURL(await r.blob()),a=node('a');a.href=url;a.download='aineisto.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}));}if(!files.length)list.append(node('p',t('Ei vielä PDF-aineistoja.')));}
async function renderInvitations(){
 const list=el('invite-list');list.replaceChildren();let invitations=[];try{({invitations}=await call('/api/invitations'));}catch{list.textContent=t('Kutsuja ei saatu ladattua.');return;}
 if(!invitations.length)list.append(node('p',t('Ei vielä kutsuja.')));
 for(const i of invitations){const row=node('div');row.className='card invite';row.append(node('p',i.email+' – '+roles[i.role]+(i.note?' – '+i.note:'')+' · '+(i.accepted_at?t('kirjautunut'):t('ei vielä kirjautunut'))),action(t('Poista kutsu'),async()=>{await call('/api/invitations/revoke',{body:{email:i.email}});await renderInvitations();status(t('Kutsu poistettu. Jo myönnetty taso säilyy, kunnes muutat sen alla.'));}));list.append(row);}
}
async function refresh(){
 stopLive();clearScenarioPanels();activeRole='';activeUserId='';previewMode='admin';actualAdmin=false;el('admin-preview-control')?.remove();el('email-form').querySelector('button').disabled=false;for(const id of ['login','account','drafts','write','admin','file-form','polls','interest','preparation','preparation-progress','funding','editorial','editorial-link'])show(id,false);for(const li of document.querySelectorAll('.levels li'))li.classList.remove('current');el('role-info').textContent='';
 fundingSources=[];el('editorial-list').replaceChildren();el('funding-list').replaceChildren();el('funding-summary').textContent='';el('progress-list').replaceChildren();el('progress-summary').textContent='';el('preparation-list').replaceChildren();el('poll-list').replaceChildren();el('interest-list').replaceChildren();el('draft-list').replaceChildren();el('file-list').replaceChildren();el('member-list').replaceChildren();el('invite-list').replaceChildren();
 const {data,error}=await auth.getSession();if(error)throw error;
 if(!data?.user||!data?.session){show('login',true);show('email-form',true);show('otp-form',false);status(t('Tunnistaudu sähköpostiin lähetettävällä koodilla.'));return;}
 activeUserId=data.user.id;show('account',true);el('identity').textContent=data.user.email??'';el('role').textContent=t('Tarkistetaan käyttöoikeutta…');let member;try{member=await call('/api/workspace');}catch{el('role').textContent=t('Käyttöoikeuden tarkistus ei onnistunut.');status(t('Päivitä sivu tai kirjaudu uudelleen.'));return;}actualAdmin=member.role==='admin';
 if(actualAdmin){
  previewMode=getPreview(activeUserId);const control=previewControl(activeUserId,previewMode);translateStatic(control);el('preview-slot').append(control);
  if(previewMode==='anonymous'){
   show('account',false);show('login',true);show('email-form',true);show('otp-form',false);
   el('email-form').querySelector('button').disabled=true;status(t('Tunnistaudu sähköpostiin lähetettävällä koodilla.'));return;
  }
  if(previewMode!=='admin'){member=await call('/api/workspace');}
 }
 activeRole=member.role;
 mountScenarioPanels(activeRole,{call,preview:previewMode!=='admin'});
 show('account',true);el('identity').textContent=member.email;el('role').textContent=roles[member.role]??t('Ei käyttöoikeutta');el('role-info').textContent=roleInfo[member.role]??'';document.querySelector('.levels li[data-level="'+member.role+'"]')?.classList.add('current');status(t('Olet kirjautunut.'));if(previewMode!=='admin'){el('identity').textContent=t('Esimerkkikäyttäjä');for(const f of ['interest-form','draft-form','file-form'])el(f).querySelector('button').disabled=true;}
 if(member.role!=='revoked'){
  const develop=canDevelop(member.role);el('interest-title').textContent=develop?t('Ehdotukset ylläpidolle'):t('Hae vaikuttajaksi');el('interest-text').textContent=develop?t('Voit kertoa ylläpidolle ehdotuksesta, puuttuvasta aineistosta tai osaajasta, joka kannattaisi kutsua mukaan. Viesti ei ole julkinen.'):t('Kerro lyhyesti, mitä osaat tai mitä aineistoa voisit tuoda hankkeisiin. Ylläpitäjä avaa vaikuttajan oikeudet. Viesti ei ole julkinen, ja voit päivittää sitä.');
  show('interest',true);try{const i=await call('/api/interest');el('interest-body').value=i.interest;}catch{status(t('Viestin lataus ei onnistunut.'));}
 }
 if(!canDiscuss(member.role))return;
 show('preparation-progress',true);try{await renderProgress();if(location.hash==='#preparation-progress')el('preparation-progress').scrollIntoView();}catch{el('progress-summary').textContent=t('Valmistelutilannetta ei saatu ladattua.');}
 show('polls',true);try{await renderPolls();if(location.hash){const t=document.getElementById(location.hash.slice(1));if(t)t.scrollIntoView();}}catch{el('poll-list').textContent=t('Äänestyksiä ei saatu ladattua. Yritä myöhemmin.');}
 show('funding',true);try{const response=await call('/api/funding-sources');fundingSources=response.sources;renderFunding(fundingSources,{node});if(location.hash==='#funding')el('funding').scrollIntoView();}catch{el('funding-summary').textContent=t('Rahoitusrekisteriä ei saatu ladattua. Yritä myöhemmin.');}
 if(!canDevelop(member.role))return;
 show('editorial',true);show('editorial-link',true);try{await renderEditorial(el('editorial-list'),{call,role:activeRole,action,status});if(location.hash==='#editorial')el('editorial').scrollIntoView();}catch{el('editorial-list').textContent=t('Muutosehdotuksia ei saatu ladattua.');}
 show('preparation',true);try{await renderPreparation({call,role:activeRole,node,action,status});}catch{el('preparation-list').textContent=t('Valmisteluosioita ei saatu ladattua. Yritä myöhemmin.');}
 await renderDrafts();await renderFiles();show('drafts',true);show('write',true);show('file-form',true);if(previewMode==='admin')void liveDrafts();
 if(member.role!=='admin')return;
 show('admin',true);await renderInvitations();try{const {interests}=await call('/api/interests');for(const i of interests)el('interest-list').append(node('p',i.email+' – '+i.body));}catch{el('interest-list').textContent=t('Ilmoituksia ei saatu ladattua.');}const {members}=await call('/api/members');for(const m of members){const row=node('div');row.className='member card';row.append(node('p',m.email+' – '+roles[m.role]));if(m.role!=='admin'){const select=node('select');for(const r of ['member','influencer','expert','revoked']){const opt=node('option',roles[r]);opt.value=r;opt.selected=r===m.role;select.append(opt);}row.append(select,action(t('Tallenna käyttöoikeus'),async()=>{await call('/api/members/role',{body:{userId:m.user_id,role:select.value}});await refresh();}));}el('member-list').append(row);}
}
function task(id,fn){el(id).addEventListener('submit',async e=>{e.preventDefault();if(previewMode!=='admin'){status(t('Esikatselussa ei tallenneta muutoksia.'));return;}const button=e.target.querySelector('button');button.disabled=true;try{await fn();}catch{status(t('Toiminto ei onnistunut. Yritä uudelleen.'));}finally{button.disabled=previewMode!=='admin';}});}
async function start(){
 conf=await fetch('config.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('missing config');return r.json();});for(const key of ['auth','workspace','mail']){const u=new URL(conf[key]);if(u.protocol!=='https:')throw Error('HTTPS required');}const {createAuthClient}=await import('@neon/auth');auth=createAuthClient(conf.auth);
 for(const id of ['funding-project','funding-scope'])el(id).addEventListener('change',()=>renderFunding(fundingSources,{node}));
 el('refresh-progress').addEventListener('click',()=>renderProgress().catch(()=>{el('progress-summary').textContent=t('Valmistelutilannetta ei saatu ladattua.');}));
 el('preparation-project').addEventListener('change',()=>renderPreparation({call,role:activeRole,node,action,status}).catch(()=>status(t('Valmisteluosioita ei saatu ladattua.'))));
 task('email-form',async()=>{email=el('email').value.trim();const {error}=await auth.emailOtp.sendVerificationOtp({email,type:'sign-in'});if(error)throw error;show('email-form',false);show('otp-form',true);status(t('Tarkista sähköpostisi ja syötä kertakäyttöinen koodi.'));});
 task('otp-form',async()=>{const {error}=await auth.signIn.emailOtp({email,otp:el('otp').value.trim()});if(error)throw error;el('otp').value='';await refresh();});
 el('change-email').addEventListener('click',()=>{show('email-form',true);show('otp-form',false);});
 el('signout').addEventListener('click',async()=>{if(actualAdmin&&previewMode!=='admin'){setPreview(activeUserId,'anonymous');return;}stopLive();try{const {error}=await auth.signOut();if(error)throw error;clearScenarioPanels();location.reload();}catch{status(t('Uloskirjautuminen epäonnistui.'));}});
 task('interest-form',async()=>{await call('/api/interest',{body:{body:el('interest-body').value}});status(t('Viestisi on tallennettu ylläpitäjälle.'));});
 task('invite-form',async()=>{await call('/api/invitations',{body:{email:el('invite-email').value,role:el('invite-role').value,note:el('invite-note').value}});el('invite-form').reset();await refresh();status(t('Kutsu tallennettu. Lähetä kutsuttavalle linkki https://suomi2050.fi/tyotila/.'));});
 task('draft-form',async()=>{await call('/api/drafts',{body:{title:el('title').value,body:el('body').value}});el('draft-form').reset();await renderDrafts();});
 task('file-form',async()=>{const file=el('document').files[0];if(!file||file.size>10*1024*1024)throw Error('Invalid PDF');await call('/api/files?title='+encodeURIComponent(file.name.slice(0,160)),{body:file,type:'application/pdf'});el('file-form').reset();await renderFiles();});
 el('mail-test').addEventListener('click',async()=>{try{await call('/api/admin/mail-test',{body:{},mail:true});status(t('Testiviesti lähetetty omaan sähköpostiisi.'));}catch{status(t('Testiviestin lähetys epäonnistui.'));}});
 window.addEventListener('storage',e=>{if(e.key?.startsWith('suomi2050.preview.'))location.reload();});
 await refresh();
}
initWorkspaceLanguage();
start().catch(()=>status(t('Työtila ei ole vielä käytettävissä.')));
