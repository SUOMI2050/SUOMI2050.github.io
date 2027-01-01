import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import {createWorkspaceHandler} from '../functions/tyotila.mjs';
test('Preparation sections: 36, January focus, private drafting, review and explicit release',async()=>{
 const pg=new PGlite();
 for(const file of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+file,import.meta.url),'utf8'));
 const sql=async(strings,...values)=>(await pg.query(strings.reduce((s,t,i)=>s+t+(i<values.length?'$'+(i+1):''),''),values)).rows;
 const users=Object.fromEntries(['admin','member','owner','expert','other'].map(id=>[id,{id,email:id+'@example.invalid',emailVerified:true}]));
 const ws=createWorkspaceHandler({env:{SUOMI2050_ADMIN_EMAIL:users.admin.email},makeSQL:()=>sql,authenticate:async req=>users[req.headers.get('authorization')?.replace('Bearer ','')]??null});
 const req=(path,who,body)=>ws(new Request('https://function.example'+path,{method:body===undefined?'GET':'POST',headers:{origin:'https://suomi2050.fi',...(who?{authorization:'Bearer '+who}:{}),...(body===undefined?{}:{'content-type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)}));
 const get=async(path,who)=>(await (await req(path,who)).json());
 const id='JS-V01';
 assert.equal((await req('/api/public/preparation')).status,401);
 assert.equal((await req('/api/preparation/progress')).status,401);
 assert.equal((await req('/api/preparation/progress','invalid')).status,401);
 const progress=await req('/api/preparation/progress','member');assert.equal(progress.status,200);assert.equal(progress.headers.get('cache-control'),'no-store');
 const overview=await progress.json();assert.equal(overview.sections.length,36);assert.equal(overview.sections.filter(s=>s.january).length,15);assert.equal(overview.sections.filter(s=>s.state==='open').length,21);
 assert.ok(overview.sections.every(s=>!('fields'in s)&&!('responsible_id'in s)&&!s.published_summary));
 let pub=await get('/api/public/published-preparation');assert.equal(pub.sections.length,0);
 assert.equal((await req('/api/preparation')).status,401);
 for(const u of Object.keys(users))await req('/api/workspace',u);
 assert.equal((await req('/api/preparation','member')).status,403);
 for(const [u,role] of [['owner','influencer'],['other','influencer'],['expert','expert']])assert.equal((await req('/api/members/role','admin',{userId:u,role})).status,200);
 const section=async()=> (await get('/api/preparation','admin')).sections.find(s=>s.id===id);
 let s=await section();assert.ok(s.fields.basis);
 const assign={id,version:s.version,userId:'owner'};
 assert.equal((await req('/api/preparation/assign','admin',assign)).status,400);
 assert.equal((await req('/api/preparation/assign','admin',{...assign,consent:true})).status,200);
 const fields={...s.fields,summary:'Julkinen testiyhteenveto'};
 assert.notEqual((await req('/api/preparation/save','other',{id,version:s.version,fields})).status,200);
 assert.equal((await req('/api/preparation/save','owner',{id,version:s.version,fields:{...fields,summary:''},submit:true})).status,400);
 assert.equal((await req('/api/preparation/note','expert',{id,body:'Sisäinen huomio'})).status,201);
 assert.equal((await req('/api/preparation/save','owner',{id,version:s.version,fields,submit:true})).status,200);
 s=await section();assert.equal(s.state,'review');
 assert.equal((await req('/api/preparation/publish','admin',{id,version:s.version})).status,409);
 assert.equal((await req('/api/preparation/review','expert',{id,version:s.version,verdict:'ready',body:'Arvioitu'})).status,200);
 assert.equal((await req('/api/preparation/publish','admin',{id,version:s.version})).status,200);
 pub=await get('/api/public/published-preparation');assert.equal(pub.sections.length,1);assert.ok(pub.sections.every(s=>!('state'in s)&&!('january'in s)&&!('fields'in s)&&!('responsible_id'in s)));assert.equal(pub.sections.find(x=>x.id===id).published_summary,fields.summary);
 assert.ok(!JSON.stringify(pub).includes('Sisäinen huomio'));
 assert.equal((await req('/api/preparation/save','owner',{id,version:s.version,fields:{...fields,summary:'Uusi salainen luonnos'},submit:true})).status,200);
 s=await section();assert.equal((await req('/api/preparation/publish','admin',{id,version:s.version})).status,409);
 pub=await get('/api/public/published-preparation');assert.equal(pub.sections.length,1);assert.ok(pub.sections.every(s=>!('state'in s)&&!('january'in s)&&!('fields'in s)&&!('responsible_id'in s)));assert.equal(pub.sections.find(x=>x.id===id).published_summary,fields.summary);
 assert.equal((await req('/api/preparation/review','expert',{id,version:s.version,verdict:'revise',body:'Täydennä'})).status,200);
 assert.equal((await req('/api/preparation/publish','admin',{id,version:s.version})).status,409);
 assert.equal((await req('/api/members/role','admin',{userId:'member',role:'revoked'})).status,200);
 assert.equal((await req('/api/preparation/progress','member')).status,403);
 await pg.close();
});

test('Järvi-Suomi logistics: expand only the untouched private draft and preserve participant edits',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/010-jarvi-logistics.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,published_summary FROM suomi2050_private.preparation_sections WHERE id='JS-V06'")).rows[0];
 const before=await read();assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/8\. Vaikutukset ja toteutettavuus/);
 assert.match(expanded.fields.sources,/logistiikka\.html/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,fields=$1 WHERE id='JS-V06'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.close();
});

test('Järvi-Suomi strategy: private expansion, published and participant-owned versions remain unchanged',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/011-jarvi-strategy.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,published_summary FROM suomi2050_private.preparation_sections WHERE id='JS-V02'")).rows[0];
 const before=await read();assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/6\. Vaikuttavuus ja riskit/);
 assert.match(expanded.fields.sources,/strategia\.html/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,fields=$1 WHERE id='JS-V02'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='JS-V02'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Järvi-Suomi ownership: seed only empty private draft; keep January focus and protect existing work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/012-jarvi-ownership.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='JS-V03'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/8\. Elinkaari ja irtautuminen/);
 assert.match(expanded.fields.sources,/omistus\.html/);
 assert.match(expanded.fields.basis,/ei valittu oikeudellinen rakenne/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='JS-V03'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='JS-V03'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Järvi-Suomi funding: expand only the untouched private draft and preserve January focus',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/013-jarvi-funding.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='JS-V04'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/8\. Hakemus- ja päätösvalmius/);
 assert.match(expanded.fields.sources,/rahoitus\.html/);
 assert.match(expanded.fields.basis,/ei ole budjettipäätös/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='JS-V04'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='JS-V04'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Järvi-Suomi funding: public pilot chart agrees with the existing scenario',async()=>{
 const data=JSON.parse(await readFile(new URL('../../karkihankkeet/data/rahoitusmallit.json',import.meta.url),'utf8'));
 const project=data.projects.find(p=>p.id==='etela-savo');
 const html=await readFile(new URL('../../karkihankkeet/jarvi2050/rahoitus.html',import.meta.url),'utf8');
 const rows=[...html.matchAll(/data-pilot-cost="([^"]+)" data-pilot-title="([^"]+)"/g)].map(m=>({title:m[2],cost:Number(m[1])}));
 assert.deepEqual(rows,project.actions.map(({title,cost})=>({title,cost})));
 assert.ok(Math.abs(rows.reduce((sum,row)=>sum+row.cost,0)-project.publicCostCeiling)<1e-8);
});

test('Järvi-Suomi research: private research plan preserves January scope and participant edits',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/014-jarvi-research.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='JS-V07'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/8\. Päätösportit ja dokumentointi/);
 assert.match(expanded.fields.sources,/tutkimus\.html/);
 assert.match(expanded.fields.basis,/ei ole sovittu/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='JS-V07'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='JS-V07'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Järvi-Suomi production: expand original January draft, protect existing work and publication',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/015-jarvi-production.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='JS-V05'")).rows[0];
 const before=await read();assert.equal(before.state,'preparing');assert.equal(before.january,true);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,true);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/7\. Alueellinen ja kotimainen jalostusarvo/);
 assert.match(expanded.fields.sources,/tuotanto\.html/);
 assert.match(expanded.fields.evaluation,/viidestä ydinosiosta/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='preparing',fields=$1 WHERE id='JS-V05'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='JS-V05'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Järvi-Suomi skills: seed private workforce plan without changing January or existing work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/016-jarvi-skills.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='JS-V08'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/8\. Seuranta, vastuut ja rahoitus/);
 assert.match(expanded.fields.sources,/osaaminen\.html/);
 assert.match(expanded.fields.questions,/henkilömäärä ja henkilötyövuosi/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='JS-V08'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='JS-V08'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Järvi-Suomi export: seed private market plan without changing January or existing work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/017-jarvi-export.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='JS-V09'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/8\. Ensimmäisen vientisopimuksen päätösportti/);
 assert.match(expanded.fields.sources,/vienti\.html/);
 assert.match(expanded.fields.questions,/kotimainen arvonlisä/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='JS-V09'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='JS-V09'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Järvi-Suomi vitality: seed private housing and tourism plan without changing January or existing work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/018-jarvi-vitality.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='JS-V10'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/8\. Seuranta ja päätösportti/);
 assert.match(expanded.fields.sources,/matkailu\.html/);
 assert.match(expanded.fields.questions,/Kaksi vesireittiskenaariota/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='JS-V10'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='JS-V10'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Järvi-Suomi impacts: expand original January draft, protect existing work and publication',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/019-jarvi-impacts.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='JS-V11'")).rows[0];
 const before=await read();assert.equal(before.state,'preparing');assert.equal(before.january,true);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,true);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/8\. Päätöksentekoaineisto ja jatka–muuta–lopeta/);
 assert.match(expanded.fields.sources,/vaikutukset\.html/);
 assert.match(expanded.fields.questions,/R10 osaajat ja toimittajariippuvuus/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='preparing',fields=$1 WHERE id='JS-V11'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='JS-V11'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Järvi-Suomi implementation: preserve January scope and existing work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/020-jarvi-implementation.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='JS-V12'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/4\. Päätösportit ja tuotokset/);
 assert.match(expanded.fields.sources,/toteutus\.html/);
 assert.match(expanded.fields.questions,/kirjallisesti vahvistettu/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='JS-V12'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='JS-V12'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Järvi-Suomi baseline: expand original January draft and preserve existing work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/021-jarvi-baseline.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='JS-V01'")).rows[0];
 const before=await read();assert.equal(before.state,'preparing');assert.equal(before.january,true);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,true);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/5\. Paikkakuntakohtainen voimavarakortisto/);
 assert.match(expanded.fields.sources,/lahtotilanne\.html/);
 assert.match(expanded.fields.questions,/puuttuva tieto avoimeksi/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='preparing',fields=$1 WHERE id='JS-V01'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='JS-V01'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Kaakkois-Suomi baseline: expand original January draft and preserve existing work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/022-kaakkois-baseline.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='KS-V01'")).rows[0];
 const before=await read();assert.equal(before.state,'preparing');assert.equal(before.january,true);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,true);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/5\. Paikkakuntakohtainen voimavarakortisto/);
 assert.match(expanded.fields.sources,/lahtotilanne\.html/);
 assert.match(expanded.fields.questions,/puuttuva tieto avoimeksi/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='preparing',fields=$1 WHERE id='KS-V01'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='KS-V01'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Kaakkois-Suomi strategy: expand original January draft and preserve existing work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/023-kaakkois-strategy.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='KS-V02'")).rows[0];
 const before=await read();assert.equal(before.state,'preparing');assert.equal(before.january,true);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,true);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/4\. Kehityspolku ja päätösportit/);
 assert.match(expanded.fields.sources,/strategia\.html/);
 assert.match(expanded.fields.questions,/älä keksi määrällisiä tavoitteita/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='preparing',fields=$1 WHERE id='KS-V02'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='KS-V02'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Kaakkois-Suomi ownership: seed only empty private draft; keep January focus and protect existing work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/024-kaakkois-ownership.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='KS-V03'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/8\. Elinkaari ja irtautuminen/);
 assert.match(expanded.fields.sources,/omistus\.html/);
 assert.match(expanded.fields.basis,/ei valittu oikeudellinen rakenne/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='KS-V03'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='KS-V03'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Kaakkois-Suomi funding: seed private draft and verified sources without overwriting',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql','006-funding-sources.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/025-kaakkois-funding.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='KS-V04'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.basis,/ei ole budjettipäätös/);
 assert.match(expanded.fields.questions,/4\. Kannattavuus ja herkkyys/);
 assert.match(expanded.fields.sources,/rahoitus\.html/);
 const readSources=async()=>(await pg.query("SELECT id,opens_on::text,deadline::text,status,checked_on::text,date_note,amount FROM suomi2050_private.funding_sources WHERE id IN ('innovation-fund-netzero-2026','bf-energy-support') ORDER BY id")).rows;
 const sources=await readSources();assert.equal(sources.length,2);
 assert.equal(sources[0].deadline,null);assert.equal(sources[0].amount,null);assert.match(sources[0].date_note,/Hakupalvelu suljettu/);
 assert.equal(sources[1].opens_on,'2026-12-04');assert.equal(sources[1].deadline,'2027-04-22');
 assert.ok(sources.every(x=>x.checked_on==='2027-01-01'&&x.status==='candidate'));
 await pg.exec(migration);assert.deepEqual(await read(),expanded);assert.deepEqual(await readSources(),sources);
 await pg.query("UPDATE suomi2050_private.funding_sources SET status='contacted' WHERE id='bf-energy-support'");
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='KS-V04'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();const contact=await readSources();await pg.exec(migration);assert.deepEqual(await read(),edited);assert.deepEqual(await readSources(),contact);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='KS-V04'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Kaakkois-Suomi funding: public pilot chart agrees with existing scenario',async()=>{
 const data=JSON.parse(await readFile(new URL('../../karkihankkeet/data/rahoitusmallit.json',import.meta.url),'utf8'));
 const project=data.projects.find(p=>p.id==='etela-kymenlaakso');
 const html=await readFile(new URL('../../karkihankkeet/kaakkois2050/rahoitus.html',import.meta.url),'utf8');
 const rows=[...html.matchAll(/data-pilot-cost="([^"]+)" data-pilot-title="([^"]+)"/g)].map(m=>({title:m[2],cost:Number(m[1])}));
 assert.deepEqual(rows,project.actions.map(({title,cost})=>({title,cost})));
 assert.ok(Math.abs(rows.reduce((sum,row)=>sum+row.cost,0)-project.publicCostCeiling)<1e-8);
});

