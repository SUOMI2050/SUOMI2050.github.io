import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PROJECTS,baseline,calculate,scenarioRole,canTuneAdvanced,projectFromPath} from '../tyotila/scenario-model.mjs';
const source=JSON.parse(readFileSync(new URL('../karkihankkeet/data/rahoitusmallit.json',import.meta.url)));
for(const [id,p] of Object.entries(PROJECTS)){
 const actions=source.projects.find(x=>x.id===p.id).actions;
 const s=baseline(id,actions),c=calculate(s);
 assert.equal(c.balance,0);
 assert.equal(c.pilot,actions.reduce((a,b)=>a+b.cost,0));
 assert.ok(Math.abs(calculate({...s,price:s.price+5000}).ebitda-c.ebitda-s.units*.005)<1e-8);
 assert.ok(Math.abs(calculate({...s,freight:s.freight+100}).logistics-c.logistics-s.units*.0001)<1e-8);
 assert.ok(Math.abs(calculate({...s,interest:0}).service-s.debt/s.term)<1e-8);
 assert.equal(calculate({...s,facility:s.facility+5}).balance,5);
 assert.equal(calculate({...s,community:25,publicShare:25}).otherEquity,s.equity/2);
 assert.equal(calculate({...s,price:0}).breakEven,null);
 assert.throws(()=>calculate({...s,community:60,publicShare:60}));
 assert.throws(()=>calculate({...s,units:-1}));
}
assert.ok(!scenarioRole('anonymous')&&!scenarioRole('revoked'));
for(const r of ['member','influencer','expert','admin'])assert.ok(scenarioRole(r));
assert.ok(canTuneAdvanced('expert')&&canTuneAdvanced('admin')&&!canTuneAdvanced('member')&&!canTuneAdvanced('influencer'));
assert.equal(projectFromPath('/karkihankkeet/alueet/pohjois-suomi.html'),'pohjois-suomi');
console.log('OK: 3 hanketta, 8 paneelia yhteisellä laskentamallilla, rahoitustasapaino, pilotit, herkkyys, roolit ja virheelliset syötteet.');

