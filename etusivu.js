
// Nav
const nav=document.getElementById('nav');addEventListener('scroll',()=>nav.classList.toggle('solid',scrollY>40),{passive:true});
// Reveal
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15});
document.querySelectorAll('.reveal,#pipe').forEach(el=>io.observe(el));
// Aikakaari 1850 -> 2050
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
(function(){
const svg=document.getElementById('arcSvg');if(!svg)return;
const NS='http://www.w3.org/2000/svg',X0=34,X1=566,Y0=300,YH=250;
const X=y=>X0+(y-1850)/200*(X1-X0),Y=h=>Y0-h*YH;
const P=[[1850,.04],[1870,.07],[1900,.13],[1913,.18],[1918,.13],[1938,.25],[1944,.22],[1950,.29],[1975,.55],[1990,.67],[1993,.59],[2008,.79],[2015,.76],[2025,.8]];
const F=[{h:[.86,.96,1.04],c:'#f2c36b',w:2.6},{h:[.82,.85,.89],c:'#78acc2',w:1.8},{h:[.79,.78,.77],c:'#8a7f86',w:1.8}];
const E=[[1850,'Tervan ja metsän Suomi'],[1862,'Rautatie ja höyrysahat'],[1917,'Itsenäisyys'],[1945,'Jälleenrakennus ja sotakorvaukset'],[1965,'Suuri muutto kaupunkeihin'],[1991,'Syvä lama'],[1995,'EU ja tietoyhteiskunta'],[2008,'Finanssikriisi ja pitkä pysähdys'],[2025,'Nyt: valintojen aika'],[2050,'Seuraava vaurastumisen vaihe?']];
const pts=P.map(([y,h])=>[X(y),Y(h)]);
function smooth(p){let d='M'+p[0][0]+','+p[0][1];for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],e=p[i+2]||c;d+=' C'+(b[0]+(c[0]-a[0])/6).toFixed(1)+','+(b[1]+(c[1]-a[1])/6).toFixed(1)+' '+(c[0]-(e[0]-b[0])/6).toFixed(1)+','+(c[1]-(e[1]-b[1])/6).toFixed(1)+' '+c[0].toFixed(1)+','+c[1].toFixed(1)}return d}
const el=(n,a,p)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);(p||svg).appendChild(e);return e};
const defs=el('defs',{});
const lg=el('linearGradient',{id:'arcLine',x1:0,x2:1,y1:0,y2:0},defs);[['0','#78acc2'],['.75','#9fd1b5'],['1','#f2c36b']].forEach(([o,c])=>el('stop',{offset:o,'stop-color':c},lg));
const ag=el('linearGradient',{id:'arcArea',x1:0,x2:0,y1:0,y2:1},defs);[['0','rgba(159,209,181,.22)'],['1','rgba(159,209,181,0)']].forEach(([o,c])=>el('stop',{offset:o,'stop-color':c},ag));
const cp=el('clipPath',{id:'arcClip'},defs);const clipR=el('rect',{x:0,y:-40,width:X0,height:400},cp);
[1900,1950,2000,2025].forEach(y=>{el('line',{x1:X(y),x2:X(y),y1:20,y2:Y0,stroke:y===2025?'rgba(242,195,107,.35)':'rgba(243,239,230,.07)','stroke-dasharray':y===2025?'3 4':''});});
el('line',{x1:X0,x2:X1,y1:Y0,y2:Y0,stroke:'rgba(243,239,230,.14)'});
[1850,1900,1950,2000,2050].forEach(y=>{const t=el('text',{x:X(y),y:Y0+20,'text-anchor':'middle',class:'ax'});t.textContent=y});
const nowT=el('text',{x:X(2025),y:14,'text-anchor':'middle',class:'ax',fill:'#f2c36b'});nowT.textContent='nyt';nowT.style.fill='#c9a45c';
const g=el('g',{'clip-path':'url(#arcClip)'});
const dMain=smooth(pts);
el('path',{d:dMain+' L'+X(2025)+','+Y0+' L'+X0+','+Y0+' Z',fill:'url(#arcArea)'},g);
const main=el('path',{d:dMain,fill:'none',stroke:'url(#arcLine)','stroke-width':3,'stroke-linecap':'round'},g);
const futs=F.map(f=>{const fp=[pts[pts.length-2],pts[pts.length-1]].concat(f.h.map((h,i)=>[X(2025+(i+1)*25/3),Y(h)]));const d='M'+pts[pts.length-1].map(v=>v.toFixed(1)).join(',')+' C'+smooth(fp).split(' C').slice(2).join(' C');return el('path',{d:d,fill:'none',stroke:f.c,'stroke-width':f.w,'stroke-dasharray':'5 6','stroke-linecap':'round',opacity:f.c==='#f2c36b'?1:.75},g)});
const nodes=E.slice(0,-1).map(([y])=>{const c=el('circle',{r:4,class:'node'});return [y,c]});
const endDot=el('circle',{cx:X(2050),cy:Y(F[0].h[2]),r:6,fill:'#f2c36b',opacity:0});endDot.style.transition='opacity .6s';
const head=el('circle',{r:6,fill:'#f2c36b'});const halo=el('circle',{r:14,fill:'rgba(242,195,107,.18)'});svg.insertBefore(halo,head);
// sample x->y
function sampler(path){const L=path.getTotalLength(),s=[];for(let i=0;i<=300;i++){const p=path.getPointAtLength(L*i/300);s.push([p.x,p.y])}return x=>{for(let i=1;i<s.length;i++)if(s[i][0]>=x){const a=s[i-1],b=s[i],t=(x-a[0])/((b[0]-a[0])||1);return a[1]+(b[1]-a[1])*t}return s[s.length-1][1]}}
let yMain,yFut;function prep(){yMain=sampler(main);yFut=sampler(futs[0]);nodes.forEach(([y,c])=>{c.setAttribute('cx',X(y));c.setAttribute('cy',yMain(X(y)))})}
const Yl=document.getElementById('arcY'),Tl=document.getElementById('arcT'),rep=document.getElementById('arcReplay'),leg=document.getElementById('arcLegend');
let era=-1;
function setEra(i){if(i===era)return;era=i;Tl.classList.add('out');setTimeout(()=>{Tl.textContent=E[i][1];Tl.classList.remove('out')},reduce?0:180)}
function frame(year){const x=X(year);clipR.setAttribute('width',Math.max(0,x));
  const y=year<=2025?yMain(x):yFut(x);head.setAttribute('cx',x);head.setAttribute('cy',y);halo.setAttribute('cx',x);halo.setAttribute('cy',y);
  Yl.textContent=Math.round(year);Yl.classList.toggle('future',year>2025);
  nodes.forEach(([ny,c])=>c.classList.toggle('on',year>=ny));
  let i=0;E.forEach(([ey],k)=>{if(year>=ey)i=k});setEra(i);
  const done=year>=2050;endDot.setAttribute('opacity',done?1:0);leg.classList.toggle('on',year>2030)}