test('Kaakkois-Suomi production: expand original January draft and preserve participant and published work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/026-kaakkois-production.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='KS-V05'")).rows[0];
 const before=await read();assert.equal(before.state,'preparing');assert.equal(before.january,true);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,true);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/2\. Tuoterakenne ja osta vai valmista/);
 assert.match(expanded.fields.questions,/Merkitse puuttuva tieto avoimeksi/);
 assert.match(expanded.fields.sources,/tuotanto\.html/);
 assert.match(expanded.fields.basis,/ei sovittu kumppanuus/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='preparing',fields=$1 WHERE id='KS-V05'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='KS-V05'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Kaakkois-Suomi logistics: expand January draft and preserve participant and published work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/027-kaakkois-logistics.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='KS-V06'")).rows[0];
 const before=await read();assert.equal(before.state,'preparing');assert.equal(before.january,true);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,true);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/4\. Hukkalämmön infrastruktuuri/);
 assert.match(expanded.fields.questions,/Merkitse puuttuva tieto avoimeksi/);
 assert.match(expanded.fields.sources,/logistiikka\.html/);
 assert.match(expanded.fields.basis,/ei ole pilotin edellytys/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='preparing',fields=$1 WHERE id='KS-V06'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='KS-V06'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Kaakkois-Suomi research: expand open draft and preserve participant and published work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/028-kaakkois-research.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='KS-V07'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/4\. Koesuunnitelma ja prototyypit/);
 assert.match(expanded.fields.questions,/Merkitse puuttuva tieto avoimeksi/);
 assert.match(expanded.fields.sources,/tutkimus\.html/);
 assert.match(expanded.fields.basis,/Ei sovittuja tutkimuskumppaneita/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='KS-V07'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='KS-V07'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Kaakkois-Suomi skills: expand open draft and preserve participant and published work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/029-kaakkois-skills.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='KS-V08'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/3\. Työvoimatarpeen laskentamalli/);
 assert.match(expanded.fields.questions,/Merkitse puuttuva tieto avoimeksi/);
 assert.match(expanded.fields.sources,/osaaminen\.html/);
 assert.match(expanded.fields.basis,/Ei sovittuja koulutuskumppaneita/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='KS-V08'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='KS-V08'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Kaakkois-Suomi export: expand open draft and preserve participant and published work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/030-kaakkois-export.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='KS-V09'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/3\. Markkinakoko ja myyntiputki/);
 assert.match(expanded.fields.questions,/Merkitse puuttuva tieto avoimeksi/);
 assert.match(expanded.fields.sources,/vienti\.html/);
 assert.match(expanded.fields.basis,/Ei vahvistettuja ostajia/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='KS-V09'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='KS-V09'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Kaakkois-Suomi vitality: expand open draft and preserve participant and published work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/031-kaakkois-vitality.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='KS-V10'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/3\. Asumisen ja työmatkojen kokonaiskustannus/);
 assert.match(expanded.fields.questions,/Merkitse puuttuva tieto avoimeksi/);
 assert.match(expanded.fields.sources,/elinvoima\.html/);
 assert.match(expanded.fields.basis,/Ei sovittuja asuntohankkeita/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='KS-V10'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='KS-V10'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Kaakkois-Suomi impacts: expand original January draft, protect existing work and publication',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/032-kaakkois-impacts.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='KS-V11'")).rows[0];
 const before=await read();assert.equal(before.state,'preparing');assert.equal(before.january,true);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,true);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/8\. Päätöksentekoaineisto ja jatka–muuta–lopeta/);
 assert.match(expanded.fields.sources,/vaikutukset\.html/);
 assert.match(expanded.fields.questions,/R4 osaajat ja toimittajariippuvuus/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='preparing',fields=$1 WHERE id='KS-V11'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='KS-V11'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Kaakkois-Suomi implementation: preserve January scope and existing work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/033-kaakkois-implementation.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='KS-V12'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/4\. Päätösportit ja tuotokset/);
 assert.match(expanded.fields.sources,/toteutus\.html/);
 assert.match(expanded.fields.questions,/kirjallisesti vahvistettu/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='KS-V12'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='KS-V12'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Pohjois-Suomi baseline: expand original January draft and preserve existing work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/034-pohjois-baseline.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='PS-V01'")).rows[0];
 const before=await read();assert.equal(before.state,'preparing');assert.equal(before.january,true);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,true);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/5\. Paikkakuntakohtainen voimavarakortisto/);
 assert.match(expanded.fields.sources,/lahtotilanne\.html/);
 assert.match(expanded.fields.questions,/puuttuva tieto avoimeksi/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='preparing',fields=$1 WHERE id='PS-V01'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='PS-V01'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Pohjois-Suomi strategy: expand original January draft and preserve existing work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/035-pohjois-strategy.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='PS-V02'")).rows[0];
 const before=await read();assert.equal(before.state,'preparing');assert.equal(before.january,true);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,true);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/4\. Kehityspolku ja päätösportit/);
 assert.match(expanded.fields.sources,/strategia\.html/);
 assert.match(expanded.fields.questions,/älä keksi määrällisiä tavoitteita/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='preparing',fields=$1 WHERE id='PS-V02'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='PS-V02'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Pohjois-Suomi ownership: seed only empty private draft; keep January focus and protect existing work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/036-pohjois-ownership.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='PS-V03'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/8\. Elinkaari ja irtautuminen/);
 assert.match(expanded.fields.sources,/omistus\.html/);
 assert.match(expanded.fields.basis,/ei valittu oikeudellinen rakenne/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='PS-V03'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='PS-V03'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Pohjois-Suomi funding: seed private draft and verified sources without overwriting',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql','006-funding-sources.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/037-pohjois-funding.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='PS-V04'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.basis,/ei ole budjettipäätös/);
 assert.match(expanded.fields.questions,/4\. Kannattavuus ja herkkyys/);
 assert.match(expanded.fields.sources,/rahoitus\.html/);
 const readSources=async()=>(await pg.query("SELECT id,opens_on::text,deadline::text,status,checked_on::text,date_note,amount FROM suomi2050_private.funding_sources WHERE id IN ('horizon-water-resilience-2027','life-water-circularity') ORDER BY id")).rows;
 const sources=await readSources();assert.equal(sources.length,2);
 assert.equal(sources[1].deadline,null);assert.equal(sources[1].amount,null);assert.match(sources[1].date_note,/vahvistamatta/);
 assert.equal(sources[0].opens_on,'2027-02-04');assert.equal(sources[0].deadline,'2027-04-08');assert.match(sources[0].date_note,/14.9.2027/);
 assert.ok(sources.every(x=>x.checked_on==='2027-01-01'&&x.status==='candidate'));
 await pg.exec(migration);assert.deepEqual(await read(),expanded);assert.deepEqual(await readSources(),sources);
 await pg.query("UPDATE suomi2050_private.funding_sources SET status='contacted' WHERE id='life-water-circularity'");
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='PS-V04'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();const contact=await readSources();await pg.exec(migration);assert.deepEqual(await read(),edited);assert.deepEqual(await readSources(),contact);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='PS-V04'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Pohjois-Suomi funding: public pilot chart agrees with existing scenario',async()=>{
 const data=JSON.parse(await readFile(new URL('../../karkihankkeet/data/rahoitusmallit.json',import.meta.url),'utf8'));
 const project=data.projects.find(p=>p.id==='oulu-kemi');
 const html=await readFile(new URL('../../karkihankkeet/pohjois2050/rahoitus.html',import.meta.url),'utf8');
 const rows=[...html.matchAll(/data-pilot-cost="([^"]+)" data-pilot-title="([^"]+)"/g)].map(m=>({title:m[2],cost:Number(m[1])}));
 assert.deepEqual(rows,project.actions.map(({title,cost})=>({title,cost})));
 assert.ok(Math.abs(rows.reduce((sum,row)=>sum+row.cost,0)-project.publicCostCeiling)<1e-8);
});