const css=readFileSync(new URL('../tyotila/scenario-panels.css',import.meta.url),'utf8');
const rail=readFileSync(new URL('../tyotila/scenario-panels.mjs',import.meta.url),'utf8');
const editor=readFileSync(new URL('../kirjaudu/muokkaus-src.mjs',import.meta.url),'utf8');
assert.match(css,/\.s2050-tools\{[^}]*top:0;bottom:0;left:0;display:flex;align-items:center/);
assert.match(css,/\.s2050-rail\{position:relative;inset:auto/);
assert.match(rail,/rail=node\('div',undefined,'s2050-rail'\);rail.setAttribute\('role','navigation'\)/);
assert.doesNotMatch(editor,/\.s2050-(?:tools|toggle|head|body|note)(?![\w-])/);
assert.match(editor,/\(rail\?\?document.body\).append\(toggle\)/);
console.log('OK: yhteinen vasemman reunan työkalupalkki, erilliset editorin tyylit ja muokkauspainike palkissa.');

const ks=baseline('kaakkois-suomi');
const ksBase=calculate(ks);
assert.equal(ksBase.revenue,15);
assert.equal(ksBase.ebitda,1.75);
assert.equal(ksBase.breakEven,32);
const impacts=readFileSync(new URL('../karkihankkeet/kaakkois2050/vaikutukset.html',import.meta.url),'utf8');
const stressCases=[...([30,40,50,60].map(units=>[units+' toimitusta',calculate({...ks,units}).ebitda])),['Yhdistelmästressi',calculate({...ks,units:40,price:ks.price*.9,cost:ks.cost*1.1}).ebitda]];
const chartRows=[...impacts.matchAll(/<div class="stress-row"><span>([^<]+)<\/span><div class="stress-track" aria-hidden="true"><div class="stress-fill(?: loss)?" style="left:([\d.]+)%;width:([\d.]+)%"><\/div><\/div><strong>([^<]+)<\/strong><\/div>/g)];
assert.equal(chartRows.length,stressCases.length);
for(const [i,[label,value]] of stressCases.entries()){
 const [,actualLabel,left,width,shown]=chartRows[i];
 assert.equal(actualLabel,label);
 assert.ok(Math.abs(Number(left)-(40+Math.min(0,value)*20))<1e-8);
 assert.ok(Math.abs(Number(width)-Math.abs(value)*20)<1e-8);
 assert.equal(shown,(value<0?'−':'+')+Math.abs(value).toFixed(2).replace('.',','));
}
console.log('OK: Kaakkois-Suomen vaikutussivun herkkyyskaavio vastaa yhteistä laskentamallia.');

const ksSections=['lahtotilanne','strategia','omistus','rahoitus','tuotanto','logistiikka','tutkimus','osaaminen','vienti','elinvoima','vaikutukset','toteutus'];
for(const section of ksSections){
 const page=readFileSync(new URL('../karkihankkeet/kaakkois2050/'+section+'.html',import.meta.url),'utf8');
 const nav=page.match(/<ul class="stepnav"[^>]*>(.*?)<\/ul>/s)?.[1];
 assert.ok(nav,section+' navigation');
 const links=[...nav.matchAll(/<a href="([^"]+)"([^>]*)>/g)];
 assert.deepEqual(links.map(m=>m[1]),['index.html',...ksSections.map(s=>s+'.html')]);
 assert.deepEqual(links.filter(m=>m[2].includes('aria-current="page"')).map(m=>m[1]),[section+'.html']);
}
console.log('OK: Kaakkois-Suomen kaikki 12 konseptisivua, yhtenäinen navigointi ja nykyisen osion merkintä.');

assert.equal(projectFromPath('/karkihankkeet/pohjois2050/lahtotilanne.html'),'pohjois-suomi');
const north=readFileSync(new URL('../karkihankkeet/pohjois2050/lahtotilanne.html',import.meta.url),'utf8');
assert.match(north,/siirrettävä ja skaalautuva vedenkäsittelyjärjestelmä/);
assert.match(north,/hidden data-auth-only/);
const northHome=readFileSync(new URL('../karkihankkeet/oulu-kemi.html',import.meta.url),'utf8');
assert.match(northHome,/href="pohjois2050\/"/);
const northIndex=readFileSync(new URL('../karkihankkeet/pohjois2050/index.html',import.meta.url),'utf8');
assert.match(northIndex,/href="lahtotilanne.html"/);
console.log('OK: Pohjois-Suomen konseptin lähtötilanne, hankelinkitys ja oikea laskentahanke.');

const northStrategy=readFileSync(new URL('../karkihankkeet/pohjois2050/strategia.html',import.meta.url),'utf8');
assert.equal(projectFromPath('/karkihankkeet/pohjois2050/strategia.html'),'pohjois-suomi');
assert.match(northIndex,/href="strategia.html"/);
assert.match(northStrategy,/2031/);
const northOwnership=readFileSync(new URL('../karkihankkeet/pohjois2050/omistus.html',import.meta.url),'utf8');
assert.equal(projectFromPath('/karkihankkeet/pohjois2050/omistus.html'),'pohjois-suomi');
assert.match(northIndex,/href="omistus.html"/);
assert.match(northOwnership,/ei perustettu rahasto eikä sijoituskutsu/);
const northFunding=readFileSync(new URL('../karkihankkeet/pohjois2050/rahoitus.html',import.meta.url),'utf8');
assert.equal(projectFromPath('/karkihankkeet/pohjois2050/rahoitus.html'),'pohjois-suomi');
assert.match(northIndex,/href="rahoitus.html"/);
const northProduction=readFileSync(new URL('../karkihankkeet/pohjois2050/tuotanto.html',import.meta.url),'utf8');
assert.equal(projectFromPath('/karkihankkeet/pohjois2050/tuotanto.html'),'pohjois-suomi');
assert.match(northIndex,/href="tuotanto.html"/);
assert.match(northProduction,/jäännösvirrat/);
const northLogistics=readFileSync(new URL('../karkihankkeet/pohjois2050/logistiikka.html',import.meta.url),'utf8');
assert.equal(projectFromPath('/karkihankkeet/pohjois2050/logistiikka.html'),'pohjois-suomi');
assert.match(northIndex,/href="logistiikka.html"/);
assert.match(northLogistics,/Tornio–Haaparanta/);
assert.match(northLogistics,/hidden data-auth-only/);
const northResearch=readFileSync(new URL('../karkihankkeet/pohjois2050/tutkimus.html',import.meta.url),'utf8');
assert.equal(projectFromPath('/karkihankkeet/pohjois2050/tutkimus.html'),'pohjois-suomi');
assert.match(northIndex,/href="tutkimus.html"/);
assert.match(northResearch,/mittausepävarmuus/);
assert.match(northResearch,/hidden data-auth-only/);
const northSkills=readFileSync(new URL('../karkihankkeet/pohjois2050/osaaminen.html',import.meta.url),'utf8');
assert.equal(projectFromPath('/karkihankkeet/pohjois2050/osaaminen.html'),'pohjois-suomi');
assert.match(northIndex,/href="osaaminen.html"/);
assert.match(northSkills,/oppisopimus/);
assert.match(northSkills,/hidden data-auth-only/);
const northExport=readFileSync(new URL('../karkihankkeet/pohjois2050/vienti.html',import.meta.url),'utf8');
assert.equal(projectFromPath('/karkihankkeet/pohjois2050/vienti.html'),'pohjois-suomi');
assert.match(northIndex,/href="vienti.html"/);
assert.match(northExport,/Access2Markets/);
assert.match(northExport,/hidden data-auth-only/);
const northVitality=readFileSync(new URL('../karkihankkeet/pohjois2050/elinvoima.html',import.meta.url),'utf8');
assert.equal(projectFromPath('/karkihankkeet/pohjois2050/elinvoima.html'),'pohjois-suomi');
assert.match(northIndex,/href="elinvoima.html"/);
assert.match(northVitality,/toimintavara/i);
assert.match(northVitality,/hidden data-auth-only/);
const northImpacts=readFileSync(new URL('../karkihankkeet/pohjois2050/vaikutukset.html',import.meta.url),'utf8');
assert.equal(projectFromPath('/karkihankkeet/pohjois2050/vaikutukset.html'),'pohjois-suomi');
assert.match(northIndex,/href="vaikutukset.html"/);
assert.match(northImpacts,/hidden data-auth-only/);
const ps=baseline('pohjois-suomi'),psBase=calculate(ps);
assert.ok(Math.abs(psBase.revenue-20)<1e-8);
assert.ok(Math.abs(psBase.ebitda-2.2)<1e-8);
assert.equal(psBase.breakEven,62);
const psCases=[...[60,80,100,120].map(units=>[units+' toimitusta',calculate({...ps,units}).ebitda]),['Yhdistelmästressi',calculate({...ps,units:80,price:ps.price*.9,cost:ps.cost*1.1}).ebitda]];
const psRows=[...northImpacts.matchAll(/<div class="stress-row"><span>([^<]+)<\/span><div class="stress-track" aria-hidden="true"><div class="stress-fill(?: loss)?" style="left:([\d.]+)%;width:([\d.]+)%"><\/div><\/div><strong>([^<]+)<\/strong><\/div>/g)];
assert.equal(psRows.length,psCases.length);
for(const [i,[label,value]] of psCases.entries()){
 const [,actualLabel,left,width,shown]=psRows[i];
 assert.equal(actualLabel,label);
 assert.ok(Math.abs(Number(left)-(50+Math.min(0,value)*12.5))<1e-8);
 assert.ok(Math.abs(Number(width)-Math.abs(value)*12.5)<1e-8);
 assert.equal(shown,(value<0?'−':'+')+Math.abs(value).toFixed(2).replace('.',','));
}
console.log('OK: Pohjois-Suomen vaikutussivun herkkyyskaavio vastaa yhteistä laskentamallia.');
const northImplementation=readFileSync(new URL('../karkihankkeet/pohjois2050/toteutus.html',import.meta.url),'utf8');
assert.equal(projectFromPath('/karkihankkeet/pohjois2050/toteutus.html'),'pohjois-suomi');
assert.match(northIndex,/href="toteutus.html"/);
assert.match(northImplementation,/hidden data-auth-only/);
assert.match(northImplementation,/P5 · Laajennusten seuranta/);
for(const [page,file] of [[northIndex,'index.html'],[north,'lahtotilanne.html'],[northStrategy,'strategia.html'],[northOwnership,'omistus.html'],[northFunding,'rahoitus.html'],[northProduction,'tuotanto.html'],[northLogistics,'logistiikka.html'],[northResearch,'tutkimus.html'],[northSkills,'osaaminen.html'],[northExport,'vienti.html'],[northVitality,'elinvoima.html'],[northImpacts,'vaikutukset.html'],[northImplementation,'toteutus.html']]){
 const nav=page.match(/<ul class="stepnav"[^>]*>(.*?)<\/ul>/s)?.[1];
 assert.ok(nav);
 const links=[...nav.matchAll(/<a href="([^"]+)"([^>]*)>/g)];
 assert.deepEqual(links.map(m=>m[1]),['index.html','lahtotilanne.html','strategia.html','omistus.html','rahoitus.html','tuotanto.html','logistiikka.html','tutkimus.html','osaaminen.html','vienti.html','elinvoima.html','vaikutukset.html','toteutus.html']);
 assert.deepEqual(links.filter(m=>m[2].includes('aria-current="page"')).map(m=>m[1]),[file]);
}
console.log('OK: Pohjois-Suomen kaikki 12 konseptiosiota, navigointi ja laskentahanke.');