let raf=0,started=false;
function play(){cancelAnimationFrame(raf);rep.classList.remove('on');const t0=performance.now(),D1=11000,D2=3200;
  (function tick(t){const e=t-t0;let year;if(e<D1){year=1850+175*(e/D1)}else{const p=Math.min(1,(e-D1)/D2);year=2025+25*(1-Math.pow(1-p,2))}
    frame(year);if(year<2050)raf=requestAnimationFrame(tick);else rep.classList.add('on')})(t0)}
function start(){if(started)return;started=true;prep();if(reduce){frame(2050)}else{frame(1850);setTimeout(play,600)}}
rep.addEventListener('click',play);
const o=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){o.disconnect();start()}},{threshold:.3});o.observe(svg);
})();
// Region hover link
document.querySelectorAll('[data-r]').forEach(el=>{const r=el.dataset.r;el.addEventListener('mouseenter',()=>document.querySelectorAll('.region[data-r="'+r+'"]').forEach(x=>x.classList.add('on')));el.addEventListener('mouseleave',()=>document.querySelectorAll('.region.on').forEach(x=>x.classList.remove('on')))});
// Atlas: Suomi kartalla
(function(){
const N={"MK01": "Uusimaa", "MK02": "Varsinais-Suomi", "MK04": "Satakunta", "MK05": "Kanta-Häme", "MK06": "Pirkanmaa", "MK07": "Päijät-Häme", "MK08": "Kymenlaakso", "MK09": "Etelä-Karjala", "MK10": "Etelä-Savo", "MK11": "Pohjois-Savo", "MK12": "Pohjois-Karjala", "MK13": "Keski-Suomi", "MK14": "Etelä-Pohjanmaa", "MK15": "Pohjanmaa", "MK16": "Keski-Pohjanmaa", "MK17": "Pohjois-Pohjanmaa", "MK18": "Kainuu", "MK19": "Lappi", "MK21": "Ahvenanmaa"},V={"MK01": [46.0, 82.6, 18.6, 113.9], "MK02": [17.1, 76.9, 24.4, 130.6], "MK04": [-12.7, 64.8, 29.2, 147], "MK05": [4.1, 58.6, 28, 140.9], "MK06": [27.5, 73.4, 22.6, 128.3], "MK07": [-0.2, 62.3, 29, 156.9], "MK08": [-16.0, 62, 31.1, 161.1], "MK09": [-11.4, 59.6, 29.9, 162.6], "MK10": [-21.6, 51.3, 34.6, 165.4], "MK11": [-6.2, 61.4, 27.8, 148.2], "MK12": [-11.4, 56.8, 29.8, 167.3], "MK13": [7.5, 63.5, 25.4, 151.3], "MK14": [-8.5, 61.7, 27.7, 141], "MK15": [7.4, 74.5, 23.7, 123.5], "MK16": [-1.0, 58.6, 25.3, 141.8], "MK17": [19.1, 70.2, 21.9, 142.8], "MK18": [-25.2, 49.8, 31.8, 160.5], "MK19": [-12.2, 59.3, 28.1, 137.1], "MK21": [25.3, 92.6, 24.8, 109.9], "SSS": [13.1, 46, 23.8, 132.6]};
const fin=document.getElementById('fin'),tip=document.getElementById('tip'),dots=document.querySelector('.dots'),btns=[...dots.querySelectorAll('button')];
const paths=[...fin.querySelectorAll('.mk')];
const SRC='Lähde: Tilastokeskus, väestörakenne (taulukko 11ra), maakuntarajat 2025.';
const fmt=(x,d=1)=>x.toLocaleString('fi-FI',{minimumFractionDigits:d,maximumFractionDigits:d});
const sgn=x=>(x>0?'+':x<0?'−':'')+fmt(Math.abs(x),1)+' %';
const HK={MK08:'Etelä-Kymenlaakso: energia- ja datakeskusteknologia',MK10:'Etelä-Savo: puurakentamisen keidas',MK17:'Oulu: ympäristö- ja infrastruktuuriteknologia',MK19:'Kemi: ympäristö- ja infrastruktuuriteknologia'};
const views=[
 {tag:'Väestö',title:'Väestö keskittyy',text:'Väkiluvun muutos 1990–2025. Uusimaa on kasvanut lähes puolella, kun Kainuu on menettänyt neljänneksen asukkaistaan. Samalla monen alueen asunnot, koulut ja tehtaat ovat vajaakäytössä.',i:0,f:sgn,div:true,lo:'#e58a6c',hi:'#9fd1b5',all:true},
 {tag:'Muuttoliike',title:'Moni lähtee synnyinseudultaan',text:'Kuinka suuri osa maakunnassa syntyneistä asuu siellä yhä (2025). Kainuussa ja Etelä-Savossa syntyneistä noin puolet asuu nykyään muualla.',i:1,f:x=>fmt(x)+' %',lo:'#e58a6c',hi:'#9fd1b5',c0:'#3a2a2c',all:false},
 {tag:'Ikärakenne',title:'Ikärakenne vanhenee eri tahtiin',text:'65 vuotta täyttäneiden osuus väestöstä 2025. Etelä-Savossa heitä on joka kolmas asukas, Uudellamaalla vajaa viidesosa.',i:2,f:x=>fmt(x)+' %',c0:'#1d3a35',hi:'#f2c36b',all:true},
 {tag:'Työ',title:'Työllisten harteilla on eri kuorma',text:'Taloudellinen huoltosuhde 2024: ei-työllisten määrä sataa työllistä kohden. Pohjois-Karjalassa ja Etelä-Savossa luku on yli 165, Uudellamaalla 114.',i:3,f:x=>fmt(x,1).replace(',0',''),c0:'#1d3a35',hi:'#f2c36b',all:true},
 {tag:'Kärkihankkeet',title:'Kolme aluetta, joilla on käyttämättömiä vahvuuksia',text:'Ensimmäiset kärkihankkeet kohdistuvat alueisiin, joilla on osaamista, teollisuutta ja infrastruktuuria, joiden käyttöastetta voidaan nostaa.',hk:true}
];
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const mix=(a,b,t)=>{a=hex(a);b=hex(b);return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')+')'};
let cur=0,timer=null,paused=false,visible=false;const DUR=8000;
function color(v,x,mn,mx){
  if(v.div){const m=Math.max(Math.abs(mn),Math.abs(mx));return x>=0?mix('#1e3c36',v.hi,x/m):mix('#1e3c36',v.lo,-x/m)}
  const t=(x-mn)/(mx-mn||1);return v.c0&&!v.lo?mix(v.c0,v.hi,.12+.88*t):mix(v.lo,v.hi,t)}
function show(n){
  cur=(n+views.length)%views.length;const v=views[cur];
  btns.forEach((b,i)=>{b.setAttribute('aria-selected',i===cur);b.tabIndex=i===cur?0:-1;const ic=b.querySelector('i');ic.style.animation='none';ic.offsetWidth;ic.style.animation=''});
  document.getElementById('vNum').textContent=String(cur+1).padStart(2,'0');
  document.getElementById('vTag').textContent=v.tag;
  const T=document.getElementById('vTitle'),P=document.getElementById('vText'),K=document.getElementById('vKpi'),L=document.getElementById('vLegend');
  T.textContent=v.title;P.textContent=v.text;
  [T,P,K,L].forEach(e=>{e.classList.remove('fade');e.offsetWidth;e.classList.add('fade')});
  fin.classList.toggle('show-pins',!!v.hk);
  if(v.hk){
    paths.forEach(p=>p.style.fill=HK[p.dataset.k]?(p.dataset.k==='MK17'||p.dataset.k==='MK19'?(p.dataset.k==='MK19'?'rgba(242,195,107,.2)':'rgba(242,195,107,.42)'):'rgba(159,209,181,.42)'):'#173430');
    K.innerHTML='<a class="btn btn-ghost" style="padding:11px 20px;font-size:.9rem" href="#alueet">Katso kärkihankkeet</a><a class="btn btn-ghost" style="padding:11px 20px;font-size:.9rem" href="karkihankkeet/">Tutustu hankkeisiin</a>';
    L.style.display='none';document.getElementById('vSrc').textContent='Kärkihankkeet ovat avoimia kehittämiskehyksiä, eivät päätettyjä investointeja.';
  }else{
    const ks=Object.keys(N),xs=ks.map(k=>V[k][v.i]);const mn=Math.min(...xs),mx=Math.max(...xs);
    paths.forEach(p=>p.style.fill=color(v,V[p.dataset.k][v.i],mn,mx));
    const kmax=ks[xs.indexOf(mx)],kmin=ks[xs.indexOf(mn)];
    K.innerHTML='<div class="kpi hi" style="--hi:'+v.hi+'"><b>'+v.f(mx)+'</b><span>'+N[kmax]+'</span></div><div class="kpi lo" style="--lo:'+(v.lo||'var(--ink)')+'"><b>'+v.f(mn)+'</b><span>'+N[kmin]+'</span></div>'+(v.all?'<div class="kpi"><b>'+v.f(V.SSS[v.i])+'</b><span>Koko maa</span></div>':'');
    L.style.display='';
    const bar=document.getElementById('vBar');
    bar.style.background=v.div?'linear-gradient(90deg,'+v.lo+',#1e3c36 '+(Math.abs(mn)/(Math.abs(mn)+Math.abs(mx))*100)+'%,'+v.hi+')':'linear-gradient(90deg,'+color(v,mn,mn,mx)+','+color(v,mx,mn,mx)+')';
    document.getElementById('vMin').textContent=v.f(mn);document.getElementById('vMax').textContent=v.f(mx);
    document.getElementById('vSrc').textContent=SRC;
  }
  schedule();
}
function schedule(){clearTimeout(timer);dots.classList.toggle('paused',paused||!visible);if(!paused&&visible&&!reduce)timer=setTimeout(()=>show(cur+1),DUR)}
btns.forEach((b,i)=>{b.addEventListener('click',()=>show(i));b.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(cur+(e.key==='ArrowRight'?1:-1));btns[cur].focus()}})});
if(reduce)dots.classList.add('paused');
const host=document.querySelector('.atlas-grid');
host.addEventListener('mouseenter',()=>{paused=true;schedule()});host.addEventListener('mouseleave',()=>{paused=false;const ic=btns[cur].querySelector('i');ic.style.animation='none';ic.offsetWidth;ic.style.animation='';schedule()});
new IntersectionObserver(es=>{const was=visible;visible=es[0].isIntersecting;if(visible&&!was)show(cur);else if(!visible)schedule()},{threshold:.35}).observe(host);
function tipAt(p,e){const v=views[cur],k=p.dataset.k;const r=fin.getBoundingClientRect();
  let val=v.hk?(HK[k]||'Ei vielä kärkihanketta'):v.f(V[k][v.i]);
  tip.innerHTML='<b>'+N[k]+'</b>'+val;tip.hidden=false;tip.style.left=(e.clientX-r.left)+'px';tip.style.top=(e.clientY-r.top)+'px'}
