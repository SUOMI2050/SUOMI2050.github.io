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
assert.equal((html.match(/class="tab-picture"/g)||[]).length,3);
assert.match(html,/hidden data-auth-only>Äänestys/);
assert.match(html,/id="osallistu" hidden data-auth-only/);
console.log('OK: etusivu, 58 aineistolinkkiä, 36 konseptiosiota, yhteinen haku, viitemaakunnat ja vierailijan näkymä.');

// Exercise the arrival lifecycle without depending on an animation-capable browser.
const {runInNewContext}=await import('node:vm');
const introSource=readFileSync('etusivu-intro.js','utf8');
assert.match(html,/id="homeIntro" hidden/);
assert.match(html,/id="homeEdgeBrand" aria-hidden="true" hidden/);
assert.match(html,/src="etusivu-intro\.js\?v=3"/);
assert.match(html,/id="homeIntroLogo" aria-hidden="true"><i><\/i>SUOMI 2050</);
const introCss=readFileSync('etusivu.css','utf8');
assert.match(introCss,/@keyframes hi-logo/);
assert.doesNotMatch(introCss,/@keyframes hi-logo\{[^}]*rotate/);
assert.match(introCss,/rotate\(-90deg\)/);
function intro({seen=false,reduced=false,hash='',search='',blocked=false}={}){
  const events=new Map(),storage=new Map(),classes=new Set();
  if(seen)storage.set('suomi2050.home-intro.v1','1');
  let timer;
  const target=(name,extras={})=>({...extras,addEventListener:(type,fn)=>events.set(name+':'+type,fn),removeEventListener:type=>events.delete(name+':'+type)});
  const backdrop=target('backdrop',{hidden:true,contains:()=>false,classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)}});
  const brand=target('brand',{hidden:true,classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)}});
  const motion=target('motion',{matches:reduced});
  const document=target('doc',{getElementById:id=>id==='homeIntro'?backdrop:brand});
  runInNewContext(introSource,{document,window:target('window',{matchMedia:()=>motion}),location:{hash,search},URLSearchParams,
    sessionStorage:{getItem:key=>{if(blocked)throw Error('disabled');return storage.get(key)},setItem:(key,v)=>storage.set(key,v)},
    setTimeout:fn=>{timer=fn;return 1},clearTimeout:()=>{timer=undefined}});
  return {backdrop,brand,classes,storage,fire:(name,event)=>events.get(name)?.(event),expire:()=>timer?.()};
}
for(const options of [{seen:true},{reduced:true},{hash:'#alueet'},{search:'?no-intro'},{blocked:true}]){
  const state=intro(options);assert.equal(state.backdrop.hidden,true);assert.equal(state.brand.hidden,false);assert.equal(state.classes.size,0);
}
for(const event of ['backdrop:animationend','backdrop:click','doc:keydown','window:hashchange','motion:change','timeout']){
  const state=intro();assert.equal(state.backdrop.hidden,false);assert.equal(state.storage.size,1);
  if(event==='timeout')state.expire();else state.fire(event,{key:'Escape',target:state.backdrop});
  assert.equal(state.backdrop.hidden,true);assert.equal(state.classes.size,0);assert.equal(state.brand.hidden,false);
}
{const state=intro();state.fire('backdrop:animationend',{target:{}});assert.equal(state.backdrop.hidden,false);}
console.log('OK: aloitusanimaatio, logoon liukuva sanamerkki, 90° reunalogo, ohitus, istuntokohtaisuus, syvälinkit ja vähennetty liike.');
