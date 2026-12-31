const el=id=>document.getElementById(id);
const show=(id,visible)=>el(id).hidden=!visible;
const status=t=>el('status').textContent=t;
const roles={pending:'Odottaa ylläpitäjän hyväksyntää',participant:'Osallistuja',expert:'Asiantuntija',admin:'Ylläpitäjä',revoked:'Käyttöoikeus suljettu'};
let conf,auth,email='',activeRole='',activeUserId='',live,liveClient,liveTimer,liveEpoch=0;
function node(tag,text){const n=document.createElement(tag);if(text)n.textContent=text;return n;}
async function call(path,{body,method=body===undefined?'GET':'POST',mail=false,type='application/json',raw=false}={}){
 const session=await auth.getSession();if(!activeUserId||session.data?.user?.id!==activeUserId){stopLive();location.reload();throw Error('Authentication changed');}
 const {data,error}=await auth.token();if(error||!data?.token)throw Error('Authentication required');
 const target=new URL(path,mail?conf.mail:conf.workspace);
 const response=await fetch(target,{method,headers:{Authorization:'Bearer '+data.token,...(body===undefined?{}:{'Content-Type':type})},body:body===undefined?undefined:type==='application/json'?JSON.stringify(body):body,cache:'no-store'});
 if(!response.ok)throw Error('Service unavailable');return raw?response:response.json();
}
function action(text,fn){const b=node('button',text);b.type='button';b.addEventListener('click',async()=>{b.disabled=true;try{await fn();}catch{status('Toiminto ei onnistunut. Yritä uudelleen.');}finally{b.disabled=false;}});return b;}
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
  const card=node('article');card.className='card';const body=node('p',d.body);body.className='draft-body';card.append(node('h3',d.title),body,node('p',d.approved?'Hyväksytty julkaistavaksi':'Valmisteluluonnos'));
  if(activeRole==='admin')card.append(action(d.approved?'Peru hyväksyntä':'Hyväksy julkaistavaksi',async()=>{await call('/api/drafts/approve',{body:{draft:d.id,approved:!d.approved}});await renderDrafts();}));
  const details=node('div');card.append(action('Näytä kommentit ja äänet',async()=>{const {comments}=await call('/api/comments?draft='+d.id),{votes}=await call('/api/votes?draft='+d.id);details.replaceChildren(node('h4','Kommentit'),...comments.map(c=>node('p',c.body)),node('p','Äänet: '+votes.map(v=>({support:'Puolesta',oppose:'Vastaan',abstain:'Tyhjä'}[v.choice]+': '+v.count)).join(', ')));}));card.append(details);
  const c=node('textarea');c.placeholder='Kommentti';c.maxLength=4000;card.append(c,action('Lähetä kommentti',async()=>{await call('/api/comments',{body:{draft:d.id,body:c.value}});c.value='';status('Kommentti tallennettu.');}));
  for(const [choice,label] of [['support','Puolesta'],['oppose','Vastaan'],['abstain','Tyhjä ääni']])card.append(action(label,async()=>{await call('/api/votes',{body:{draft:d.id,choice}});status('Äänesi on tallennettu.');}));
  list.append(card);
 }
 if(!drafts.length)list.append(node('p','Ei vielä valmisteluaineistoja.'));
}
const projectNames={'etela-kymenlaakso':'Kaakkois-Suomi','etela-savo':'Järvi-Suomi','oulu-kemi':'Pohjois-Suomi'};
const choices=[['support','Kannatan'],['oppose','En kannata'],['abstain','Tyhjä ääni']];
async function renderPolls(){
 const {questions,counts,own}=await call('/api/project-polls');const list=el('poll-list');list.replaceChildren();
 for(const [project,name] of Object.entries(projectNames)){
  const group=node('section');group.id=project;group.append(node('h3',name));
  for(const q of questions.filter(q=>q.project===project)){
   const card=node('article');card.className='card';card.id=q.id;
   card.append(node('h4',q.question),node('p','Mitä tehtäisiin: '+q.action),node('p','Kustannus: '+q.cost));
   const summary=node('p');summary.textContent=choices.map(([c,l])=>l+': '+(counts.find(v=>v.question_id===q.id&&v.choice===c)?.count??0)).join(' · ');
   const current=own.find(v=>v.question_id===q.id)?.choice;card.append(summary,node('p',current?'Oma ääni: '+choices.find(v=>v[0]===current)[1]:'Et ole vielä äänestänyt.'));
   for(const [choice,label] of choices){const b=action(label,async()=>{await call('/api/project-votes',{body:{question:q.id,choice}});await renderPolls();status('Äänesi on tallennettu.');});b.setAttribute('aria-pressed',String(choice===current));card.append(b);}
   const comments=node('div');const load=async()=>{const r=await call('/api/project-comments?question='+encodeURIComponent(q.id));comments.replaceChildren(...r.comments.map(c=>node('p',c.body)));if(!r.comments.length)comments.append(node('p','Ei vielä kommentteja.'));};
   card.append(action('Näytä keskustelu',load),comments);const input=node('textarea');input.maxLength=4000;input.setAttribute('aria-label','Kommentti kysymykseen');card.append(input,action('Lähetä kommentti',async()=>{await call('/api/project-comments',{body:{question:q.id,body:input.value}});input.value='';await load();status('Kommentti tallennettu.');}));group.append(card);
  }
  list.append(group);
 }
}
async function renderFiles(){const {files}=await call('/api/files');const list=el('file-list');list.replaceChildren();for(const f of files){list.append(action(f.title+' – lataa PDF',async()=>{const r=await call('/api/files/download?id='+f.id,{raw:true}),url=URL.createObjectURL(await r.blob()),a=node('a');a.href=url;a.download='aineisto.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}));}if(!files.length)list.append(node('p','Ei vielä PDF-aineistoja.'));}
async function refresh(){
 stopLive();activeRole='';activeUserId='';for(const id of ['login','account','drafts','write','admin','file-form','polls','interest'])show(id,false);
 el('poll-list').replaceChildren();el('interest-list').replaceChildren();el('draft-list').replaceChildren();el('file-list').replaceChildren();el('member-list').replaceChildren();
 const {data,error}=await auth.getSession();if(error)throw error;
 if(!data?.user||!data?.session){show('login',true);show('email-form',true);show('otp-form',false);status('Tunnistaudu sähköpostiin lähetettävällä koodilla.');return;}
 activeUserId=data.user.id;show('account',true);el('identity').textContent=data.user.email??'';el('role').textContent='Tarkistetaan käyttöoikeutta…';let member;try{member=await call('/api/workspace');}catch{el('role').textContent='Käyttöoikeuden tarkistus ei onnistunut.';status('Päivitä sivu tai kirjaudu uudelleen.');return;}activeRole=member.role;
 show('account',true);el('identity').textContent=member.email;el('role').textContent=roles[member.role]??'Ei käyttöoikeutta';status('Olet kirjautunut.');
 if(member.role!=='revoked'){show('interest',true);try{const i=await call('/api/interest');el('interest-body').value=i.interest;}catch{status('Kiinnostuksen ilmoituksen lataus ei onnistunut.');}}
 if(!['participant','expert','admin'].includes(member.role))return;
 show('polls',true);try{await renderPolls();if(location.hash){const t=document.getElementById(location.hash.slice(1));if(t)t.scrollIntoView();}}catch{el('poll-list').textContent='Äänestyksiä ei saatu ladattua. Yritä myöhemmin.';}
 await renderDrafts();await renderFiles();show('drafts',true);show('write',['expert','admin'].includes(member.role));show('file-form',['expert','admin'].includes(member.role));void liveDrafts();
 if(member.role!=='admin')return;
 show('admin',true);try{const {interests}=await call('/api/interests');for(const i of interests)el('interest-list').append(node('p',i.email+' – '+i.body));}catch{el('interest-list').textContent='Ilmoituksia ei saatu ladattua.';}const {members}=await call('/api/members');for(const m of members){const row=node('div');row.className='member card';row.append(node('p',m.email+' – '+roles[m.role]));if(m.role!=='admin'){const select=node('select');for(const r of ['pending','participant','expert','revoked']){const opt=node('option',roles[r]);opt.value=r;opt.selected=r===m.role;select.append(opt);}row.append(select,action('Tallenna käyttöoikeus',async()=>{await call('/api/members/role',{body:{userId:m.user_id,role:select.value}});await refresh();}));}el('member-list').append(row);}
}
function task(id,fn){el(id).addEventListener('submit',async e=>{e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;try{await fn();}catch{status('Toiminto ei onnistunut. Yritä uudelleen.');}finally{button.disabled=false;}});}
async function start(){
 conf=await fetch('config.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('missing config');return r.json();});for(const key of ['auth','workspace','mail']){const u=new URL(conf[key]);if(u.protocol!=='https:')throw Error('HTTPS required');}const {createAuthClient}=await import('@neon/auth');auth=createAuthClient(conf.auth);
 task('email-form',async()=>{email=el('email').value.trim();const {error}=await auth.emailOtp.sendVerificationOtp({email,type:'sign-in'});if(error)throw error;show('email-form',false);show('otp-form',true);status('Tarkista sähköpostisi ja syötä kertakäyttöinen koodi.');});
 task('otp-form',async()=>{const {error}=await auth.signIn.emailOtp({email,otp:el('otp').value.trim()});if(error)throw error;el('otp').value='';await refresh();});
 el('change-email').addEventListener('click',()=>{show('email-form',true);show('otp-form',false);});
 el('signout').addEventListener('click',async()=>{stopLive();try{const {error}=await auth.signOut();if(error)throw error;location.reload();}catch{status('Uloskirjautuminen epäonnistui.');}});
 task('interest-form',async()=>{await call('/api/interest',{body:{body:el('interest-body').value}});status('Kiinnostuksesi tai ehdotuksesi on tallennettu ylläpitäjälle.');});
 task('draft-form',async()=>{await call('/api/drafts',{body:{title:el('title').value,body:el('body').value}});el('draft-form').reset();await renderDrafts();});
 task('file-form',async()=>{const file=el('document').files[0];if(!file||file.size>10*1024*1024)throw Error('Invalid PDF');await call('/api/files?title='+encodeURIComponent(file.name.slice(0,160)),{body:file,type:'application/pdf'});el('file-form').reset();await renderFiles();});
 el('mail-test').addEventListener('click',async()=>{try{await call('/api/admin/mail-test',{body:{},mail:true});status('Testiviesti lähetetty omaan sähköpostiisi.');}catch{status('Testiviestin lähetys epäonnistui.');}});
 await refresh();
}
start().catch(()=>status('Työtila ei ole vielä käytettävissä.'));