paths.forEach(p=>{p.addEventListener('mousemove',e=>tipAt(p,e));p.addEventListener('mouseleave',()=>tip.hidden=true);p.addEventListener('click',e=>{tipAt(p,e)})});
fin.querySelectorAll('title').forEach(t=>t.remove());
show(0);
})();
// Contour field (järvimaisema) on canvas
const cv=document.getElementById('field'),cx=cv.getContext('2d');let W,H,DPR,t=0;
function rs(){DPR=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*DPR;cv.height=H*DPR;cx.setTransform(DPR,0,0,DPR,0,0)}
addEventListener('resize',rs);rs();
function n(x,y,z){return Math.sin(x*1.7+z)*Math.cos(y*1.3-z*.7)+Math.sin(x*.6-y*.9+z*.5)*.8+Math.cos(x*2.3+y*1.9-z*.3)*.35}
function draw(){cx.clearRect(0,0,W,H);const rows=34,step=Math.max(10,W/120);
  for(let i=0;i<rows;i++){const base=H*.18+i*(H*.85/rows);cx.beginPath();
    for(let x=-20;x<=W+20;x+=step){const nx=x/W*3,ny=i/rows*3;const y=base+n(nx,ny,t)*22*(0.4+i/rows);x<0?cx.moveTo(x,y):cx.lineTo(x,y)}
    const a=.05+.13*(i/rows);cx.strokeStyle=i%7===3?`rgba(159,209,181,${a+.08})`:`rgba(160,200,220,${a})`;cx.lineWidth=i%7===3?1.2:.8;cx.stroke()}
  t+=.0035;if(!reduce)requestAnimationFrame(draw)}
