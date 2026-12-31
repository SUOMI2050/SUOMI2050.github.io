// Inputs are illustrative, not investment recommendations or verified project budgets.
export const PROJECTS={
 'jarvi-suomi':{name:'Järvi-Suomi',id:'etela-savo',unit:'asunto',units:200,price:145000,cost:120000,fixed:3,facility:8,equipment:5,other:2,jobs:50,freight:1000,exportShare:60},
 'kaakkois-suomi':{name:'Kaakkois-Suomi',id:'etela-kymenlaakso',unit:'järjestelmä',units:50,price:300000,cost:200000,fixed:3,facility:5,equipment:4,other:1,jobs:50,freight:5000,exportShare:60},
 'pohjois-suomi':{name:'Pohjois-Suomi',id:'oulu-kemi',unit:'toimitus',units:100,price:200000,cost:140000,fixed:3.5,facility:8,equipment:6,other:2,jobs:60,freight:3000,exportShare:60}
};
export const FIELDS={
 units:['Tuotantomäärä / vuosi',0,2000,5,'kpl'],
 price:['Myyntihinta / yksikkö',0,1000000,5000,'€'],
 cost:['Muuttuva tuotantokustannus / yksikkö (ei logistiikkaa)',0,1000000,5000,'€'],
 fixed:['Kiinteät vuosikulut',0,30,0.1,'M€'],
 facility:['Rakennukset ja tuotantotilat',0,100,0.5,'M€'],
 equipment:['Koneet ja laitteet',0,100,0.5,'M€'],
 other:['Muut investoinnit',0,100,0.5,'M€'],
 grant:['Investointiin oletettu julkinen avustus',0,100,0.5,'M€'],
 equity:['Oma pääoma',0,100,0.5,'M€'],
 debt:['Lainarahoitus',0,200,0.5,'M€'],
 interest:['Lainan korko',0,15,0.25,'%'],
 term:['Laina-aika',1,30,1,'v'],
 community:['Kansalais- ja osuuskuntaomistus omasta pääomasta',0,100,1,'%'],
 publicShare:['Julkinen omistus omasta pääomasta',0,100,1,'%'],
 freight:['Kuljetuskustannus / yksikkö',0,50000,100,'€'],
 exportShare:['Viennin osuus myynnistä',0,100,1,'%'],
 jobs:['Pysyvät nettolisätyöpaikat (oletus)',0,1000,5,'hlö'],
 benefit:['Julkistalouden nettohyöty / työpaikka / vuosi',0,50000,1000,'€'],
 years:['Tarkastelujakso',1,40,1,'v'],
 discount:['Diskonttokorko',0,15,0.25,'%']
};
export function baseline(project,actions=[]){
 const p=PROJECTS[project];if(!p)throw Error('Unknown project');
 const investment=p.facility+p.equipment+p.other;
 return {...Object.fromEntries(Object.keys(FIELDS).filter(k=>k in p).map(k=>[k,p[k]])),grant:0,equity:Math.round(investment*.4*2)/2,debt:investment-Math.round(investment*.4*2)/2,interest:4,term:10,community:0,publicShare:0,benefit:10000,years:20,discount:3,pilot:actions.map(a=>a.cost)};
}
export function calculate(s){
 if(!Object.keys(FIELDS).every(k=>Number.isFinite(s[k])&&s[k]>=FIELDS[k][1]&&s[k]<=FIELDS[k][2])||!Array.isArray(s.pilot)||s.pilot.some(v=>!Number.isFinite(v)||v<0)||s.community+s.publicShare>100)throw Error('Invalid scenario');
 const pilot=s.pilot.reduce((a,b)=>a+b,0),investment=s.facility+s.equipment+s.other;
 const revenue=s.units*s.price/1e6,production=s.units*s.cost/1e6,logistics=s.units*s.freight/1e6,operating=production+logistics+s.fixed,ebitda=revenue-operating;
 const r=s.interest/100,service=s.debt*(r===0?1/s.term:r/(1-(1+r)**(-s.term)));
 const financing=s.grant+s.equity+s.debt,balance=investment-financing;
 const netPublic=s.jobs*s.benefit/1e6;
 let pv=0,pubPv=0;for(let t=1;t<=s.years;t++){const factor=(1+s.discount/100)**t;pv+=ebitda/factor;pubPv+=netPublic/factor;}
 const contribution=(s.price-s.cost-s.freight)/1e6;
 return {pilot,investment,revenue,production,logistics,operating,ebitda,service,cash:ebitda-service,financing,balance,exportRevenue:revenue*s.exportShare/100,communityEquity:s.equity*s.community/100,publicEquity:s.equity*s.publicShare/100,otherEquity:s.equity*(100-s.community-s.publicShare)/100,netPublic,pubNpv:pubPv-pilot-s.grant,npv:pv-investment,breakEven:contribution>0?Math.ceil(s.fixed/contribution):null,payback:ebitda>0?investment/ebitda:null};
}
export function scenarioRole(role){return ['member','influencer','expert','admin'].includes(role);}
export function canTuneAdvanced(role){return ['expert','admin'].includes(role);}
export function projectFromPath(path){
 if(/jarvi|etela-savo/.test(path))return 'jarvi-suomi';
 if(/kaakkois|etela-kymenlaakso/.test(path))return 'kaakkois-suomi';
 if(/pohjois|oulu-kemi/.test(path))return 'pohjois-suomi';
 return 'jarvi-suomi';
}
