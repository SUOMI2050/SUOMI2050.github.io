#!/usr/bin/env node
// Lisää julkisten sivujen tekstilohkoille pysyvät data-edit-tunnisteet.
// Käyttö: node scripts/tag-editable.mjs        (lisää puuttuvat tunnisteet)
//         node scripts/tag-editable.mjs --check (tarkistaa, ettei uusia tunnisteettomia tekstejä tai virheitä ole)
// Tunnistetta ei saa: luvuille varatut rakenteet (taulukot, kuviot, SVG, kartat), lähdeluettelot, navigaatio,
// lomakkeet, elementit joilla on id tai joihin sivun skripti viittaa, eikä lohko jonka sisällä on muuta kuin a/strong/em/b/i/br.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import {elements,attr,hasAttr,tags,BLOCK_TAGS,INLINE_TAGS,LOCKED_TAGS,LOCKED_CLASSES,EDITABLE_PAGE,BLOCK_ID,findBlocks,decode} from '../backend/lib/editable.mjs';
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const check=process.argv.includes('--check');
function pages(){
 const out=[];const walk=d=>{for(const f of fs.readdirSync(path.join(root,d),{withFileTypes:true})){const r=d?d+'/'+f.name:f.name;if(f.isDirectory()){if(!['node_modules','.git','backend'].includes(f.name))walk(r);}else if(EDITABLE_PAGE.test(r))out.push(r);}};
 walk('');return out.filter(p=>p==='index.html'||p.startsWith('karkihankkeet/')).sort();
}
const classes=a=>(attr(a,'class')??'').split(/\s+/).filter(Boolean);
function scriptText(html){let s='';const re=/<script\b[^>]*>([\s\S]*?)<\/script>/gi;let m;while((m=re.exec(html)))s+=m[1]+'\n';return s;}
function candidates(html){
 const script=scriptText(html);const referenced=c=>new RegExp('[.\'"`\\s]'+c.replace(/[-]/g,'\\-')+'(?![\\w-])').test(script);
 const all=elements(html);const region=all.find(e=>e.name==='main')??all.find(e=>e.name==='body');
 const result=[],problems=[];
 for(const e of all){
  if(!BLOCK_TAGS.has(e.name))continue;
  if(region&&(e.start<region.innerStart||e.end>region.innerEnd))continue;
  const existing=attr(e.attrs,'data-edit');
  const locked=e.ancestors.some(a=>LOCKED_TAGS.has(a.name)||hasAttr(a.attrs,'data-lock')||classes(a.attrs).some(c=>LOCKED_CLASSES.includes(c)))||hasAttr(e.attrs,'data-lock')||classes(e.attrs).some(c=>LOCKED_CLASSES.includes(c));
  const nested=e.ancestors.some(a=>BLOCK_TAGS.has(a.name));
  const inner=html.slice(e.innerStart,e.innerEnd);
  let inline=true;for(const t of tags(inner)){if(!INLINE_TAGS.has(t.name)){inline=false;break;}}
  const text=decode(inner.replace(/<[^>]+>/g,'')).replace(/\s+/g,' ').trim();
  const outside=decode(inner.replace(/<a\b[\s\S]*?<\/a>/gi,'').replace(/<[^>]+>/g,'')).replace(/[\s·|→–-]+/g,'');
  const ok=e.closed&&!locked&&!nested&&inline&&text.length>=2&&outside.length>0&&attr(e.attrs,'id')===null&&!hasAttr(e.attrs,'hidden')&&!classes(e.attrs).some(referenced)&&!hasAttr(e.attrs,'contenteditable');
  if(existing!==null){if(!BLOCK_ID.test(existing))problems.push('virheellinen tunniste '+existing);else if(!ok)problems.push('lukittu tai epäkelpo lohko '+existing+' ('+text.slice(0,40)+')');continue;}
  if(ok)result.push({e,text});
 }
 return {result,problems};
}
let added=0,failed=false,total=0;const report=[];
for(const page of pages()){
 const file=path.join(root,page);let html=fs.readFileSync(file,'utf8');
 const ids=new Set(findBlocks(html).map(b=>b.id));
 const dup=findBlocks(html).map(b=>b.id).filter((v,i,a)=>a.indexOf(v)!==i);
 if(dup.length){console.error(page+': päällekkäiset tunnisteet '+[...new Set(dup)].join(', '));failed=true;}
 const {result,problems}=candidates(html);
 for(const p of problems){console.error(page+': '+p);failed=true;}
 if(check){if(result.length){console.error(page+': '+result.length+' tunnisteetonta tekstilohkoa. Aja node scripts/tag-editable.mjs');failed=true;}total+=ids.size;continue;}
 const inserts=[];
 for(const {e,text} of result){
  let id,n=0;do{id='e'+crypto.createHash('sha256').update(page+'\u0000'+text+'\u0000'+n++).digest('base64url').replace(/[^a-z0-9]/gi,'').toLowerCase().slice(0,7);}while(ids.has(id)||!BLOCK_ID.test(id));
  ids.add(id);inserts.push({at:e.start+1+e.name.length,id});
 }
 for(const i of inserts.sort((a,b)=>b.at-a.at))html=html.slice(0,i.at)+' data-edit="'+i.id+'"'+html.slice(i.at);
 if(inserts.length){fs.writeFileSync(file,html);added+=inserts.length;}
 total+=ids.size;report.push(page+': '+ids.size);
}
if(failed)process.exit(1);
console.log(check?'OK: '+total+' muokattavaa tekstilohkoa, ei tunnisteettomia tai lukittuja lohkoja.':'Lisätty '+added+' tunnistetta. Yhteensä '+total+' lohkoa.\n'+report.join('\n'));
