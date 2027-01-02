import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tr,number,scenarioLanguage} from '../../tyotila/scenario-language.mjs';
import {PROJECTS,FIELDS,baseline} from '../../tyotila/scenario-model.mjs';
import {documentBody,resultRows} from '../../tyotila/decision-ui.mjs';
import {snapshot,fingerprint} from '../lib/decision-documents.mjs';
import funding from '../../karkihankkeet/data/rahoitusmallit.json' with {type:'json'};

test('English scenario dictionary covers all project names, all 20 model inputs and every pilot',()=>{
 assert.equal(Object.keys(FIELDS).length,20);
 for(const p of Object.values(PROJECTS)){
  assert.notEqual(tr(p.name,'en'),p.name);
  for(const a of funding.projects.find(x=>x.id===p.id).actions)assert.notEqual(tr(a.title,'en'),a.title);
 }
 for(const [label,,,,unit] of Object.values(FIELDS)){
  assert.notEqual(tr(label,'en'),label);
  assert.equal(tr(label,'fi'),label);
  if(['kpl','v','hlö'].includes(unit))assert.notEqual(tr(unit,'en'),unit);
 }
 assert.equal(scenarioLanguage({documentElement:{lang:'en-GB'}}),'en');
 assert.equal(scenarioLanguage({documentElement:{lang:'fi'}}),'fi');
 assert.equal(number(1234.5,'en'),'1,234.5');
 assert.equal(number(1234.5,'fi').replace(/\s/g,''),'1234,5');
});
class Element{
 constructor(tag){this.tag=tag;this.textContent='';this.children=[];}
 append(...nodes){this.children.push(...nodes);}
 text(){return this.textContent+' '+this.children.map(n=>n.text()).join(' ');}
}
test('Finnish and English printable documents use the same immutable snapshot and review history',()=>{
 const doc={createElement:tag=>new Element(tag)};
 for(const [project,p] of Object.entries(PROJECTS)){
  const scenario=baseline(project,funding.projects.find(x=>x.id===p.id).actions);
  const s=snapshot({project,title:'Oma otsikko',note:'Oma perustelu',scenario});
  assert.ok(s);
  const hash=fingerprint(s);
  const detail={document:{snapshot:s,id:'test-id',fingerprint:hash,created_at:'2027-01-02T10:00:00Z'},reviews:[{choice:'support',note:'Oma kannanotto',reviewer_email:'test@example.invalid',reviewer_role:'expert',created_at:'2027-01-02T11:00:00Z'}]};
  const fi=new Element('main'),en=new Element('main');
  documentBody(fi,detail,doc,'fi');documentBody(en,detail,doc,'en');
  for(const text of ['Oma otsikko','Oma perustelu','Oma kannanotto',hash,'test-id']){assert.ok(fi.text().includes(text));assert.ok(en.text().includes(text));}
  assert.ok(fi.text().includes('Laskelman tulokset'));assert.ok(en.text().includes('Calculation results'));
  assert.ok(en.text().includes('I support further preparation'));
  assert.ok(en.text().includes('not an official decision'));
  assert.equal(resultRows(s,'en').length,Object.keys(s.results).length);
  assert.notDeepEqual(resultRows(s,'en'),resultRows(s,'fi'));
  assert.equal(fingerprint(s),hash);
 }
});
