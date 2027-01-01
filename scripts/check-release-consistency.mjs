import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
assert.equal(read('backend/neon-ui/workspace.js'), read('tyotila/workspace.js'), 'Työtilan julkaisupaketti vanhentunut: npm --prefix backend run build ja kopioi neon-ui/workspace.js tyotila/workspace.js:ksi.');
const version=read('perustamiskirja.md').match(/Versio (\d+\.\d+)/)?.[1];
assert.ok(version);
assert.ok(read('README.md').includes('Perustamiskirjan luonnos '+version));
assert.ok(read('ROADMAP.md').includes('perustamiskirjan '+version));
assert.ok(read('valmistelu/kehityspolku.html').includes('perustamiskirjan '+version));
for(const file of ['index.html','karkihankkeet/index.html']){
 const html=read(file);
 for(const folder of ['kaakkois2050','jarvi2050','pohjois2050']) assert.match(html,new RegExp('href="(?:karkihankkeet/)?'+folder+'/'));
}
const map=read('karkihankkeet/index.html');
const shapes=new Set([...map.matchAll(/<path id="(hub-shape-\d+)"/g)].map(m=>m[1]));
assert.ok(shapes.size>0);
for(const m of map.matchAll(/<use\b[^>]*href="#(hub-shape-\d+)"/g))assert.ok(shapes.has(m[1]));
console.log('OK: perustamiskirjan versio, kolme ensisijaista konseptia, kartan muotoviitteet ja työtilan julkaisupaketti.');
