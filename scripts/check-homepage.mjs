import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {linksFor,projectNames} from '../karkihankkeet/section-rail.mjs';
import {makeEntry,searchEntries} from '../etusivu-haku.mjs';
const html=readFileSync('index.html','utf8');
assert.ok(html.indexOf('id="alueet"')<html.indexOf('id="kokonaisuus"'));
for(const id of ['alueet','lyhyesti','yhteinen-kokonaisuus','kysymys','periaatteet','kartta','liity','osallistu'])assert.match(html,new RegExp('id="'+id+'"'));
const entries=[...html.matchAll(/class="dir-item" href="([^"]+)" data-k="([^"]+)"\s*><b>(.*?)<\/b><span>(.*?)<\/span>/g)].map(([,href,keywords,title,desc])=>makeEntry({href,keywords,title,desc}));
assert.equal(entries.length,58);
assert.equal(new Set(entries.map(e=>e.href)).size,58);
for(const e of entries)if(!e.href.startsWith('https://'))assert.ok(existsSync(e.href),e.href);
for(const project of Object.keys(projectNames))for(const link of linksFor(project)){
 const href='karkihankkeet/'+project+'/'+link.file;
 assert.equal(entries.filter(e=>e.href===href).length,1,href);
 assert.ok(html.includes('href="'+href+'"'),href);
}
for(const [q,href] of [['jarvi rahoitus','karkihankkeet/jarvi2050/rahoitus.html'],['pohjoinen logistiikka','karkihankkeet/pohjois2050/logistiikka.html'],['kemi tutkimus','karkihankkeet/pohjois2050/tutkimus.html'],['kotka omistus','karkihankkeet/kaakkois2050/omistus.html']]){
 assert.ok(searchEntries(entries,q).some(e=>e.href===href),q);
}
assert.equal(searchEntries(entries,'ei osumia xyz').length,0);
assert.equal(searchEntries(entries,'').length,58);
assert.deepEqual(searchEntries([makeEntry({title:'Puu',groupId:'one'}),makeEntry({title:'Puu',groupId:'two'})],'puu','two').map(e=>e.groupId),['two']);
assert.match(html,/luvut eivät sisällä Oulua/);
assert.match(readFileSync('karkihankkeet/index.html','utf8'),/id="aluevertailu"/);
assert.ok((html.match(/class="tab-picture"/g)||[]).length>=3);
assert.match(html,/hidden data-auth-only>Äänestys/);
assert.match(html,/id="osallistu" hidden data-auth-only/);
console.log('OK: etusivu, 58 aineistolinkkiä, 36 konseptiosiota, yhteinen haku, viitemaakunnat ja vierailijan näkymä.');

