import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {dirname,resolve} from 'node:path';
import {addSiteMenu} from './site-menu-template.mjs';
const pages=execFileSync('git',['ls-files','*.html'],{encoding:'utf8'}).trim().split('\n').filter(f=>!f.startsWith('backend/'));
for(const file of pages){
 const html=readFileSync(file,'utf8');
 const body=html.slice(html.indexOf('<body'));
 assert.match(body,/<details id="home-menu" class="site-menu"><summary class="site-menu-toggle"/,file);
 const menu=body.match(/<details id="home-menu"[\s\S]*?<\/details>/)?.[0];
 assert.ok(menu,file);
 assert.match(menu,/<(?:header|nav)\b/,file);
 for(const [,asset] of html.matchAll(/(?:href|src)="([^"]*(?:site-menu\.css|etusivu-menu\.js)\?v=\d+)"/g))assert.ok(existsSync(resolve(dirname(file),asset.split('?')[0])),file);
 assert.equal(addSiteMenu(html),html,file);
 if(body.includes('id="auth-nav"'))assert.ok(menu.includes('id="auth-nav"'),file);
}
const css=readFileSync('site-menu.css','utf8');
assert.match(css,/\.site-menu\{position:fixed/);
assert.match(css,/\.site-menu-toggle::before\{[^}]+inset:5px/);
assert.match(css,/@media print\{\.site-menu-page \.site-menu\{display:none!important/);
assert.match(readFileSync('etusivu.css','utf8'),/\.editorial-home\.home27 \.projects\{padding:12px 0 42px/);
console.log('OK: '+pages.length+' sivua, kelluva suljettu päävalikko, oikeat suhteelliset resurssit, kirjautuminen ja tulostus.');
