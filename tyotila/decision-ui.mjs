import {tr,number,timestamp,scenarioLanguage} from './scenario-language.mjs';
const labels={support:'Puollan jatkovalmistelua',revise:'Palautan täydennettäväksi',oppose:'En puolla jatkovalmistelua',withdraw:'Perun aiemman kannan'};
const num=(v,lang)=>number(v,lang);
const resultLabels={pilot:'Julkiset pilotit',investment:'Alkuinvestoinnit',revenue:'Liikevaihto / v',production:'Muuttuvat tuotantokulut / v',logistics:'Logistiikka / v',operating:'Käyttökulut / v',ebitda:'Käyttökate / v',service:'Lainan vuosierä',cash:'Käyttökate − lainan vuosierä',financing:'Oletettu rahoitus',balance:'Rahoitusvaje (+) / ylimäärä (−)',exportRevenue:'Vientimyynti / v',communityEquity:'Kansalais- ja osuuskuntapääoma',publicEquity:'Julkinen oma pääoma',otherEquity:'Muu oma pääoma',netPublic:'Oletettu julkistalouden nettohyöty / v',pubNpv:'Julkistalouden osittainen nykyarvo',npv:'Tuotannon yksinkertaistettu nykyarvo',breakEven:'Myyntimäärän kannattavuusraja',payback:'Yksinkertainen takaisinmaksuaika'};
const date=(v,lang)=>timestamp(v,lang);
const disclaimer='Valmisteluaineisto – ei viranomaispäätös, rahoitussitoumus eikä oikeudellinen sähköinen allekirjoitus. Kaupalliset lähtöarvot ovat havainnollistavia oletuksia; tukikelpoisuutta ei ole vahvistettu.';
function node(t,s,doc=document){const n=doc.createElement(t);if(s!==undefined)n.textContent=s;return n;}
function btn(s,fn){const b=node('button',s);b.type='button';b.addEventListener('click',fn);return b;}
export function resultRows(s,lang=scenarioLanguage()){return Object.entries(resultLabels).map(([k,label])=>[tr(label,lang),num(s.results[k],lang)+(s.results[k]===null?'':' '+(k==='breakEven'?tr('kpl/v',lang):k==='payback'?tr('v',lang):'M€'))]);}
export function documentBody(root,detail,doc=document,lang=scenarioLanguage()){
 const t=s=>tr(s,lang),num=v=>number(v,lang),date=v=>timestamp(v,lang);
 const {document:d,reviews}=detail,s=d.snapshot;
 root.append(node('h1',s.title,doc),node('p',t(s.projectName)+t(' · Valmisteluasiakirja · ')+date(d.created_at),doc),node('p',t(disclaimer),doc),node('p',t('Otsikko, perustelut ja kannanottojen tekstit säilyvät alkuperäiskielellä. Kielivalinta ei muuta asiakirjaversiota tai sen tunnistetta.'),doc),node('p',t('Versiotunnus: ')+d.id,doc),node('p','SHA-256: '+d.fingerprint,doc));
 if(s.note){root.append(node('h2',t('Perustelut ja lähteet'),doc),node('p',s.note,doc));}
 function table(title,rows){root.append(node('h2',title,doc));const table=node('table',undefined,doc);for(const [a,b] of rows){const tr=node('tr',undefined,doc);tr.append(node('th',a,doc),node('td',b,doc));table.append(tr);}root.append(table);}
 table(t('Laskelman tulokset'),resultRows(s,lang));
 table(t('Lähtöoletukset'),s.assumptions.map(a=>[t(a.label),num(a.value)+' '+t(a.unit)]));
 table(t('Julkiset pilotit (erillään investoinneista)'),s.pilots.map(a=>[t(a.label),num(a.value)+t(' M€ (lähtöarvo ')+num(a.original)+' M€)']));
 root.append(node('p',t('Pilottien lähde: rahoitusmallit ')+s.sourceDate+t('. Malliversio ')+s.modelVersion+t('. Käyttökate ennen poistoja, korkoja ja veroja. Nykyarvo perustuu vakioituun käyttökatteeseen; ei täyttä kassavirta-, tase- tai rahoitushakemuslaskelmaa. Julkistalouden arvio ei kata kaikkia kustannuksia ja hyötyjä.'),doc),node('h2',t('Valmistelukannanotot'),doc),node('p',t('Kannanotot ovat henkilökohtaisia, eivät organisaation virallisia päätöksiä. Viimeisimmät enintään 200 tapahtumaa aikajärjestyksessä, myös perumiset.'),doc));
 if(!reviews.length)root.append(node('p',t('Ei vielä kannanottoja.'),doc));
 for(const r of reviews)root.append(node('h3',t(labels[r.choice])+' · '+date(r.created_at),doc),node('p',r.reviewer_email+' · '+(r.reviewer_role==='admin'?t('Ylläpitäjä'):t('Asiantuntija tai päättäjä')),doc),node('p',r.note,doc));
}
function printable(detail,lang){
 const t=s=>tr(s,lang);
 const w=window.open('','_blank');if(!w)throw Error('Popup blocked');
 w.opener=null;const d=w.document;d.documentElement.lang=lang;d.title='SUOMI 2050 – '+detail.document.snapshot.title;
 const style=node('style', '@page{size:A4;margin:16mm}body{font:12pt/1.45 system-ui,sans-serif;color:#142e27;max-width:800px;margin:24px auto;padding:12px}h1{font-size:25pt}h2{font-size:16pt;margin-top:24px;break-after:avoid}h3{font-size:13pt;break-after:avoid}p{white-space:pre-wrap;overflow-wrap:anywhere}table{border-collapse:collapse;width:100%;font-size:10pt}th,td{border-bottom:1px solid #d5ded8;padding:5px;text-align:left}th{width:63%;font-weight:500}tr{break-inside:avoid}button{padding:10px 15px;font:inherit}@media print{button,.print-help{display:none}body{margin:0;padding:0}}',d);
 d.head.append(style);const b=node('button',t('Tulosta / tallenna PDF'),d);b.onclick=()=>w.print();const help=node('p',t('Valitse tulostusikkunassa PDF; iPadissa voit avata esikatselun ja jakaa PDF-tiedoston.'),d);help.className='print-help';d.body.append(b,help);documentBody(d.body,detail,d,lang);
}
export function renderDecisionTools(root,{project,scenario,call,preview}){
 const lang=scenarioLanguage(),t=s=>tr(s,lang),num=v=>number(v,lang),date=v=>timestamp(v,lang);
 const desc=node('p',t('Luo laskelmasta muuttumaton asiakirjaversio ja jaa se työtilan päättäjille arvioitavaksi. ')+t(disclaimer));desc.className='s2050-note';root.append(desc);
 if(!call){root.append(node('p',t('Asiakirjapalvelu ei ole saatavilla.')));return;}
 const title=node('input');title.type='text';title.maxLength=160;title.placeholder=t('Asiakirjan otsikko');title.setAttribute('aria-label',t('Asiakirjan otsikko'));
 const note=node('textarea');note.maxLength=4000;note.placeholder=t('Perustelut, lähteet ja avoimet kysymykset');note.setAttribute('aria-label',t('Perustelut ja lähteet'));
 const status=node('p');status.setAttribute('role','status');
 const list=node('div'),detail=node('div');let selected=null,epoch=0;
 const act=async(fn)=>{status.textContent=t('Käsitellään…');try{await fn();status.textContent='';}catch{status.textContent=t('Toiminto ei onnistunut. Tarkista käyttöoikeus, yhteys ja tiedot.');}};
 async function show(id){const e=++epoch;const data=await call('/api/decision-documents/detail?id='+encodeURIComponent(id));if(e!==epoch)return;selected=data;detail.replaceChildren();const doc=data.document;
 const h=node('h3',doc.snapshot.title);detail.append(h,node('p',t('Versio ')+doc.id+' · '+date(doc.created_at)),node('p',t('Tunniste: ')+doc.fingerprint));
 if(doc.snapshot.note)detail.append(node('p',doc.snapshot.note));
 const assumptions=node('details'),summary=node('summary',t('Näytä asiakirjan kaikki lähtöarvot'));assumptions.append(summary);for(const a of doc.snapshot.assumptions)assumptions.append(node('p',t(a.label)+': '+num(a.value)+' '+t(a.unit)));for(const a of doc.snapshot.pilots)assumptions.append(node('p',t(a.label)+': '+num(a.value)+' M€'));detail.append(assumptions);
 for(const [k,v] of resultRows(doc.snapshot,lang)) {const p=node('p');p.append(node('b',k+': '),node('span',v));detail.append(p);}
 const printLang=node('select');printLang.id='decision-print-language';printLang.setAttribute('aria-label',t('Tulosteen kieli'));for(const [id,name] of [['fi','Suomi'],['en','English']]){const opt=node('option',name);opt.value=id;opt.selected=id===lang;printLang.append(opt);}
 const printLabel=node('label',t('Tulosteen kieli'));printLabel.htmlFor=printLang.id;
 detail.append(node('p',t('Otsikko, perustelut ja kannanottojen tekstit säilyvät alkuperäiskielellä. Kielivalinta ei muuta asiakirjaversiota tai sen tunnistetta.')),printLabel,printLang,btn(t('Avaa asiakirja / PDF'),()=>{try{printable(data,printLang.value);}catch{status.textContent=t('Salli uuden välilehden avaaminen PDF-tulostusta varten.');}}));
 detail.append(node('h3',t('Valmistelukannanotot')));
 for(const r of data.reviews)detail.append(node('p',date(r.created_at)+' · '+r.reviewer_email+' · '+t(labels[r.choice])+(r.note?' – '+r.note:'')));
 if(!data.reviews.length)detail.append(node('p',t('Ei vielä kannanottoja.')));
 if(preview)return;
 const choice=node('select');choice.setAttribute('aria-label',t('Valmistelukanta'));for(const [v,label] of Object.entries(labels)){const opt=node('option',t(label));opt.value=v;choice.append(opt);}
 const comment=node('textarea');comment.maxLength=2000;comment.placeholder=t('Kannanoton perustelu');comment.setAttribute('aria-label',t('Kannanoton perustelu'));
 const check=node('input');check.type='checkbox';const label=node('label');label.append(check,document.createTextNode(t(' Vahvistan henkilökohtaisen kannanoton juuri tähän asiakirjaversioon. Nimi-/sähköpostitieto ja kannanotto näkyvät työtilan päättäjille.')));
 const b=btn(t('Tallenna kannanotto'),()=>{if(!check.checked){status.textContent=t('Vahvista ensin kannanoton merkitys.');return;}b.disabled=true;act(async()=>{try{await call('/api/decision-documents/review',{body:{id:doc.id,fingerprint:doc.fingerprint,choice:choice.value,note:comment.value,confirm:true}});await show(doc.id);}finally{b.disabled=false;}});});detail.append(choice,comment,label,b);
 }
 async function refresh(){const r=await call('/api/decision-documents?project='+encodeURIComponent(project));list.replaceChildren(node('h3',t('Tallennetut asiakirjat')));for(const d of r.documents)list.append(btn(d.title+' · '+date(d.created_at),()=>act(()=>show(d.id))));if(!r.documents.length)list.append(node('p',t('Ei vielä tallennettuja asiakirjoja.')));}
 const save=btn(t('Tallenna asiakirjaversio'),()=>{if(!title.value.trim()){status.textContent=t('Anna asiakirjalle otsikko.');return;}save.disabled=true;act(async()=>{try{const r=await call('/api/decision-documents',{body:{project,title:title.value,note:note.value,scenario}});await refresh();await show(r.document.id);}finally{save.disabled=false;}});});
 if(!preview)root.append(title,note,node('p',t('Tallennettu asiakirja ja kannanotot näkyvät asiantuntija- ja päättäjätasolle. Älä lisää salassa pidettäviä tietoja.')),save);else root.append(node('p',t('Esikatselu – ei tallennusta eikä kannanottoja.')));
 root.append(status,list,detail);act(refresh);
}
