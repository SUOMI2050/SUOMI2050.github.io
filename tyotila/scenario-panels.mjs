import {tr as t,number,scenarioLanguage} from './scenario-language.mjs';
import {renderDecisionTools} from './decision-ui.mjs';
import {PROJECTS,FIELDS,baseline,calculate,scenarioRole,canTuneAdvanced,projectFromPath} from './scenario-model.mjs';
const definitions=[
 ['cost','Kustannukset','M3 3h18v18H3z M7 7h10 M7 11h3 M14 11h3 M7 15h3 M14 15h3',['cost','fixed']],
 ['investment','Investoinnit','M3 21h18 M5 21V7l7-4 7 4v14 M9 10h1 M14 10h1 M9 14h1 M14 14h1',['facility','equipment','other']],
 ['profit','Kannattavuus','M3 3v18h18 M7 15l4-4 4 2 5-7',['units','price']],
 ['funding','Rahoitus','M3 6h18v14H3z M3 9h18 M15 14h6',['grant','equity','debt','interest','term']],
 ['ownership','Omistus','M12 3v9h9 M21 12a9 9 0 1 1-9-9',['community','publicShare']],
 ['logistics','Logistiikka','M3 6h12v12H3z M15 10h4l3 4v4h-7 M7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M18 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4',['freight','exportShare']],
 ['impact','Vaikutukset','M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M2 21v-3a6 6 0 0 1 12 0v3 M17 5a4 4 0 0 1 0 7 M22 21v-3a6 6 0 0 0-5-6',['jobs','benefit']],
 ['scenario','Skenaariot','M4 5h16 M4 12h16 M4 19h16 M8 2v6 M16 9v6 M10 16v6',['years','discount']]
];
const advanced=new Set(['interest','term','community','publicShare','benefit','years','discount']);
const fmt=(n,d=2)=>n===null?'–':number(n,scenarioLanguage(),d);
const euro=n=>fmt(n)+' M€';
const num=(n,suffix)=>n===null?t('Ei saavuteta'):fmt(n)+' '+t(suffix);
let instance=null;
function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function icon(path){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.65');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',path);svg.append(p);return svg;}
function button(text,fn){const b=node('button',text);b.type='button';b.addEventListener('click',fn);return b;}
export function clearScenarioPanels(){if(instance){instance.destroy();instance=null;}}
export function mountScenarioPanels(role,{path=location.pathname,call=null,preview=false}={}){
 if(!scenarioRole(role)){clearScenarioPanels();return;}
 if(instance?.role===role)return;clearScenarioPanels();
 if(!document.getElementById('scenario-css')){const link=node('link');link.id='scenario-css';link.rel='stylesheet';link.href='/tyotila/scenario-panels.css?v=3';document.head.append(link);}
 const host=node('div',undefined,'s2050-tools');host.id='s2050-tools';const rail=node('div',undefined,'s2050-rail');rail.setAttribute('role','navigation');rail.setAttribute('aria-label',t('Hankkeen laskentatyökalut'));
 const drawer=node('aside',undefined,'s2050-drawer');drawer.id='s2050-drawer';drawer.hidden=true;drawer.setAttribute('aria-labelledby','s2050-drawer-title');
 const bar=node('div',undefined,'s2050-head');const heading=node('h2',t('Laskelmat'));heading.id='s2050-drawer-title';const close=button('×',()=>closeDrawer());close.className='s2050-close';close.setAttribute('aria-label',t('Sulje laskentapaneeli'));bar.append(heading,close);
 const body=node('div',undefined,'s2050-body');drawer.append(bar,body);host.append(rail,drawer);document.body.append(host);
 let project=projectFromPath(path),active=null,lastButton=null,source=null,disposed=false,loading=false,error=false;
 const states=new Map(),buttons=new Map();const expert=canTuneAdvanced(role);
 const toggler=button(t('Laskelmat'),()=>{rail.classList.toggle('s2050-expanded');toggler.setAttribute('aria-expanded',String(rail.classList.contains('s2050-expanded')));});toggler.className='s2050-toggle';toggler.setAttribute('aria-expanded','false');rail.append(toggler);
 const available=expert?[...definitions,['documents',t('Asiakirjat'),'M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h8',[]]]:definitions;
 for(const d of available){const b=button('',()=>{lastButton=b;if(active===d[0]&&!drawer.hidden){closeDrawer();return;}active=d[0];drawer.hidden=false;drawer.classList.add('s2050-open');rail.classList.add('s2050-expanded');toggler.setAttribute('aria-expanded','true');sync();render();if(!source&&!loading)load();close.focus();});b.title=t(d[1]);b.setAttribute('aria-label',t(d[1]));b.setAttribute('aria-controls',drawer.id);b.setAttribute('aria-expanded','false');b.append(icon(d[2]),node('span',t(d[1])));rail.append(b);buttons.set(d[0],b);}
 function sync(){for(const [id,b] of buttons){b.setAttribute('aria-expanded',String(!drawer.hidden&&active===id));b.classList.toggle('s2050-selected',!drawer.hidden&&active===id);}}
 function closeDrawer(){drawer.hidden=true;drawer.classList.remove('s2050-open');active=null;sync();rail.classList.remove('s2050-expanded');toggler.setAttribute('aria-expanded','false');lastButton?.focus();}
 const key=e=>{if(e.key==='Escape'&&!drawer.hidden)closeDrawer();};document.addEventListener('keydown',key);
 const destroy=()=>{disposed=true;document.removeEventListener('keydown',key);host.remove();states.clear();};instance={role,destroy};
 async function load(){loading=true;error=false;render();try{const r=await fetch('/karkihankkeet/data/rahoitusmallit.json',{cache:'no-cache'});if(!r.ok)throw Error();const v=await r.json();if(!Object.values(PROJECTS).every(p=>v.projects.find(x=>x.id===p.id)?.actions?.every(a=>typeof a.title==='string'&&Number.isFinite(a.cost)&&a.cost>=0)))throw Error();if(!disposed)source=v;}catch{error=true;}finally{loading=false;if(!disposed&&!drawer.hidden)render();}}
 function actions(){return source.projects.find(p=>p.id===PROJECTS[project].id).actions;}
 function state(){if(!states.has(project))states.set(project,baseline(project,actions()));return states.get(project);}
 function render(){
  if(disposed||drawer.hidden)return;const d=available.find(x=>x[0]===active);if(!d)return;heading.textContent=t(d[1]);body.replaceChildren();
  const select=node('select');select.id='s2050-project';const label=node('label',t('Kärkihanke'));label.htmlFor=select.id;for(const [id,p] of Object.entries(PROJECTS)){const opt=node('option',t(p.name));opt.value=id;opt.selected=id===project;select.append(opt);}select.addEventListener('change',()=>{project=select.value;render();});body.append(label,select,node('p',t('Oma laskentakokeilu – ei tallennu eikä muuta yhteisiä aineistoja. Kaupalliset lähtöarvot ovat havainnollistavia oletuksia.'),'s2050-note'));
  if(!source){body.append(node('p',error?t('Lähtötietoja ei saatu ladattua.'):t('Ladataan lähtötietoja…')));if(error)body.append(button(t('Yritä uudelleen'),load));return;}
  if(active==='documents'){renderDecisionTools(body,{project,scenario:structuredClone(state()),call,preview});return;}
  const s=state(),outputs=node('div',undefined,'s2050-metrics');outputs.setAttribute('aria-live','polite');const sliders=node('div',undefined,'s2050-sliders'),refreshers=[];
  const set=(k,v)=>{s[k]=v;if(k==='community'||k==='publicShare'){const other=k==='community'?'publicShare':'community';s[other]=Math.min(s[other],100-v);}update();};
  function slider(id,text,min,max,step,unit,get,put,editable=true){const field=node('div',undefined,'s2050-field');const row=node('div',undefined,'s2050-label');const l=node('label',text);l.htmlFor=id;const out=node('output');out.htmlFor=id;row.append(l,out);field.append(row);const input=node('input');input.type='range';input.id=id;input.min=min;input.max=max;input.step=step;input.disabled=!editable;input.addEventListener('input',()=>put(input.valueAsNumber));field.append(input);sliders.append(field);refreshers.push(()=>{const v=get();input.value=v;out.textContent=fmt(v)+' '+unit;});}
  for(const k of d[3]){const [text,min,max,step,unit]=FIELDS[k];slider('s2050-'+k,t(text),min,max,step,t(unit),()=>s[k],v=>set(k,v),expert||!advanced.has(k));}
  if(active==='cost'){sliders.append(node('h3',t('Julkinen pilottikehys (erillinen investoinneista)')));actions().forEach((a,i)=>slider('s2050-pilot-'+i,t(a.title),0,20,.1,'M€',()=>s.pilot[i],v=>{s.pilot[i]=v;update();},expert));sliders.append(node('p',t('Pilottien lähtöarvot: rahoitusmallit 28.12.2026, alustava julkinen kustannuskehys.'),'s2050-note'));}
  if(!expert&&(d[3].some(k=>advanced.has(k))||active==='cost'))body.append(node('p',t('Asiantuntija- ja päättäjätaso voi säätää myös harmaita lähtöoletuksia.'),'s2050-note'));
  const summary=node('div',undefined,'s2050-overview');
  function kpi(label,value){const item=node('div',undefined,'s2050-kpi');item.append(node('span',label),node('strong',value));return item;}
  function update(){refreshers.forEach(f=>f());const c=calculate(s);const results={
   cost:[[t('Muuttuva tuotanto / v'),euro(c.production)],[t('Logistiikka / v'),euro(c.logistics)],[t('Käyttökulut / v'),euro(c.operating)],[t('Julkiset pilotit'),euro(c.pilot)]],
   investment:[[t('Alkuinvestoinnit'),euro(c.investment)],[t('Julkiset pilotit erikseen'),euro(c.pilot)],[t('Rahoitusvaje (+) / ylimäärä (−)'),euro(c.balance)]],
   profit:[[t('Liikevaihto / v'),euro(c.revenue)],[t('Käyttökate / v'),euro(c.ebitda)],[t('Myyntimäärän kannattavuusraja'),num(c.breakEven,'kpl/v')],[t('Yksinkertainen takaisinmaksu'),num(c.payback,'v')]],
   funding:[[t('Rahoitusta oletettu'),euro(c.financing)],[t('Rahoitusvaje (+) / ylimäärä (−)'),euro(c.balance)],[t('Lainan vuosierä'),euro(c.service)],[t('Käyttökate − lainan vuosierä'),euro(c.cash)]],
   ownership:[[t('Kansalais- ja osuuskuntapääoma'),euro(c.communityEquity)],[t('Julkinen oma pääoma'),euro(c.publicEquity)],[t('Muu oma pääoma'),euro(c.otherEquity)]],
   logistics:[[t('Kuljetuskulut / v'),euro(c.logistics)],[t('Vientimyynti / v'),euro(c.exportRevenue)]],
   impact:[[t('Nettolisätyöpaikat (oletus)'),fmt(s.jobs,0)],[t('Julkistalouden nettohyöty / v'),euro(c.netPublic)],[t('Julkistalouden osittainen nykyarvo'),euro(c.pubNpv)]],
   scenario:[[t('Tuotannon kassavirtapohjainen nykyarvo'),euro(c.npv)],[t('Julkistalouden osittainen nykyarvo'),euro(c.pubNpv)]]
  };outputs.replaceChildren(...results[active].map(x=>kpi(...x)));summary.replaceChildren(kpi(t('Investoinnit'),euro(c.investment)),kpi(t('Käyttökate / v'),euro(c.ebitda)),kpi(t('Rahoitusvaje (+)'),euro(c.balance)));}
  if(active==='scenario'){const presets=node('div',undefined,'s2050-presets');for(const [name,factor,costFactor] of [[t('Varovainen'),.6,1.15],[t('Perus'),1,1],[t('Kasvu'),1.5,.95]])presets.append(button(name,()=>{const b=baseline(project,actions());s.units=Math.round(b.units*factor/5)*5;s.cost=Math.round(b.cost*costFactor/5000)*5000;update();}));body.append(presets);}
  body.append(outputs,sliders,node('h3',t('Skenaarion yhteenveto')),summary);
  const notes={profit:t('Käyttökate ennen poistoja, korkoja ja veroja. Takaisinmaksu ei huomioi vuosittaista vaihtelua.'),funding:t('Rahoitusosuudet ovat oletuksia, eivät tukikelpoisuutta tai lainapäätöksiä. Lainan vuosierä on vakioannuiteetti. Käyttökate miinus lainan vuosierä ei ole täydellinen kassavirta.'),ownership:t('Omistusosuudet koskevat oletettua omaa pääomaa. Ei sijoituskutsu eikä arvio kansalaisrahaston oikeudellisesta soveltuvuudesta.'),impact:t('Julkistalouden osittainen nykyarvo = työpaikkojen oletettu nettohyöty diskontattuna vähennettynä piloteilla ja oletetulla investointiavustuksella. Ei sisällä kaikkia julkisia kustannuksia tai hyötyjä.'),scenario:t('Tuotannon nykyarvo perustuu vakioituun käyttökatteeseen ja alkuinvestointiin ennen veroja, käyttöpääomaa, jäännösarvoa ja korvausinvestointeja. Ei lopullinen investointilaskelma.')};
  if(notes[active])body.append(node('p',notes[active],'s2050-note'));
  if(active==='funding'){const a=node('a',t('Tarkastele rahoituslähteitä ja määräaikoja'));a.href='/tyotila/?lang='+scenarioLanguage()+'#funding';body.append(a);}
  const reset=button(t('Palauta hankkeen lähtöarvot'),()=>{states.delete(project);render();});reset.className='s2050-reset';body.append(reset);update();
 }
}