draw();

// ===== Etusivu 2027: lukupolku, kärkihankkeet, aikajana ja aineistohaku =====
(function(){
const $=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)];
document.documentElement.classList.add('js');
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;

// Lukemisen edistyminen ja aktiivinen osio valikossa
const bar=$('#readBar');
const spy=$$('nav [data-spy]').map(a=>[a,document.querySelector(a.getAttribute('href'))]).filter(x=>x[1]);
let ticking=false;
function onScroll(){ticking=false;
  const h=document.documentElement.scrollHeight-innerHeight;if(bar)bar.style.setProperty('--p',h>0?Math.min(1,scrollY/h):0);
  let cur=null;for(const [a,s] of spy){if(s.getBoundingClientRect().top<innerHeight*.35)cur=a}
  spy.forEach(([a])=>{a.classList.toggle('on',a===cur);if(a===cur)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(onScroll)}},{passive:true});onScroll();

// Kokonaisuus: askeleet ja sivupolku
const steps=$$('.step'),rail=$$('.story-rail a');
if(steps.length){
  const seen=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('seen');seen.unobserve(e.target)}}),{threshold:.25});
  steps.forEach(s=>seen.observe(s));
  const act=new IntersectionObserver(es=>{es.forEach(e=>{if(!e.isIntersecting)return;const i=steps.indexOf(e.target);
    steps.forEach((s,j)=>s.classList.toggle('on',j===i));
    rail.forEach((a,j)=>{a.classList.toggle('on',j===i);a.classList.toggle('done',j<i);if(j===i)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current')});
  })},{rootMargin:'-45% 0px -45% 0px'});
  steps.forEach(s=>act.observe(s));
}

// Kärkihankkeet: välilehdet (ilman JS:ää kaikki näkyvät allekkain)
const tl=$('.ptabs');
if(tl){
  const tabs=$$('[role=tab]',tl),panels=tabs.map(t=>document.getElementById(t.getAttribute('aria-controls')));
  tl.hidden=false;$('.ppanels').classList.add('tabs-on');
  function sel(i,focus,anim){tabs.forEach((t,j)=>{const on=j===i;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;panels[j].hidden=!on;if(on&&anim&&!RM){panels[j].classList.remove('enter');void panels[j].offsetWidth;panels[j].classList.add('enter')}});if(focus)tabs[i].focus()}
  tabs.forEach((t,i)=>{t.addEventListener('click',()=>sel(i,false,true));t.addEventListener('keydown',e=>{const k=e.key;let n=null;if(k==='ArrowRight')n=(i+1)%tabs.length;else if(k==='ArrowLeft')n=(i+tabs.length-1)%tabs.length;else if(k==='Home')n=0;else if(k==='End')n=tabs.length-1;if(n!==null){e.preventDefault();sel(n,true,true)}})});
  const fromHash=()=>{const i=panels.findIndex(p=>'#'+p.id===location.hash);if(i>=0){sel(i,false,false);}};
  sel(0,false,false);fromHash();addEventListener('hashchange',fromHash);
}

// Aikajana: luvut laskevat näkyviin
const fmt=n=>n.toLocaleString('fi-FI').replace(/\u00a0/g,'\u2009');
const counters=$$('[data-count]');
if(counters.length&&!RM){
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;io.unobserve(e.target);const el=e.target,to=+el.dataset.count,t0=performance.now(),D=1400;
    (function f(t){const p=Math.min(1,(t-t0)/D),v=Math.round(to*(1-Math.pow(1-p,3)));el.textContent=fmt(v).replace('\u2009',' ');if(p<1)requestAnimationFrame(f)})(t0)}),{threshold:.6});
  counters.forEach(c=>io.observe(c));
}

