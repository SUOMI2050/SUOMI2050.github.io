const assert = require("node:assert/strict");
const {calculate,breakeven}=require("../karkihankkeet/laskuri.js");
const {calculateCanalScenario}=require("../karkihankkeet/kanavalaskuri.js");
const {payback}=require("../karkihankkeet/tavoitteet.js");
const canal=require("../karkihankkeet/data/kanavakaytava.json");
const goals=require("../karkihankkeet/data/tavoitteet.json");
const opts={cost:10,jobs:50,benefit:10000,years:20,delay:0,rate:0};
assert.equal(calculate(opts).npv,0); assert.equal(breakeven(opts),50); assert.equal(calculate({...opts,jobs:-1}),null);
const ca=calculateCanalScenario(canal.scenario);assert.ok(Math.abs(ca.annual-118.2)<0.1);assert.equal(ca.wood,2);assert.equal(ca.total,22);assert.equal(calculateCanalScenario({...canal.scenario,years:0}),null);
assert.equal(payback({jobs:600,per:15000,pub:70}).annual,9);assert.equal(payback({jobs:0,per:15000,pub:70}).years,null);
for(const k of ["turnoverMillionEur","exportMillionEur","directJobs","valueAddedMillionEur"])assert.ok(Math.abs(goals.projects.reduce((sum,p)=>sum+p[k],0)-goals.economic2035[k])<1e-6,k);
console.log("OK: 3 laskuria, virheelliset syötteet ja tavoitteiden yhteenlaskenta.");
// Test the actual displayed values in both languages, not only the pure maths.
const vm=require("node:vm"),fs=require("node:fs");
function goalUI(lang,jobs){
  const outputs={"g-annual":{},"g-payback":{closest:()=>({classList:{toggle(){}}})}};
  const inputs=Object.fromEntries([["g-jobs",jobs],["g-per",15000],["g-pub",70]].map(([k,n])=>[k,{value:String(n),valueAsNumber:n,checkValidity:()=>true,addEventListener(){}}]));
  vm.runInNewContext(fs.readFileSync(require.resolve("../karkihankkeet/tavoitteet.js"),"utf8"),{document:{documentElement:{lang},querySelector:()=>({classList:{toggle(){}}}),getElementById:k=>inputs[k]||outputs[k]}});
  return [outputs["g-annual"].textContent,outputs["g-payback"].textContent];
}
assert.deepEqual(goalUI("fi",600),["9 M€","7,8 v"]);
assert.deepEqual(goalUI("en",600),["€9m","7.8 years"]);
assert.deepEqual(goalUI("en",0),["€0m","no payback"]);
console.log("OK: public goal calculator outputs localised in Finnish and English.");