test('Pohjois-Suomi production: expand original January draft and preserve participant and published work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/038-pohjois-production.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='PS-V05'")).rows[0];
 const before=await read();assert.equal(before.state,'preparing');assert.equal(before.january,true);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,true);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/2\. Tuoterakenne ja osta vai valmista/);
 assert.match(expanded.fields.questions,/Merkitse puuttuva tieto avoimeksi/);
 assert.match(expanded.fields.sources,/tuotanto\.html/);
 assert.match(expanded.fields.basis,/ei sovittu kumppanuus/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='preparing',fields=$1 WHERE id='PS-V05'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='PS-V05'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Pohjois-Suomi logistics: expand original January draft and preserve participant and published work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/039-pohjois-logistics.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='PS-V06'")).rows[0];
 const before=await read();assert.equal(before.state,'preparing');assert.equal(before.january,true);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,true);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/3\. Satama- ja raidevertailu/);
 assert.match(expanded.fields.questions,/puuttuvia lukuja nollaksi/);
 assert.match(expanded.fields.sources,/logistiikka\.html/);
 assert.match(expanded.fields.basis,/Ei vahvistettua kuljetusreittiä/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='preparing',fields=$1 WHERE id='PS-V06'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='PS-V06'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Pohjois-Suomi research: expand open draft and preserve participant and published work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/040-pohjois-research.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='PS-V07'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/3\. Prototyyppi ja integraatio/);
 assert.match(expanded.fields.questions,/mittausepävarmuus/);
 assert.match(expanded.fields.sources,/tutkimus\.html/);
 assert.match(expanded.fields.basis,/Ei sovittua konsortiota/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='PS-V07'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='PS-V07'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Pohjois-Suomi skills: expand open draft and preserve participant and published work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/041-pohjois-skills.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='PS-V08'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/3\. Koulutuksen työnjako/);
 assert.match(expanded.fields.questions,/pysyvä uusi nettotyöpaikka/);
 assert.match(expanded.fields.sources,/osaaminen\.html/);
 assert.match(expanded.fields.basis,/ei sovittu kumppanuus/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='PS-V08'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='PS-V08'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Pohjois-Suomi export: expand open draft and preserve participant and published work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/042-pohjois-export.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='PS-V09'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/3\. Referenssi ja vaatimustenmukaisuus/);
 assert.match(expanded.fields.questions,/Ei sekoiteta liidejä tilauksiin/);
 assert.match(expanded.fields.sources,/vienti\.html/);
 assert.match(expanded.fields.basis,/ei vahvistettua kysyntää/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='PS-V09'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='PS-V09'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Pohjois-Suomi vitality: expand open draft and preserve participant and published work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/043-pohjois-vitality.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='PS-V10'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/3\. Työmatkat, talvi ja saavutettavuus/);
 assert.match(expanded.fields.questions,/Vailla vakinaista asukasta oleva asunto ei ole automaattisesti vapaa/);
 assert.match(expanded.fields.sources,/elinvoima\.html/);
 assert.match(expanded.fields.basis,/vahvistettua asuntotarvetta/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='PS-V10'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='PS-V10'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Pohjois-Suomi impacts: expand January draft and preserve participant and published work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/044-pohjois-impacts.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='PS-V11'")).rows[0];
 const before=await read();assert.equal(before.state,'preparing');assert.equal(before.january,true);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,true);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/2\. Vesitase ja tekninen näyttö/);
 assert.match(expanded.fields.questions,/−1,66 M€/);
 assert.match(expanded.fields.sources,/vaikutukset\.html/);
 assert.match(expanded.fields.basis,/Ei vahvistettuja budjetteja/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='preparing',fields=$1 WHERE id='PS-V11'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='PS-V11'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});

