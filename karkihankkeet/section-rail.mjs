/** The same twelve concept sections for all three projects. */
export const sections = [
  ['lahtotilanne','Alue ja lähtötilanne','M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16'],
  ['strategia','Strateginen tavoite','M12 3a9 9 0 1 0 9 9 M12 7a5 5 0 1 0 5 5 M12 12l9-9 M16 3h5v5'],
  ['omistus','Omistus ja hallintomalli','M3 10l9-6 9 6 M5 10v9 M10 10v9 M14 10v9 M19 10v9 M3 20h18'],
  ['rahoitus','Rahoitus ja investoinnit','M19 6a7 7 0 1 0 0 12 M4 10h12 M4 14h10'],
  ['tuotanto','Tuotanto ja arvoketju','M3 21V10l6 4V8l6 4V3h5v18z M7 18h1 M12 18h1 M17 18h1'],
  ['logistiikka','Logistiikka ja infrastruktuuri','M3 5h12v13H3z M15 10h4l3 4v4h-7 M7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M18 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4'],
  ['tutkimus','Tutkimus ja tuotekehitys','M9 3h6 M10 3v7l-6 9a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-9V3 M7 15h10'],
  ['osaaminen','Koulutus, osaaminen ja työvoima','M3 8l9-5 9 5-9 5z M6 10v6c4 3 8 3 12 0v-6 M21 8v8'],
  ['vienti','Markkinat, vienti ja vienninedistäminen','M12 3a9 9 0 1 0 9 9 9 9 0 0 0-9-9 M3 12h18 M12 3c-6 5-6 13 0 18 M12 3c6 5 6 13 0 18'],
  ['elinvoima','Asuminen ja alueellinen elinvoima','M3 11l9-8 9 8 M5 10v11h14V10 M10 21v-7h4v7'],
  ['vaikutukset','Vaikutukset, kannattavuus ja riskit','M3 3v18h18 M7 16l4-5 4 2 5-7 M16 6h4v4'],
  ['toteutus','Toteutusohjelma ja kumppanit','M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 15l3 3 5-5']
];
const aliases = {
  'etela-savo':'jarvi2050','jarvi-suomi':'jarvi2050',
  'etela-kymenlaakso':'kaakkois2050','kaakkois-suomi':'kaakkois2050',
  'oulu-kemi':'pohjois2050','pohjois-suomi':'pohjois2050'
};
export const projectNames = {jarvi2050:'JÄRVI 2050',kaakkois2050:'KAAKKO 2050',pohjois2050:'POHJOINEN 2050'};
export function projectForPath(path) {
  const match=path.match(/\/karkihankkeet\/(jarvi2050|kaakkois2050|pohjois2050)(?:\/|$)/);
  if(match) return match[1];
  const leaf=path.split('/').pop()?.replace(/(?:-syventava)?\.html$/,'');
  return path.includes('/karkihankkeet/') ? aliases[leaf] : undefined;
}
const englishLabels = ["Regional baseline","Strategic objective","Ownership and governance","Funding and investment","Production and value chain","Logistics and infrastructure","Research and product development","Education, skills and workforce","Markets, exports and promotion","Housing and regional vitality","Impacts, viability and risks","Implementation and partners"];
export function linksFor(project,english=false) {
  return sections.map(([file,label,icon],i)=>({number:String(i+1).padStart(2,'0'),label:english?(project==='jarvi2050'&&i===9?'Housing, tourism and regional vitality':englishLabels[i]):label,icon,file:(project==='jarvi2050'&&file==='elinvoima'?'matkailu':file)+'.html'}));
}
function mount() {
  const project=projectForPath(location.pathname);
  if (!project || document.querySelector('.section-rail')) return;
  const leaf=location.pathname.split('/').pop();
  const current=project==='jarvi2050'&&['asuminen.html','yhteiso.html'].includes(leaf)?'matkailu.html':leaf;
  const english=location.pathname.startsWith('/en/');
  const base=(english?'/en':'')+'/karkihankkeet/'+project+'/';
  const rail=document.createElement('aside');
  rail.className='section-rail';
  rail.setAttribute('aria-label',projectNames[project]+(english?' – sections':' – osiot'));
  const svg=(path)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
  rail.innerHTML='<button class="section-rail-toggle" type="button" aria-expanded="false" aria-controls="section-rail-links" aria-label="'+(english?'Open sections':'Avaa osiot')+'"><span class="section-rail-name">'+projectNames[project]+'</span>'+svg('M8 5h13 M8 12h13 M8 19h13 M3 5h1 M3 12h1 M3 19h1')+'</button><nav id="section-rail-links" aria-label="'+(english?'12 concept sections':'12 valmisteluosiota')+'">'+linksFor(project,english).map(({number,label,icon,file})=>'<a href="'+base+file+'" aria-label="'+number+' '+label+'"'+(file===current?' aria-current="page"':'')+'><span class="section-rail-label">'+number+' '+label+'</span><span class="section-rail-symbol">'+svg(icon)+'<small>'+number+'</small></span></a>').join('')+'</nav>';
  const toggle=rail.querySelector('button');
  let pinned=false, hovering=false, keyboard=false;
  const expanded=()=>pinned||hovering||keyboard;
  function sync(){
    const open=expanded();
    rail.classList.toggle('is-open',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',english?(open?'Close sections':'Open sections'):(open?'Sulje osiot':'Avaa osiot'));
  }
  function close(){pinned=hovering=keyboard=false;sync();}
  toggle.addEventListener('click',()=>{if(expanded())close();else{pinned=true;sync();}});
  rail.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovering=true;sync();}});
  rail.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hovering=false;sync();}});
  rail.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible')){keyboard=true;sync();}});
  rail.addEventListener('focusout',e=>{if(!rail.contains(e.relatedTarget)){keyboard=false;sync();}});
  rail.querySelector('nav').addEventListener('click',e=>{
    if (!expanded() && matchMedia('(any-pointer: coarse)').matches && e.target.closest('a')){
      e.preventDefault();pinned=true;sync();
    }
  });
  document.addEventListener('pointerdown',e=>{if(!rail.contains(e.target))close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&expanded()){close();if(rail.contains(document.activeElement)){toggle.focus();keyboard=false;sync();}}});
  document.body.append(rail);
  document.body.classList.add('has-section-rail');
}
if(typeof document!=='undefined')mount();
