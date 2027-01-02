import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolveLanguage,t} from '../../tyotila/language.mjs';
import {questions} from '../lib/project-polls.mjs';

test('workspace language selection: explicit choice, same-origin English entry, stored preference, default',()=>{
 assert.equal(resolveLanguage(),'fi');
 assert.equal(resolveLanguage({search:'?lang=fi',stored:'en',referrer:'https://suomi2050.fi/en/'}),'fi');
 assert.equal(resolveLanguage({search:'?lang=en'}),'en');
 assert.equal(resolveLanguage({referrer:'https://suomi2050.fi/en/karkihankkeet/'}),'en');
 assert.equal(resolveLanguage({referrer:'https://example.com/en/'}),'fi');
 assert.equal(resolveLanguage({stored:'en'}),'en');
 assert.equal(resolveLanguage({search:'?lang=zz'}),'fi');
});
test('all nine poll questions, action descriptions and cost estimates have both languages',()=>{
 assert.equal(questions.length,9);
 for(const q of questions)for(const key of ['question','action','cost']){
  assert.notEqual(t(q[key],'en'),q[key],q.id+' '+key);
  assert.equal(t(q[key],'fi'),q[key]);
 }
});
test('all preparation section titles and tasks are translated; unknown text is passed through',()=>{
 const sql=readFileSync(new URL('../migrations/005-preparation-sections.sql',import.meta.url),'utf8');
 const rows=[...sql.matchAll(/\('[A-Z]+-V\d+','[^']+',\d+,'([^']+)','([^']+)'/g)];
 assert.equal(rows.length,36);
 for(const [,title,task] of rows){assert.notEqual(t(title,'en'),title);assert.notEqual(t(task,'en'),task);}
 assert.equal(t('Käyttäjän oma aineisto','en'),'Käyttäjän oma aineisto');
 assert.equal(t('constructor','en'),'constructor');
});
