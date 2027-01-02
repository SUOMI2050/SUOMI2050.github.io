import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {projects,topics,slugs} from './english-content.mjs';
import {addSiteMenu} from './site-menu-template.mjs';
const root='https://suomi2050.fi';
const e=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const href=f=>'/'+f.replace(/index\.html$/,'');
const en=f=>'/en/'+f.replace(/index\.html$/,'');
const base='karkihankkeet/';
const routes=new Set();
const sectionFile=(p,i)=>base+p.key+'/'+(i===9&&p.key==='jarvi2050'?'matkailu':slugs[i])+'.html';
const concept=p=>base+p.key+'/index.html';
const area=p=>base+'alueet/'+p.regionFile+'.html';
const summary=p=>base+p.summaryFile+'.html';
const img=(file)=>{const s=fs.readFileSync(file,'utf8');const src=s.match(/<img[^>]*src="(kuvat\/[^"]+\.webp)"/)?.[1];return '/'+path.posix.join(path.posix.dirname(file),src||'kuvat/hero.webp');};
const image=(f,alt)=>'<figure><img src="'+img(f)+'" alt="'+e(alt)+'" width="1200" height="675"><figcaption>Illustrative image</figcaption></figure>';
const nav='<nav aria-label="Main navigation"><a class="brand" href="/en/">SUOMI 2050</a><a href="/en/karkihankkeet/">Flagship projects</a><a href="/en/karkihankkeet/alueet/">Regions</a><a href="/eurooppa/en/">European perspective</a><a href="/tyotila/">Sign in (Finnish)</a></nav>';
const links=(f,lang)=>'<div class="language-switch" role="group" aria-label="'+(lang==='en'?'Language':'Kieli')+'"><a href="'+href(f)+'" lang="fi" hreflang="fi" data-language="fi"'+(lang==='fi'?' aria-current="true"':'')+'>FI</a><a href="'+en(f)+'" lang="en" hreflang="en" data-language="en"'+(lang==='en'?' aria-current="true"':'')+'>EN</a></div>';
const alternate=f=>'<link rel="alternate" hreflang="fi" href="'+root+href(f)+'"><link rel="alternate" hreflang="en" href="'+root+en(f)+'">';
const disclaimer='<p class="notice"><strong>Preparation proposal.</strong> No implementation or funding decision has been made. Named organisations are potential partners, not confirmed participants.</p>';
const brief=f=>'<p class="source-note">English editorial briefing of the Finnish preparation material. Detailed tables, calculations, sources and technical specifications remain in the <a href="'+href(f)+'">Finnish original</a>.</p>';
const crumbs=(p)=>'<p class="crumb"><a href="/en/">Home</a> / <a href="/en/karkihankkeet/">Projects</a>'+(p?' / <a href="'+en(concept(p))+'">'+p.name+'</a>':'')+'</p>';
function page(f,title,body,p=null) {
 routes.add(f);
 const dest='en/'+f;fs.mkdirSync(path.dirname(dest),{recursive:true});
 const prefix='../'.repeat(dest.split('/').length-1);
 let html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+e(title)+' | SUOMI 2050</title><link rel="canonical" href="'+root+en(f)+'">'+alternate(f)+'<link rel="stylesheet" href="/en/english.css">'+(p?'<link rel="stylesheet" href="/karkihankkeet/section-rail.css?v=2"><script type="module" src="/karkihankkeet/section-rail.mjs?v=3"></script>':'')+'</head><body>'+nav+links(f,'en')+'<main id="main">'+body+'</main><footer><a href="/en/">SUOMI 2050</a> · <a href="/eurooppa/en/">European perspective</a> · <a href="mailto:info@suomi2050.fi">Contact</a></footer></body></html>';
 html=addSiteMenu(html,prefix).replace('aria-label="Päävalikko"','aria-label="Main menu"').replace('site-menu.css?v=1','site-menu.css?v=2').replace('etusivu-menu.js?v=2','etusivu-menu.js?v=3');
 fs.writeFileSync(dest,html+'\n');
}
const cards=projects.map(p=>'<a class="project-card" style="--accent:'+p.color+'" href="'+en(concept(p))+'">'+image(concept(p),p.product)+'<div><small>'+p.region+'</small><h2>'+p.name+'</h2><p>'+p.product+'</p></div></a>').join('');
const overview='<div class="intro"><h1 class="wordmark">Suomi <span>2050</span></h1><p>Finland’s regional renewal — a citizen-led initiative exploring how existing skills, natural resources, factories and infrastructure could create work, exports and the possibility to build a life in one’s own region.</p><a class="button" href="/eurooppa/en/">Explore the European perspective</a></div>'+disclaimer+'<h2>Three flagship projects</h2><div class="cards">'+cards+'</div><section><h2>One shared objective</h2><p>Develop focused domestic pilots that can become exportable solutions, strengthen regional employment and complement each other as customers and test environments. The public website presents the published concepts; the Finnish preparation workspace supports collaborative development.</p><h2>Proposed timeline</h2><ol class="timeline"><li><strong>2027</strong> Baseline, feasibility and local assessment</li><li><strong>2028–2030</strong> Conditional limited pilots</li><li><strong>2031</strong> Independent evaluation</li><li><strong>2032–2035</strong> Follow-up and possible expansion</li><li><strong>2050</strong> Aim: commercially sustainable clusters</li></ol></section><a href="/en/karkihankkeet/alueet/">Regional backgrounds</a>';
page('index.html','Finnish regional renewal',overview);
page(base+'index.html','Flagship projects',crumbs()+'<h1>Three regions, shared renewal</h1>'+disclaimer+'<div class="cards">'+cards+'</div><section><h2>From local assets to international markets</h2><p>Each region has one initial product and a proposed domestic reference. The three projects may share research, industrial capabilities and customer networks, where evidence supports cooperation.</p></section>'+brief(base+'index.html'));
page(base+'alueet/index.html','Regional backgrounds',crumbs()+'<h1>Regional backgrounds</h1><div class="cards">'+projects.map(p=>'<a class="project-card" style="--accent:'+p.color+'" href="'+en(area(p))+'">'+image(concept(p),p.region)+'<div><h2>'+p.region+'</h2><p>'+p.product+'</p></div></a>').join('')+'</div>'+brief(base+'alueet/index.html'));
for(const p of projects) {
 const contents='<ol class="sections">'+topics.map((t,i)=>'<li><a href="'+en(sectionFile(p,i))+'"><span>'+String(i+1).padStart(2,'0')+'</span>'+e(i===9&&p.key==='jarvi2050'?'Housing, tourism and regional vitality':t)+'</a></li>').join('')+'</ol>';
 const hero='<div class="hero" style="--accent:'+p.color+'"><div><small>'+p.region+'</small><h1>'+p.name+'</h1><p>'+p.intro+'</p></div>'+image(concept(p),p.product)+'</div>';
 page(concept(p),p.name,crumbs(p)+hero+disclaimer+'<div class="inline-links"><a href="'+en(area(p))+'">Regional background</a><a href="'+en(summary(p))+'">Project summary</a></div><h2>Concept: twelve sections</h2>'+contents+brief(concept(p)),p);
 page(summary(p),p.name+' — summary',crumbs(p)+hero+disclaimer+'<h2>First domestic pilot</h2><p>'+p.sections[1][1]+'</p><h2>Production and infrastructure</h2><p>'+p.sections[4][1]+'</p><p>'+p.sections[5][1]+'</p><h2>Assessment and next steps</h2><p>'+p.sections[10][1]+'</p><p>'+p.sections[11][1]+'</p><a class="button" href="'+en(concept(p))+'">Read the twelve concept sections</a>'+brief(summary(p)),p);
 page(area(p),p.region,crumbs()+'<div class="hero" style="--accent:'+p.color+'"><div><small>Regional background</small><h1>'+p.region+'</h1><p>'+p.background+'</p></div>'+image(concept(p),p.region)+'</div><h2>Why this region?</h2><p>'+p.intro+'</p><p>'+p.sections[0][1]+'</p><a class="button" href="'+en(concept(p))+'">Explore '+p.name+'</a>'+brief(area(p)),p);
 for(let i=0;i<12;i++){
 const f=sectionFile(p,i),[heading,copy,deliverable]=p.sections[i],topic=i===9&&p.key==='jarvi2050'?'Housing, tourism and regional vitality':topics[i];
 page(f,topic+' — '+p.name,crumbs(p)+'<div class="hero" style="--accent:'+p.color+'"><div><small>'+p.name+' · '+String(i+1).padStart(2,'0')+' · '+topic+'</small><h1>'+heading+'</h1></div>'+image(f,topic)+'</div><section><h2>'+topic+'</h2><p>'+copy+'</p><h2>Preparation task</h2><p>'+deliverable+'</p></section>'+disclaimer+brief(f)+'<div class="pager">'+(i?'<a href="'+en(sectionFile(p,i-1))+'">← Previous section</a>':'<a href="'+en(concept(p))+'">← All sections</a>')+(i<11?'<a href="'+en(sectionFile(p,i+1))+'">Next section →</a>':'<a href="'+en(concept(p))+'">All sections →</a>')+'</div>',p);
 }
}
for(const f of routes){
 let html=fs.readFileSync(f,'utf8');
 if(!html.includes('class="language-switch"'))html=html.replace('</head>',alternate(f)+'</head>').replace(/<\/details>(?=\s*(?:<|$))/,'</details>'+links(f,'fi'));
 html=html.replaceAll('site-menu.css?v=1','site-menu.css?v=2').replaceAll('etusivu-menu.js?v=2','etusivu-menu.js?v=3').replaceAll('section-rail.mjs?v=2','section-rail.mjs?v=3');
 fs.writeFileSync(f,html);
}
console.log('Generated '+routes.size+' English pages and paired Finnish pages.');

// Full-layout reviewed translations take precedence over editorial briefings.
execFileSync('python3',['scripts/localize-public.py'],{stdio:'inherit'});
