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
