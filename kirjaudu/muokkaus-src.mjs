// WYSIWYG-ehdotustila julkisille sivuille. Ladataan vain vaikuttajille ja asiantuntijoille.
// Muokkaus ei muuta julkaistua sivua: muutos lähetetään asiantuntijan arvioitavaksi.
import {sanitizeInline,sameNumbers,wordDiff,pagePath} from '../backend/lib/editable.mjs';
const CSS=`
html.s2050-editor-edit [data-edit]{outline:1px dashed rgba(154,106,31,.55);outline-offset:3px;border-radius:2px;cursor:text;transition:outline-color .15s,background .15s}
html.s2050-editor-edit [data-edit]:hover,html.s2050-editor-edit [data-edit]:focus-visible{outline:2px solid #c7922f;background:rgba(242,195,107,.12)}
html.s2050-editor-edit [data-edit].s2050-editor-active{outline:2px solid #2f6b58;background:rgba(159,209,181,.16);cursor:text}
.s2050-editor-toggle:not(.s2050-rail-editor){position:fixed;left:0;top:50%;transform:translateY(-50%);z-index:2147483000;border:1px solid #12392f;background:#12392f;color:#fff;font:600 14px/1.2 Inter,system-ui,sans-serif;padding:.7rem 1rem;border-radius:0 10px 10px 0;box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer}.s2050-rail .s2050-editor-toggle{border-top:1px solid #749084;border-radius:6px}.s2050-rail .s2050-editor-toggle .s2050-editor-icon{font-size:24px;line-height:1}
.s2050-rail .s2050-editor-toggle[aria-pressed="true"],.s2050-editor-toggle[aria-pressed="true"]{background:#f2c36b;color:#11211f;border-color:#f2c36b}
.s2050-editor-banner{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:2147483000;max-width:min(680px,calc(100vw - 24px));background:#11211f;color:#f3efe6;font:500 13.5px/1.45 Inter,system-ui,sans-serif;padding:.6rem .9rem;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.25)}
.s2050-editor-panel{position:fixed;right:16px;top:16px;bottom:16px;width:min(400px,calc(100vw - 32px));z-index:2147483001;background:#fff;color:#172e28;border:1px solid #d5ded7;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.3);display:flex;flex-direction:column;font:15px/1.5 Inter,system-ui,sans-serif}
.s2050-editor-panel .s2050-editor-head{display:flex;justify-content:space-between;align-items:center;padding:.9rem 1rem;border-bottom:1px solid #e4e9e5;background:none;color:inherit}
.s2050-editor-panel .s2050-editor-head h2{font:650 16px/1.3 Inter,system-ui,sans-serif;margin:0;color:#172e28}
.s2050-editor-panel .s2050-editor-body{overflow:auto;padding:1rem;flex:1}
.s2050-editor-panel .s2050-editor-foot{display:flex;gap:.5rem;padding:.8rem 1rem;border-top:1px solid #e4e9e5;background:none}
.s2050-editor-panel label{display:block;font-weight:650;font-size:13.5px;margin:.8rem 0 .25rem;color:#172e28}
.s2050-editor-panel textarea,.s2050-editor-panel input,.s2050-editor-panel select{width:100%;box-sizing:border-box;font:inherit;border:1px solid #92a59a;border-radius:7px;padding:.55rem .65rem;background:#fff;color:#172e28}
.s2050-editor-panel button{font:600 14px/1.2 Inter,system-ui,sans-serif;border-radius:7px;padding:.6rem .8rem;cursor:pointer;border:1px solid #12392f;background:#12392f;color:#fff}
.s2050-editor-panel button.s2050-editor-ghost{background:#fff;color:#12392f}
.s2050-editor-panel button[disabled]{opacity:.55;cursor:not-allowed}
.s2050-editor-tools{display:flex;flex-wrap:wrap;gap:.35rem}
.s2050-editor-tools button{background:#fff;color:#12392f;padding:.4rem .6rem;font-size:13px}
.s2050-editor-diff{border:1px solid #e4e9e5;border-radius:8px;padding:.6rem .7rem;background:#fafbf9;white-space:pre-wrap;font-size:14px}
.s2050-editor-diff del{background:#fde2e1;color:#8a1c17;text-decoration:line-through}
.s2050-editor-diff ins{background:#dff3e6;color:#145a32;text-decoration:none}
.s2050-editor-note{font-size:13px;color:#52665e;margin:.4rem 0 0}
.s2050-editor-warn{font-size:13.5px;color:#8a1c17;background:#fde2e1;border-radius:7px;padding:.5rem .65rem;margin:.6rem 0 0}
.s2050-editor-ok{font-size:14px;color:#145a32;background:#dff3e6;border-radius:7px;padding:.6rem .7rem}
.s2050-editor-panel :focus-visible,.s2050-editor-toggle:focus-visible{outline:3px solid #ad8b3c;outline-offset:2px}
@media (max-width:720px){.s2050-editor-panel{left:8px;right:8px;top:auto;bottom:8px;width:auto;max-height:52vh}html.s2050-editor-edit [data-edit].s2050-editor-active{scroll-margin-top:12px}}
`;
const make=(tag,props={},...kids)=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(props)){if(k==='text')n.textContent=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else n.setAttribute(k,v);}n.append(...kids);return n;};
const ERRORS={400:'Ehdotusta ei voitu tallentaa. Tarkista teksti ja perustelut.',401:'Kirjautuminen on vanhentunut. Kirjaudu uudelleen.',403:'Sinulla ei ole oikeutta ehdottaa muutoksia.',409:'Tämä kohta on muuttunut julkaisun jälkeen. Lataa sivu uudelleen ja tee muutos uudelleen.',422:'Luvut on lukittu. Palauta alkuperäiset luvut; lukujen muutokset ehdotetaan työtilan vapaamuotoisella lomakkeella lähteineen.',503:'Palvelu ei juuri nyt saa yhteyttä julkaistuun sivuun. Yritä hetken kuluttua.'};
let mounted=null;
export function unmountEditor(){mounted?.destroy();mounted=null;}
export function mountEditor({token,workspace,preview=false}){
 if(mounted?.preview===preview&&mounted.toggle.isConnected)return mounted;
 if(mounted)unmountEditor();
 const page=pagePath(location.pathname);if(!page||!document.querySelector('[data-edit]'))return null;
 const style=make('style',{'data-s2050-editor':''});style.textContent=CSS;document.head.append(style);
 const rail=document.querySelector('#s2050-tools .s2050-rail');
 const toggle=make('button',{type:'button',class:'s2050-editor-toggle'+(rail?' s2050-rail-editor':''),'aria-pressed':'false'});
 const toggleIcon=make('span',{class:'s2050-editor-icon','aria-hidden':'true',text:'✎'}),toggleLabel=make('span',{text:'Muokkaa'});
 toggle.append(toggleIcon,toggleLabel);
 function labelToggle(on){const label=on?'Lopeta muokkaustila':preview?'Kokeile muokkausta':'Ehdota tekstimuutosta';toggle.setAttribute('aria-label',label);toggle.title=label;toggleLabel.textContent=on?'Lopeta':'Muokkaa';}
 labelToggle(false);
 const banner=make('div',{class:'s2050-editor-banner',role:'status',hidden:''});
 banner.textContent=(preview?'Esikatselu – mitään ei tallenneta. ':'')+'Muokkaustila: valitse kappale, otsikko tai listan kohta. Luvut, kaaviot, kartat ja lähteet on lukittu. Muutosta ei julkaista ennen asiantuntijan hyväksyntää.';
 (rail??document.body).append(toggle);document.body.append(banner);
 let on=false,active=null,original='',panel=null,activeInput=null;
 const blocks=()=>[...document.querySelectorAll('[data-edit]')];
 function setMode(next){
  if(!next&&active&&!confirmLeave())return;
  on=next;document.documentElement.classList.toggle('s2050-editor-edit',on);toggle.setAttribute('aria-pressed',String(on));labelToggle(on);banner.hidden=!on;
  for(const b of blocks()){if(on){b.tabIndex=0;b.setAttribute('aria-description','Muokattava tekstilohko. Paina Enter muokataksesi.');}else{b.removeAttribute('tabindex');b.removeAttribute('aria-description');}}
  if(!on)stop(true);
 }
 function confirmLeave(){return !active||sanitizeInline(active.innerHTML).html===sanitizeInline(original).html||window.confirm('Hylätäänkö keskeneräinen muutos?');}
 function stop(restore){
  if(active){if(activeInput)active.removeEventListener('input',activeInput);activeInput=null;if(restore)active.innerHTML=original;active.contentEditable='false';active.removeAttribute('contenteditable');active.classList.remove('s2050-editor-active');active.focus?.();}
  active=null;panel?.remove();panel=null;banner.hidden=!on;document.body.style.paddingBottom=pad;
 }
 const pad=document.body.style.paddingBottom;
 function fit(){
  // Mobiilissa paneeli on alareunassa: jätetään tilaa ja nostetaan muokattava kappale näkyviin paneelin yläpuolelle.
  if(!panel||!window.matchMedia('(max-width:720px)').matches)return;
  document.body.style.paddingBottom=(panel.offsetHeight+24)+'px';
  active?.scrollIntoView({block:'start',behavior:'smooth'});
 }
 function start(el){
  if(active===el)return;if(!active&&panel)stop(false);if(active){if(!confirmLeave())return;stop(true);}
  active=el;original=el.innerHTML;el.classList.add('s2050-editor-active');el.contentEditable='true';el.focus();
  openPanel();
 }
 function openPanel(){
  const diff=make('div',{class:'s2050-editor-diff','aria-live':'polite'}),warn=make('p',{class:'s2050-editor-warn',hidden:''});
  const title=make('input',{type:'text',maxlength:'160',id:'s2050-title'}),why=make('textarea',{rows:'3',maxlength:'4000',id:'s2050-why'}),src=make('textarea',{rows:'2',maxlength:'4000',id:'s2050-src'});
  const msg=make('div',{role:'status'});
  const send=make('button',{type:'button',text:preview?'Esikatselu – ei lähetetä':'Lähetä asiantuntijalle'});
  const cmd=(c,v)=>{active?.focus();document.execCommand(c,false,v);update();};
  const tools=make('div',{class:'s2050-editor-tools',role:'toolbar','aria-label':'Muotoilu'},
   make('button',{type:'button',onclick:()=>cmd('bold'),'aria-label':'Lihavointi'},make('strong',{text:'B'})),
   make('button',{type:'button',onclick:()=>cmd('italic'),'aria-label':'Kursiivi'},make('em',{text:'I'})),
   make('button',{type:'button',text:'Linkki',onclick:()=>{const u=window.prompt('Linkin osoite (https://… tai sivuston sisäinen polku)');if(u)cmd('createLink',u.trim());}}),
   make('button',{type:'button',text:'Poista linkki',onclick:()=>cmd('unlink')}),
   make('button',{type:'button',text:'Palauta alkuperäinen',onclick:()=>{active.innerHTML=original;update();}}));
  tools.addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault();});
  let pending=false;
  function update(){
   if(!active)return;
   const a=sanitizeInline(original),b=sanitizeInline(active.innerHTML,{original});
   diff.replaceChildren(...wordDiff(a.text,b.text).map(d=>d.type==='same'?document.createTextNode(d.text):make(d.type,{text:d.text})));
   const changed=b.html!==a.html,numbersOk=sameNumbers(a.text,b.text);
   if(!changed)diff.append(make('p',{class:'s2050-editor-note',text:'Ei vielä muutoksia. Kirjoita suoraan kappaleeseen.'}));
   else if(a.text===b.text)diff.append(make('p',{class:'s2050-editor-note',text:'Muotoilu tai linkki muuttunut.'}));
   warn.hidden=numbersOk;warn.textContent=numbersOk?'':'Luvut on lukittu: palauta alkuperäiset luvut ennen lähettämistä.';
   send.disabled=preview||pending||!changed||!numbersOk||!b.text||!why.value.trim();
  }
  why.addEventListener('input',update);
  send.addEventListener('click',async()=>{
   if(preview||pending||!active)return;
   const el=active,body={page,block:el.dataset.edit,before:original,after:el.innerHTML,title:title.value,rationale:why.value,sources:src.value};
   pending=true;send.disabled=true;msg.replaceChildren();
   try{
    const t=await token();
    const r=await fetch(new URL('/api/editorial/block',workspace),{method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});
    if(active!==el)return;
    if(!r.ok){pending=false;msg.replaceChildren(make('p',{class:'s2050-editor-warn',text:ERRORS[r.status]??ERRORS[400]}));update();return;}
    stop(true);
    const done=make('div',{class:'s2050-editor-panel',role:'dialog','aria-label':'Ehdotus lähetetty'},make('div',{class:'s2050-editor-head'},make('h2',{text:'Ehdotus lähetetty'})),make('div',{class:'s2050-editor-body'},make('p',{class:'s2050-editor-ok',text:'Kiitos! Asiantuntija arvioi muutoksen. Sivu pysyy ennallaan, kunnes muutos on hyväksytty ja julkaistu.'}),make('p',{},make('a',{href:'/tyotila/#editorial',text:'Seuraa ehdotuksen tilaa työtilassa →'}))),make('div',{class:'s2050-editor-foot'},make('button',{type:'button',text:'Sulje',onclick:()=>{stop(false);el.focus();}})));
    panel=done;document.body.append(done);banner.hidden=true;done.querySelector('button').focus();
   }catch{pending=false;if(active!==el)return;msg.replaceChildren(make('p',{class:'s2050-editor-warn',text:'Yhteys katkesi. Yritä uudelleen.'}));update();}
  });
  panel=make('div',{class:'s2050-editor-panel',role:'dialog','aria-label':'Tekstimuutoksen ehdotus'},
   make('div',{class:'s2050-editor-head'},make('h2',{text:'Ehdota tekstimuutosta'}),make('button',{type:'button',class:'s2050-editor-ghost',text:'Sulje',onclick:()=>{if(confirmLeave())stop(true);}})),
   make('div',{class:'s2050-editor-body'},tools,make('p',{class:'s2050-editor-note',text:'Kirjoita suoraan sivulle. Enter ei aloita uutta kappaletta; Vaihto+Enter tekee rivinvaihdon.'}),
    make('label',{text:'Muutos (poistot punaisella, lisäykset vihreällä)'}),diff,warn,
    make('label',{for:'s2050-why',text:'Perustelut *'}),why,
    make('label',{for:'s2050-src',text:'Lähteet (valinnainen)'}),src,
    make('label',{for:'s2050-title',text:'Lyhyt otsikko (valinnainen)'}),title,msg,make('button',{type:'button',class:'s2050-editor-ghost',text:'Ehdota kuvaa, kuvatekstiä tai uutta osiota',onclick:()=>{if(confirmLeave()){const anchor=active.dataset.edit;stop(true);openVisual(anchor);}}}),
    make('p',{class:'s2050-editor-note',text:'Älä lisää henkilötietoja tai luottamuksellista aineistoa.'})),
   make('div',{class:'s2050-editor-foot'},send,make('button',{type:'button',class:'s2050-editor-ghost',text:'Peruuta',onclick:()=>{if(confirmLeave())stop(true);}})));
  document.body.append(panel);banner.hidden=true;
  activeInput=update;active.addEventListener('input',update);update();requestAnimationFrame(fit);
 }
 async function openVisual(anchor){
  const type=make('select',{'aria-label':'Ehdotuksen tyyppi'},make('option',{value:'image',text:'Kuva tai kuvateksti'}),make('option',{value:'section',text:'Uusi sisältölohko'}));
  const section=make('select',{'aria-label':'Valmisteluosio'}),label=make('label',{text:'Valmisteluosio'});
  const title=make('input',{maxlength:'160'}),ref=make('input',{maxlength:'500'}),alt=make('input',{maxlength:'500'}),caption=make('textarea',{rows:'3',maxlength:'4000'}),rights=make('textarea',{rows:'2',maxlength:'4000'}),why=make('textarea',{rows:'3',maxlength:'4000'}),msg=make('p',{role:'status'});
  const field=(text,el)=>make('label',{text},el);
  const imageFields=make('div',{},field('Kuvan osoite, tiedostonimi tai tunnistettava kuvaus *',ref),field('Vaihtoehtoinen teksti (saavutettavuus)',alt),field('Lähde ja käyttöoikeus *',rights));
  const contentLabel=make('label',{text:'Kuvateksti / muutos *'},caption);
  type.onchange=()=>{imageFields.hidden=type.value!=='image';contentLabel.firstChild.textContent=type.value==='image'?'Kuvateksti / muutos *':'Uuden sisältölohkon teksti *';};
  const send=make('button',{type:'button',text:preview?'Esikatselu – ei lähetetä':'Lähetä asiantuntijalle',disabled:''});
  const sheet=make('div',{class:'s2050-editor-panel',role:'dialog','aria-label':'Laajempi sisältöehdotus'},
   make('div',{class:'s2050-editor-head'},make('h2',{text:'Laajempi sisältöehdotus'}),make('button',{type:'button',class:'s2050-editor-ghost',text:'Sulje',onclick:()=>{if(confirm('Suljetaanko ehdotus?'))stop(false);}})),
   make('div',{class:'s2050-editor-body'},make('p',{class:'s2050-editor-note',text:'Kohde: '+page+' #'+anchor+'. Ehdotus arvioidaan ennen tekoälylle välittämistä. Kuvaa ei ladata tai julkaista automaattisesti.'}),field('Ehdotuksen tyyppi',type),label,section,field('Otsikko *',title),imageFields,contentLabel,field('Perustelut *',why),msg),
   make('div',{class:'s2050-editor-foot'},send));
  panel=sheet;document.body.append(sheet);banner.hidden=true;
  const target=page+'#'+anchor;
  if(preview){section.append(make('option',{value:'JS-V01',text:'Esimerkkiosio – lähtötilanne'}));return;}
  try{const t=await token();const r=await fetch(new URL('/api/preparation',workspace),{headers:{Authorization:'Bearer '+t},cache:'no-store'});if(!r.ok)throw Error();const {sections}=await r.json();if(panel!==sheet)return;for(const x of sections)section.append(make('option',{value:x.id,text:x.id+' · '+x.title}));send.disabled=!section.options.length;}catch{msg.textContent='Valmisteluosioita ei saatu ladattua. Sulje ja yritä uudelleen.';}
  send.onclick=async()=>{if(preview||send.disabled)return;
   if(!title.value.trim()||!caption.value.trim()||!why.value.trim()||(type.value==='image'&&(!ref.value.trim()||!rights.value.trim()))){msg.textContent='Täytä tähdellä merkityt kentät.';return;}
   send.disabled=true;const image=type.value==='image';
   const body={section:section.value,title:(image?'Kuva: ':'Sisältö: ')+title.value.trim().slice(0,145),target,change:image?'Kuva tai kuvateksti: '+ref.value+'\nVaihtoehtoinen teksti: '+alt.value+'\nKuvateksti / muutos: '+caption.value:caption.value,rationale:why.value,sources:image?rights.value:''};
   try{const t=await token();const r=await fetch(new URL('/api/editorial',workspace),{method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});if(!r.ok)throw Error();msg.textContent='Ehdotus lähetetty asiantuntijalle.';send.textContent='Lähetetty';}catch{msg.textContent='Lähetys epäonnistui. Yritä uudelleen.';send.disabled=false;}
  };
 }
 const onClick=e=>{
  if(!on||e.target.closest('.s2050-editor-panel,.s2050-editor-toggle'))return;
  const el=e.target.closest('[data-edit]');
  if(el===active){if(e.target.closest('a'))e.preventDefault();return;}
  if(el){e.preventDefault();e.stopPropagation();start(el);}
 };
 const onKey=e=>{
  if(!on)return;
  if(e.key==='Escape'&&active){if(confirmLeave())stop(true);return;}
  const el=e.target.closest?.('[data-edit]');
  if(el&&el!==active&&(e.key==='Enter'||e.key===' ')){e.preventDefault();start(el);return;}
  if(el&&el===active&&e.key==='Enter'){e.preventDefault();if(e.shiftKey)document.execCommand('insertLineBreak');}
 };
 const onPaste=e=>{if(!active||!active.contains(e.target))return;e.preventDefault();const t=(e.clipboardData?.getData('text/plain')??'').replace(/\s+/g,' ');document.execCommand('insertText',false,t);};
 const onDrop=e=>{if(active&&active.contains(e.target))e.preventDefault();};
 document.addEventListener('click',onClick,true);document.addEventListener('keydown',onKey,true);document.addEventListener('paste',onPaste,true);document.addEventListener('drop',onDrop,true);
 toggle.addEventListener('click',()=>setMode(!on));
 mounted={preview,toggle,destroy(){stop(true);setMode(false);document.removeEventListener('click',onClick,true);document.removeEventListener('keydown',onKey,true);document.removeEventListener('paste',onPaste,true);document.removeEventListener('drop',onDrop,true);toggle.remove();banner.remove();style.remove();}};
 return mounted;
}