// Aineistohaku: hakemisto on HTML:ssä, haku lukee sen
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const idx=[];const seenHref=new Set();
$$('.dir-item').forEach(a=>{const g=a.closest('.dir-group');idx.push({a,href:a.getAttribute('href'),title:$('b',a).textContent,desc:$('span',a).textContent,group:$('h3',g).textContent,text:norm(a.textContent+' '+(a.dataset.k||'')+' '+$('h3',g).textContent)});seenHref.add(a.getAttribute('href'))});
$$('.psections ol a').forEach(a=>{const h=a.getAttribute('href');if(seenHref.has(h))return;seenHref.add(h);const p=a.closest('.ppanel'),name=$('h3',p).textContent,t=a.textContent.replace(/^\d+/,'').trim();idx.push({href:h,title:name+': '+t,desc:'Konseptin osio '+$('i',a).textContent+' · '+$('small',p).textContent,group:'Kärkihankkeen osio',text:norm(name+' '+t+' '+$('small',p).textContent)})});
function search(q){const w=norm(q).split(/\s+/).filter(Boolean);if(!w.length)return [];return idx.map(it=>{let s=0;for(const x of w){const i=it.text.indexOf(x);if(i<0)return null;s+=(norm(it.title).includes(x)?3:1)}return [s,it]}).filter(Boolean).sort((a,b)=>b[0]-a[0]).map(x=>x[1])}
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// Hero: pikahaku
const hi=$('#heroFind'),hl=$('#heroHits');
if(hi&&hl){
  let res=[],act=-1;
  function render(){const q=hi.value.trim();if(!q){hl.hidden=true;hi.setAttribute('aria-expanded','false');return}
    res=search(q).slice(0,7);act=res.length?0:-1;
    hl.innerHTML=res.length?res.map((r,i)=>'<li role="option" id="hh'+i+'" aria-selected="'+(i===act)+'"><a href="'+esc(r.href)+'"><small>'+esc(r.group)+'</small><b>'+esc(r.title)+'</b><span>'+esc(r.desc)+'</span></a></li>').join(''):'<li class="none" role="option" aria-disabled="true">Ei osumia. <a href="#aineistot">Selaa kaikkia aineistoja</a></li>';
    hl.hidden=false;hi.setAttribute('aria-expanded','true');hi.setAttribute('aria-activedescendant',act>=0?'hh'+act:'')}
  function move(d){if(!res.length)return;act=(act+d+res.length)%res.length;$$('[role=option]',hl).forEach((o,i)=>o.setAttribute('aria-selected',i===act));hi.setAttribute('aria-activedescendant','hh'+act);$('#hh'+act)?.scrollIntoView({block:'nearest'})}
  hi.addEventListener('input',render);hi.addEventListener('focus',render);
  hi.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();move(1)}else if(e.key==='ArrowUp'){e.preventDefault();move(-1)}else if(e.key==='Enter'){if(act>=0&&res[act]){e.preventDefault();location.href=res[act].href}else{e.preventDefault();const d=$('#dirFind');d.value=hi.value;d.dispatchEvent(new Event('input'));$('#aineistot').scrollIntoView({behavior:RM?'auto':'smooth'})}}else if(e.key==='Escape'){hi.value='';render()}});
  document.addEventListener('click',e=>{if(!e.target.closest('.finder')){hl.hidden=true;hi.setAttribute('aria-expanded','false')}});
}

