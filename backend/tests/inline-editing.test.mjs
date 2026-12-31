import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import {createWorkspaceHandler} from '../functions/tyotila.mjs';
import {sanitizeInline,checkChange,sameNumbers,sameBaseline,findBlocks,replaceBlock,wordDiff,pagePath,safeHref} from '../lib/editable.mjs';
import {createGitHub} from '../lib/github.mjs';
const PAGE=`<!doctype html><html><body><nav><p>Valikko</p></nav><main><h2 data-edit="eaaaaaa1">Otsikko</h2><p data-edit="ebbbbbb2">Alueella asuu 1 200 ihmistä ja <a href="x.html" class="more">lisätietoa</a>.</p><figure><p>Kaavio 5</p></figure></main></body></html>`;
test('Sanitizer keeps only strong, em, links and line breaks',()=>{
 const r=sanitizeInline('<b>Vahva</b> <i>kursiivi</i> <span style="x">teksti</span><img src=x onerror=alert(1)><script>alert(2)</script> <a href="javascript:alert(3)">paha</a> <a href="https://suomi2050.fi" onclick="x">hyvä</a>');
 assert.equal(r.html,'<strong>Vahva</strong> <em>kursiivi</em> teksti paha <a href="https://suomi2050.fi">hyvä</a>');
 assert.equal(safeHref('data:text/html,x'),null);assert.equal(safeHref('//evil.example'),null);assert.equal(safeHref('../alueet/'),'../alueet/');
 assert.equal(sanitizeInline('<a href="https://a.fi">a<a href="https://b.fi">b</a></a>').html,'<a href="https://a.fi">ab</a>');
});
test('Numbers are locked and unchanged text is rejected',()=>{
 const before='Alueella asuu 1 200 ihmistä ja <a href="x.html" class="more">lisätietoa</a>.';
 assert.equal(checkChange(before,'Alueella asuu 1 300 ihmistä ja <a href="x.html">lisätietoa</a>.').error,'Numbers locked');
 assert.equal(checkChange(before,before).error,'No change');
 const ok=checkChange(before,'Seudulla asuu 1 200 asukasta ja <a href="x.html">lisätietoa</a>.');
 assert.equal(ok.after.html,'Seudulla asuu 1 200 asukasta ja <a href="x.html" class="more">lisätietoa</a>.');
 assert.deepEqual(wordDiff('a b','a c').map(d=>d.type),['same','del','ins']);
});
test('Blocks are found and replaced without touching other markup',()=>{
 const blocks=findBlocks(PAGE);assert.deepEqual(blocks.map(b=>b.id),['eaaaaaa1','ebbbbbb2']);
 const next=replaceBlock(PAGE,'eaaaaaa1','Uusi otsikko');assert.equal(next,PAGE.replace('>Otsikko<','>Uusi otsikko<'));
 assert.equal(pagePath('/karkihankkeet/'),'karkihankkeet/index.html');assert.equal(pagePath('/valmistelu/'),null);assert.equal(pagePath('/karkihankkeet/../tyotila/x.html'),null);
});
function fakeGitHub(state){
 return {configured:true,
  async readPage(page){if(page!=='karkihankkeet/testi.html')throw Error('404');return {html:state.html,sha:'s'};},
  async openPullRequest(p){const bad=p.changes.filter(c=>findBlocks(state.html).find(x=>x.id===c.blockId).inner!==c.beforeHtml).map(c=>c.id);if(bad.length){const e=Error();e.code='conflict';e.ids=bad;throw e;}state.pr={...p,afterHtml:p.changes[0].afterHtml};return {number:7,url:'https://github.com/SUOMI2050/SUOMI2050.github.io/pull/7'};},
  async merged(){return state.merged;}};
}
test('Inline proposal: source-based before text, expert diff review, pull request and merge-gated completion',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql','008-editorial-workflow.sql','009-inline-editing.sql','009-inline-editing.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const sql=async(strings,...values)=>(await pg.query(strings.reduce((s,t,i)=>s+t+(i<values.length?'$'+(i+1):''),''),values)).rows;
 const users=Object.fromEntries(['admin','member','author','expert'].map(id=>[id,{id,email:id+'@example.invalid',emailVerified:true}]));
 const state={html:PAGE,merged:false};
 const ws=createWorkspaceHandler({env:{SUOMI2050_ADMIN_EMAIL:users.admin.email},github:fakeGitHub(state),makeSQL:()=>sql,authenticate:async r=>users[r.headers.get('authorization')?.replace('Bearer ','')]??null});
 const req=(path,who,body)=>ws(new Request('https://function.example'+path,{method:body===undefined?'GET':'POST',headers:{origin:'https://suomi2050.fi',...(who?{authorization:'Bearer '+who}:{}),...(body===undefined?{}:{'content-type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)}));
 for(const u of Object.keys(users))await req('/api/workspace',u);
 for(const [u,role] of [['author','influencer'],['expert','expert']])assert.equal((await req('/api/members/role','admin',{userId:u,role})).status,200);
 const base={page:'karkihankkeet/testi.html',block:'ebbbbbb2',before:findBlocks(PAGE)[1].inner,rationale:'Selkeämpi',sources:''};
 assert.equal((await req('/api/editorial/block','member',{...base,after:'x'})).status,403);
 assert.equal((await req('/api/editorial/block','admin',{...base,after:'x'})).status,403);
 assert.equal((await req('/api/editorial/block','author',{...base,page:'valmistelu/index.html',after:'x'})).status,400);
 assert.equal((await req('/api/editorial/block','author',{...base,block:'ezzzzzz9',after:'x'})).status,409);
 assert.equal((await req('/api/editorial/block','author',{...base,after:'Alueella asuu 9 ihmistä.'})).status,422);
 assert.equal((await req('/api/editorial/block','author',{...base,before:'Vanhentunut teksti',after:'Uusi teksti'})).status,409);
 const created=await req('/api/editorial/block','author',{...base,after:'Seudulla asuu 1 200 asukasta ja <a href="x.html">lisätietoa</a>.<script>x</script>'});
 assert.equal(created.status,201);const {id}=await created.json();
 const [own]=(await (await req('/api/editorial','author')).json()).proposals;
 assert.equal(own.kind,'block');assert.equal(own.before_html,'Alueella asuu 1 200 ihmistä ja <a href="x.html" class="more">lisätietoa</a>.');
 assert.equal(own.after_html,'Seudulla asuu 1 200 asukasta ja <a href="x.html" class="more">lisätietoa</a>.');
 assert.equal((await req('/api/editorial/pull-request','admin',{id,note:'PR',publicConfirmed:true})).status,409);
 assert.equal((await req('/api/editorial/review','expert',{id,verdict:'approved',note:'Selkeä'})).status,200);
 assert.equal((await req('/api/editorial/pull-request','expert',{id,note:'PR',publicConfirmed:true})).status,403);
 state.html=PAGE.replace('1 200 ihmistä','1 200 asukasta');
 assert.equal((await req('/api/editorial/pull-request','admin',{id,note:'PR',publicConfirmed:true})).status,409);
 state.html=PAGE;
 assert.equal((await req('/api/editorial/pull-request','admin',{id,note:'PR'})).status,400);
 const pr=await req('/api/editorial/pull-request','admin',{id,note:'Tarkista tyyli',publicConfirmed:true});assert.equal(pr.status,200);
 assert.equal(state.pr.afterHtml,own.after_html);assert.doesNotMatch(state.pr.body,/Selkeä|Tarkista tyyli/);assert.doesNotMatch(state.pr.title,/Selkeä/);
 assert.equal((await req('/api/editorial/complete','admin',{id,note:'Valmis',confirm:true})).status,409);
 state.merged=true;
 assert.equal((await req('/api/editorial/complete','admin',{id,note:'Yhdistetty',confirm:true})).status,200);
 const [done]=(await (await req('/api/editorial','author')).json()).proposals;
 assert.equal(done.state,'completed');assert.equal(done.pr_url,'https://github.com/SUOMI2050/SUOMI2050.github.io/pull/7');
 assert.deepEqual(done.events.map(e=>e.action),['approved','pull_request','completed']);
 await pg.close();
});
test('GitHub client refuses to write without a token and detects changed source',async()=>{
 const calls=[];const fetchImpl=async(url,o={})=>{calls.push([o.method??'GET',url]);
  if(url.includes('raw.githubusercontent.com'))return new Response(PAGE);
  if(url.endsWith('/git/ref/heads/main'))return Response.json({object:{sha:'abc'}});
  if(url.includes('/contents/')&&(o.method??'GET')==='GET')return Response.json({type:'file',content:Buffer.from(PAGE).toString('base64'),sha:'f1'});
  if(url.endsWith('/git/refs'))return Response.json({},{status:201});
  if(url.includes('/contents/'))return Response.json({});
  if(url.endsWith('/pulls'))return Response.json({number:3,html_url:'https://github.com/SUOMI2050/SUOMI2050.github.io/pull/3'});
  return new Response('{}',{status:404});};
 const anon=createGitHub({fetchImpl});assert.equal(anon.configured,false);assert.equal((await anon.readPage('index.html')).html,PAGE);
 await assert.rejects(anon.openPullRequest({}),e=>e.code==='not_configured');
 const gh=createGitHub({token:'t',fetchImpl});
 await assert.rejects(gh.openPullRequest({id:'12345678-aaaa',page:'index.html',blockId:'eaaaaaa1',beforeHtml:'Vanha',afterHtml:'Uusi',title:'T',body:'B'}),e=>e.code==='conflict');
 const r=await gh.openPullRequest({id:'12345678-aaaa',page:'index.html',blockId:'eaaaaaa1',beforeHtml:'Otsikko',afterHtml:'Uusi',title:'T',body:'B'});
 assert.equal(r.number,3);assert.ok(calls.some(([m,u])=>m==='PUT'&&u.endsWith('/contents/index.html')));
});
test('Administrator bundles selected approved block changes into one pull request',async()=>{
 const pg=new PGlite();
 for(const f of ['001-workspace.sql','002-collaboration.sql','003-project-polls.sql','004-roles-and-invitations.sql','005-preparation-sections.sql','008-editorial-workflow.sql','009-inline-editing.sql'])await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const sql=async(strings,...values)=>(await pg.query(strings.reduce((s,t,i)=>s+t+(i<values.length?'$'+(i+1):''),''),values)).rows;
 const users=Object.fromEntries(['admin','author','expert'].map(id=>[id,{id,email:id+'@example.invalid',emailVerified:true}]));
 const state={html:PAGE,merged:false};
 const ws=createWorkspaceHandler({env:{SUOMI2050_ADMIN_EMAIL:users.admin.email},github:fakeGitHub(state),makeSQL:()=>sql,authenticate:async r=>users[r.headers.get('authorization')?.replace('Bearer ','')]??null});
 const req=(path,who,body)=>ws(new Request('https://function.example'+path,{method:body===undefined?'GET':'POST',headers:{origin:'https://suomi2050.fi',authorization:'Bearer '+who,...(body===undefined?{}:{'content-type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)}));
 for(const u of Object.keys(users))await req('/api/workspace',u);
 for(const [u,role] of [['author','influencer'],['expert','expert']])await req('/api/members/role','admin',{userId:u,role});
 const ids=[];
 for(const [block,after] of [['eaaaaaa1','Uusi otsikko'],['ebbbbbb2','Seudulla asuu 1 200 asukasta ja <a href="x.html">lisätietoa</a>.'],['eaaaaaa1','Kolmas otsikko']]){
  const r=await req('/api/editorial/block','author',{page:'karkihankkeet/testi.html',block,before:findBlocks(PAGE).find(b=>b.id===block).inner,after,rationale:'R',sources:''});ids.push((await r.json()).id);
 }
 for(const id of ids.slice(0,2))assert.equal((await req('/api/editorial/review','expert',{id,verdict:'approved',note:'OK'})).status,200);
 assert.equal((await req('/api/editorial/pull-request','admin',{ids,note:'Erä',publicConfirmed:true})).status,409,'unapproved proposal in the selection');
 assert.equal((await req('/api/editorial/pull-request','expert',{ids:ids.slice(0,2),note:'Erä',publicConfirmed:true})).status,403);
 state.html=PAGE.replace('>Otsikko<','>Muutettu<');
 const conflict=await req('/api/editorial/pull-request','admin',{ids:ids.slice(0,2),note:'Erä',publicConfirmed:true});
 assert.equal(conflict.status,409);assert.deepEqual((await conflict.json()).conflicts,[ids[0]]);
 state.html=PAGE;
 const pr=await req('/api/editorial/pull-request','admin',{ids:ids.slice(0,2),note:'Erä',publicConfirmed:true});
 assert.equal(pr.status,200);assert.equal((await pr.json()).count,2);
 assert.equal(state.pr.changes.length,2);assert.match(state.pr.title,/2 hyväksyttyä/);assert.doesNotMatch(state.pr.body,/Erä|### Perustelut/);
 const list=(await (await req('/api/editorial','admin')).json()).proposals;
 assert.deepEqual(list.filter(p=>p.state==='handoff').map(p=>p.pr_number),[7,7]);
 assert.equal(list.find(p=>p.id===ids[2]).state,'review');
 for(const id of ids.slice(0,2))assert.equal((await req('/api/editorial/complete','admin',{id,note:'V',confirm:true})).status,409);
 state.merged=true;
 for(const id of ids.slice(0,2))assert.equal((await req('/api/editorial/complete','admin',{id,note:'V',confirm:true})).status,200);
 await pg.close();
});
test('GitHub client writes several blocks of one page in a single commit',async()=>{
 const puts=[];const fetchImpl=async(url,o={})=>{
  if(url.endsWith('/git/ref/heads/main'))return Response.json({object:{sha:'abc'}});
  if(url.includes('/contents/')&&(o.method??'GET')==='GET')return Response.json({type:'file',content:Buffer.from(PAGE).toString('base64'),sha:'f1'});
  if(url.endsWith('/git/refs'))return Response.json({},{status:201});
  if(url.includes('/contents/')){puts.push(JSON.parse(o.body));return Response.json({});}
  if(url.endsWith('/pulls'))return Response.json({number:4,html_url:'u'});
  return new Response('{}',{status:404});};
 const gh=createGitHub({token:'t',fetchImpl});
 const changes=[{id:'aaaaaaaa-1',page:'index.html',blockId:'eaaaaaa1',beforeHtml:'Otsikko',afterHtml:'Uusi'},{id:'bbbbbbbb-2',page:'index.html',blockId:'ebbbbbb2',beforeHtml:'Alueella asuu 1 200 ihmistä ja <a href="x.html" class="more">lisätietoa</a>.',afterHtml:'Muutettu 1 200'}];
 await assert.rejects(gh.openPullRequest({branchId:'aaaaaaaa',title:'T',body:'B',changes:[changes[0],{...changes[1],beforeHtml:'x'}]}),e=>e.code==='conflict'&&e.ids[0]==='bbbbbbbb-2');
 assert.equal(puts.length,0);
 const r=await gh.openPullRequest({branchId:'aaaaaaaa',title:'T',body:'B',changes});
 assert.equal(r.number,4);assert.equal(puts.length,1);assert.equal(puts[0].branch,'muutoserä/aaaaaaaa');
 const html=Buffer.from(puts[0].content,'base64').toString();assert.match(html,/>Uusi</);assert.match(html,/>Muutettu 1 200</);
});

test('Numeric locks preserve order, decimal punctuation, signs and common units',()=>{
 for(const [a,b] of [['1,25','12,5'],['20 %','20 €'],['-4','4'],['2 MW','2 kW'],['12 ja 34','34 ja 12'],['1 200','12 00'],['3 milj.','3 mrd.'],['5 km','5 m²']])assert.equal(sameNumbers(a,b),false,a+' / '+b);
 assert.equal(sameNumbers('1 200 €','1 200 €'),true);
 assert.equal(sameBaseline('Teksti &amp; <a href="x.html">linkki</a>','Teksti &amp; <a class="more" href="x.html">linkki</a>'),true);
 assert.equal(sameBaseline('vanha','uusi'),false);
});