// The opening panel and pagination must work independently of the animation.
import {pageCount,pageFor,isOnPage} from '../etusivu-projects.mjs';
for(const [n,p] of [[0,1],[1,1],[3,1],[4,2],[6,2],[7,3]])assert.equal(pageCount(n),p);
assert.equal(pageFor(6),2);
assert.deepEqual(Array.from({length:7},(_,i)=>i).filter(i=>isOnPage(i,1)),[3,4,5]);
assert.match(html,/class="ppanels">\s*<header class="hero project-home" id="hanke-aloitus"/);
assert.ok(html.indexOf('class="ptabs"')<html.indexOf('id="homeIntro"'));
assert.doesNotMatch(html,/id="tab-aloitus"|class="project-actions"/);
assert.doesNotMatch(html,/<h2[^>]*>Alueet ja kärkihankkeet<\/h2>|Alueellisia kokeiluja, joista voi kasvaa yhteinen tuotanto- ja vientiverkosto\./);
assert.match(html,/<a class="brand" href="\.\/">/);
assert.match(html,/class="intro-wordmark"><svg class="iw-logo"[^>]+aria-label="Suomi Finland 2050">.*?>Suomi<\/text>.*?>Finland<\/text>.*?>2050<\/text>/);
assert.ok(html.indexOf('class="hi-map"')<html.indexOf('id="intro-wordmark"')&&html.indexOf('class="hi-map"')<html.indexOf('id="homeIntro"'));
assert.match(html,/class="project-pager"[^>]+hidden/);
assert.match(html,/src="etusivu-projects\.mjs\?v=2"/);
assert.match(html,/src="etusivu-intro\.js\?v=6"/);
assert.doesNotMatch(html,/id="homeEdgeBrand"/);
assert.equal((html.match(/class="tab-picture"/g)||[]).length,(html.match(/class="ppanel" id="hanke-/g)||[]).length);
const introCss=readFileSync('etusivu.css','utf8');
assert.match(introCss,/\.home27 \.home-intro-backdrop\{display:contents\}/);
assert.doesNotMatch(introCss,/\.hi-stage|hi-overlay/);
assert.match(introCss,/\.home27 \.ppanels>\[hidden\]/);
const {runInNewContext}=await import('node:vm');
const introSource=readFileSync('etusivu-intro.js','utf8');
function intro({seen=false,reduced=false,hash='',search='',blocked=false,observe=false}={}){
  const events=new Map(),storage=new Map(),classes=new Set();
  if(seen)storage.set('suomi2050.home-intro.panel.v1','1');
  let timer,observerCallback;
  const target=(name,extras={})=>({...extras,addEventListener:(type,fn)=>events.set(name+':'+type,fn),removeEventListener:type=>events.delete(name+':'+type)});
  const skip=target('skip'),stage={};
  const panel={hidden:false,querySelector:()=>stage};
  const backdrop=target('backdrop',{hidden:true,querySelector:s=>s==='button'?skip:null,classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)}});
  const motion=target('motion',{matches:reduced});
  const document=target('doc',{getElementById:id=>id==='homeIntro'?backdrop:id==='hanke-aloitus'?panel:null});
  const IntersectionObserver=class{constructor(fn){observerCallback=fn}observe(){}disconnect(){}};
  const window=target('window',{matchMedia:()=>motion,...(observe?{IntersectionObserver}:{})});
  runInNewContext(introSource,{document,window,IntersectionObserver,location:{hash,search},URLSearchParams,performance:{now:()=>0},requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{},
    sessionStorage:{getItem:key=>{if(blocked)throw Error('disabled');return storage.get(key)},setItem:(key,v)=>storage.set(key,v)},
    setTimeout:fn=>{timer=fn;return 1},clearTimeout:()=>{timer=undefined}});
  return {backdrop,classes,storage,fire:(name,event)=>events.get(name)?.(event),expire:()=>timer?.(),visible:()=>observerCallback?.([{isIntersecting:true}])};
}
for(const options of [{reduced:true},{hash:'#hanke-jarvi'},{search:'?no-intro'}]){
  const state=intro(options);assert.equal(state.backdrop.hidden,true);assert.equal(state.classes.size,0);
}
for(const event of ['backdrop:animationend','skip:click','doc:projectchange','window:pagehide','motion:change','timeout']){
  const state=intro();assert.equal(state.backdrop.hidden,false);assert.equal(state.storage.size,0);
  if(event==='timeout')state.expire();else state.fire(event,{target:state.backdrop});
  assert.equal(state.backdrop.hidden,true);assert.equal(state.classes.size,0);
}
{const state=intro({hash:'#alueet',observe:true});assert.equal(state.backdrop.hidden,true);state.visible();assert.equal(state.backdrop.hidden,false);state.fire('doc:projectchange');assert.equal(state.backdrop.hidden,true);}
{const state=intro({observe:true});state.fire('doc:projectchange');state.visible();assert.equal(state.backdrop.hidden,true);}
for(const options of [{seen:true},{blocked:true},{}]){
  const state=intro(options);assert.equal(state.backdrop.hidden,false);
  state.expire();assert.equal(state.backdrop.hidden,true);
}
assert.doesNotMatch(introSource,/sessionStorage/);
console.log('OK: yhteinen aloitusikkuna, sivutus, animaatio jokaisella latauksella, ohitus, syvälinkit ja vähennetty liike.');

// Navigation remains closed on load; all links and the auth/preview host are inside it.
assert.match(html,/<details id="home-menu" class="site-menu">\s*<summary[^>]*aria-label="Päävalikko"/);
const menuMarkup=html.match(/<details id="home-menu"[\s\S]*?<\/details>/)?.[0];
assert.ok(menuMarkup);
for(const item of ['class="brand"','class="navlinks"','id="auth-nav"','class="nav-find"','data-auth-only'])assert.ok(menuMarkup.includes(item));
assert.match(html,/src="etusivu-menu\.js\?v=3"/);
assert.match(readFileSync('site-menu.css','utf8'),/\.site-menu:not\(\[open\]\) \.site-menu-panel\{display:none!important\}/);
{
  const events={},inside={},outside={},toggle={focus(){this.focused=true}};
  const menu={open:false,querySelector:()=>toggle,contains:el=>el===inside,addEventListener:(type,fn)=>events['menu:'+type]=fn};
  const document={activeElement:outside,getElementById:()=>menu,addEventListener:(type,fn)=>events[type]=fn};
  runInNewContext(readFileSync('etusivu-menu.js','utf8'),{document});
  assert.equal(menu.open,false);
  menu.open=true;events.click({target:inside});assert.equal(menu.open,true);
  events.click({target:outside});assert.equal(menu.open,false);
  menu.open=true;events.keydown({key:'Escape',preventDefault(){}});assert.equal(menu.open,false);assert.equal(toggle.focused,true);
  menu.open=true;events['menu:click']({target:{closest:()=>({})}});assert.equal(menu.open,false);
  menu.open=true;events['menu:click']({target:{closest:()=>null}});assert.equal(menu.open,true);
}
console.log('OK: suljettu kolmen viivan valikko, kirjautumis- ja rooliohjaimet sen sisällä, sulkeminen valinnalla, ulkopuolelta ja Esc-näppäimellä.');
// Exercise the actual controller with seven simulated regions without adding fictional projects.
function switcher(n,hash=''){
  const node=(id,controls)=>({id,hidden:false,attrs:{'aria-controls':controls},handlers:{},classList:{add(){},remove(){}},getAttribute(k){return this.attrs[k]},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this.handlers[k]=f},focus(){this.focused=true},scrollIntoView(){this.scrolled=true}});
  const panels=Array.from({length:n+1},(_,i)=>node('panel-'+i));
  const tabs=panels.map((p,i)=>node('tab-'+i,p.id));
  const prev=node('prev'),next=node('next'),count=node('count'),pager=node('pager'),root=node('root'),container=node('panels');
  pager.querySelector=s=>({'[data-page-prev]':prev,'[data-page-next]':next,'[data-page-count]':count}[s]);
  root.querySelectorAll=()=>tabs.slice(1);root.querySelector=()=>pager;
  const events={},location={hash};
  const document={querySelector:s=>s==='.project-switcher'?root:container,getElementById:id=>id==='hanke-aloitus'?panels[0]:panels.find(p=>p.id===id),dispatchEvent(){}};
  runInNewContext(readFileSync('etusivu-projects.mjs','utf8').replaceAll('export const','const'),{document,location,Event,matchMedia:()=>({matches:true}),requestAnimationFrame:f=>f(),addEventListener:(k,f)=>events[k]=f});
  return {panels,tabs,prev,next,count,pager,location,events};
}
{
  const s=switcher(7);
  const visible=()=>s.tabs.slice(1).filter(t=>!t.hidden).map(t=>t.id);
  assert.deepEqual(visible(),['tab-1','tab-2','tab-3']);
  assert.equal(s.panels[0].hidden,false);assert.equal(s.count.textContent,'1 / 3');
  s.next.handlers.click();assert.deepEqual(visible(),['tab-4','tab-5','tab-6']);assert.equal(s.panels[0].hidden,false);
  s.tabs[4].handlers.click();assert.equal(s.panels[4].hidden,false);assert.equal(s.panels[0].hidden,true);
  s.next.handlers.click();assert.deepEqual(visible(),['tab-7']);assert.equal(s.panels[7].hidden,false);assert.equal(s.next.disabled,true);
  s.prev.handlers.click();assert.equal(s.panels[4].hidden,false);
  s.location.hash='#panel-0';s.events.hashchange();assert.equal(s.panels[0].hidden,false);assert.equal(s.tabs[1].tabIndex,0);
  s.location.hash='#panel-7';s.events.hashchange();assert.equal(s.panels[7].hidden,false);assert.equal(s.panels[7].scrolled,true);
}
{const s=switcher(3);assert.equal(s.pager.hidden,true);assert.equal(s.panels.filter(p=>!p.hidden).length,1);}
console.log('OK: sivutuksen ohjain testattu myös seitsemällä alueella, paluu aloitukseen ja syvälinkki viimeiselle sivulle.');