// Hakemisto: rajaus hakusanalla ja aiheella
const di=$('#dirFind'),chips=$('.dir-chips'),cnt=$('#dirCount'),empty=$('.dir-empty');
if(di){
  chips.hidden=false;let grp='';
  const items=$$('.dir-item');items.forEach(a=>{a.dataset.t=$('b',a).textContent;a.dataset.d=$('span',a).textContent});
  function mark(s,w){let out=esc(s);for(const x of w){if(!x)continue;out=out.replace(new RegExp('('+x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','ig'),'<mark>$1</mark>')}return out}
  function apply(){const q=di.value.trim(),w=norm(q).split(/\s+/).filter(Boolean),raw=q.split(/\s+/).filter(Boolean);let n=0;
    $$('.dir-group').forEach(g=>{let gn=0;const okG=!grp||g.dataset.group===grp;
      $$('.dir-item',g).forEach(a=>{const t=norm(a.textContent+' '+(a.dataset.k||'')+' '+$('h3',g).textContent);const ok=okG&&w.every(x=>t.includes(x));a.parentElement.hidden=!ok;if(ok){gn++;$('b',a).innerHTML=mark(a.dataset.t,raw);$('span',a).innerHTML=mark(a.dataset.d,raw)}});
      g.hidden=!gn;n+=gn});
    empty.hidden=n>0;cnt.textContent=(q||grp)?(n?n+' aineisto'+(n===1?'':'a'):''):items.length+' aineistoa';}
  di.addEventListener('input',apply);
  $$('button',chips).forEach(b=>b.addEventListener('click',()=>{grp=b.dataset.g;$$('button',chips).forEach(x=>x.setAttribute('aria-pressed',x===b));apply()}));
  $$('[data-try]',empty).forEach(b=>b.addEventListener('click',()=>{di.value=b.dataset.try;grp='';$$('button',chips).forEach(x=>x.setAttribute('aria-pressed',x.dataset.g===''));apply();di.focus()}));
  $$('a[href="#aineistot"]').forEach(a=>a.addEventListener('click',()=>setTimeout(()=>di.focus({preventScroll:true}),RM?0:500)));
  apply();
}
})();
