import assert from 'node:assert/strict';
import fs from 'node:fs';
import {projects,topics,slugs} from './english-content.mjs';
import {linksFor} from '../karkihankkeet/section-rail.mjs';
const files=['index.html','karkihankkeet/index.html','karkihankkeet/alueet/index.html'];
for(const p of projects){
 const prefix='karkihankkeet/';
 files.push(prefix+p.key+'/index.html',prefix+p.summaryFile+'.html',prefix+'alueet/'+p.regionFile+'.html');
 const links=linksFor(p.key,true);
 assert.equal(links.length,12);
 for(const l of links)files.push(prefix+p.key+'/'+l.file);
}
assert.equal(files.length,48);
files.push("karkihankkeet/jarvi2050/asuminen.html","karkihankkeet/jarvi2050/yhteiso.html");
for(const f of files){
 const fi=fs.readFileSync(f,'utf8'),en=fs.readFileSync('en/'+f,'utf8');
 assert.match(en,/<html lang="en">/);
 assert.ok(!en.includes('English editorial briefing of the Finnish preparation material'),f+' must use the full-layout translation');
 for(const attr of ['data-auth-only','data-public-join','data-role-min']){
  const count=html=>(html.match(new RegExp('\\b'+attr+'\\b','g'))||[]).length;
  assert.equal(count(en),count(fi),f+' access visibility marker '+attr);
 }

 assert.equal((fi.match(/class="language-switch"/g)||[]).length,1,f);
 assert.equal((en.match(/class="language-switch"/g)||[]).length,1,f);
 assert.ok(fi.includes('href="/en/'+f.replace(/index\.html$/,'')+'"'),f);
 assert.ok(en.includes('href="/'+f.replace(/index\.html$/,'')+'"'),f);
 assert.ok(fi.indexOf('class="language-switch"')>fi.indexOf('id="home-menu"'),f);
 assert.ok(en.includes('hreflang="fi"')&&en.includes('hreflang="en"'),f);
 for(const [,u] of en.matchAll(/(?:href|src)="(\/[^"]+)"/g)){
  let dest=u.slice(1).split(/[?#]/)[0];if(!dest||dest.endsWith('/'))dest+='index.html';
  assert.ok(fs.existsSync(dest),f+' -> '+dest);
 }
}
console.log('OK: 50 bilingual page pairs, 36 concept sections, language links, English navigation and local assets.');
