import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {projectForPath,linksFor,projectNames} from '../karkihankkeet/section-rail.mjs';
for(const project of Object.keys(projectNames)){
 const links=linksFor(project);
 assert.equal(links.length,12);
 assert.equal(new Set(links.map(l=>l.file)).size,12);
 assert.equal(projectForPath('/karkihankkeet/'+project+'/'),project);
 for(const l of links) assert.ok(existsSync('karkihankkeet/'+project+'/'+l.file),l.file);
 for(const f of readdirSync('karkihankkeet/'+project).filter(f=>f.endsWith('.html'))){
  const html=readFileSync('karkihankkeet/'+project+'/'+f,'utf8');
  assert.match(html,/section-rail\.mjs/);
  assert.match(html,/section-rail\.css/);
 }
}
assert.equal(projectForPath('/karkihankkeet/alueet/jarvi-suomi.html'),'jarvi2050');
assert.equal(projectForPath('/karkihankkeet/etela-kymenlaakso-syventava.html'),'kaakkois2050');
assert.equal(projectForPath('/karkihankkeet/oulu-kemi.html'),'pohjois2050');
assert.equal(projectForPath('/karkihankkeet/'),undefined);
for(const file of ['index.html','karkihankkeet/index.html']){
 const html=readFileSync(file,'utf8');
 assert.equal([...html.matchAll(/class="editorial-picture"/g)].length,3);
 assert.ok(html.includes('editorial.js'));
}
console.log('OK: 36 osion pikavalinnat, kolmen hankkeen linkitys ja kuvalliset tiivistelmät.');