test('Pohjois-Suomi implementation: expand open draft and preserve participant and published work',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const migration=await readFile(new URL('../migrations/045-pohjois-implementation.sql',import.meta.url),'utf8');
 const read=async()=>(await pg.query("SELECT fields,version,state,january,published_summary FROM suomi2050_private.preparation_sections WHERE id='PS-V12'")).rows[0];
 const before=await read();assert.equal(before.state,'open');assert.equal(before.january,false);assert.equal(before.version,1);
 await pg.exec(migration);const expanded=await read();
 assert.equal(expanded.version,2);assert.equal(expanded.state,'preparing');assert.equal(expanded.january,false);assert.equal(expanded.published_summary,null);
 assert.match(expanded.fields.questions,/3\. Pilottivalmius ja päätösportit/);
 assert.match(expanded.fields.questions,/Työtilan sisäinen hyväksyntä ei korvaa virallista organisaatiopäätöstä/);
 assert.match(expanded.fields.sources,/toteutus\.html/);
 assert.match(expanded.fields.basis,/Ei sovittuja kumppanuuksia/);
 await pg.exec(migration);assert.deepEqual(await read(),expanded);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET version=1,state='open',fields=$1 WHERE id='PS-V12'",[{...before.fields,goal:'Osallistujan oma muutos'}]);
 const edited=await read();await pg.exec(migration);assert.deepEqual(await read(),edited);
 await pg.query("UPDATE suomi2050_private.preparation_sections SET fields=$1,state='published',published_summary='Julkaistu sisältö',published_at=now() WHERE id='PS-V12'",[before.fields]);
 const published=await read();await pg.exec(migration);assert.deepEqual(await read(),published);
 await pg.close();
});
