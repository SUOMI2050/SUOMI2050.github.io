// Both public search views use the same static material index.
export const normalizeSearch = value => String(value ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export function makeEntry(entry) {
  return {...entry, text:normalizeSearch([entry.title,entry.desc,entry.group,entry.keywords].join(' ')), titleKey:normalizeSearch(entry.title)};
}
export function searchEntries(entries, query='', group='') {
  const words=normalizeSearch(query).trim().split(/\s+/).filter(Boolean);
  return entries.filter(e=>(!group||e.groupId===group)&&words.every(w=>e.text.includes(w)))
    .map((e,i)=>({e,i,score:words.reduce((n,w)=>n+(e.titleKey.includes(w)?3:1),0)}))
    .sort((a,b)=>b.score-a.score||a.i-b.i).map(x=>x.e);
}
if(typeof document!=='undefined'){
  const en=document.documentElement.lang==='en';
  const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
  const entries=$$('.dir-item').map(a=>{
    const g=a.closest('.dir-group');
    return makeEntry({a,href:a.getAttribute('href'),title:$('b',a).textContent,desc:$('span',a).textContent,
      group:$('h3',g).textContent,groupId:g.dataset.group,keywords:a.dataset.k||''});
  });
  const hi=$('#heroFind'),hl=$('#heroHits'),all=$('#heroAll'),di=$('#dirFind'),chips=$('.dir-chips'),cnt=$('#dirCount'),empty=$('.dir-empty');
  let group='',filtered=false,res=[],act=-1,open=false;
  const detailStates=new Map();
  function setGroup(g){group=g;$$('button',chips).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.g===g)))}
  function apply(){
    const active=!!(di.value.trim()||group);
    const matches=new Set(searchEntries(entries,di.value,group).map(e=>e.a));
    for(const g of $$('.dir-group')){
      const links=$$('.dir-item',g);let count=0;
      for(const a of links){const ok=matches.has(a);a.parentElement.hidden=!ok;if(ok)count++}
      g.hidden=!count;
      const d=$('details',g);
      if(d){
        if(active&&!filtered)detailStates.set(d,d.open);
        if(active&&count)d.open=true;
        else if(!active&&filtered)d.open=detailStates.get(d)??false;
      }
    }
    if(!active&&filtered)detailStates.clear();
    filtered=active;empty.hidden=matches.size!==0;
    cnt.textContent=en?matches.size+' result'+(matches.size===1?'':'s'):matches.size+' aineisto'+(matches.size===1?'':'a');
  }
  function close(){open=false;res=[];act=-1;hl.hidden=true;all.hidden=true;hi.setAttribute('aria-expanded','false');hi.removeAttribute('aria-activedescendant')}
  function transfer(){
    const q=hi.value;close();di.value=q;setGroup('');apply();
    $('#aineistot').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
    di.focus({preventScroll:true});
  }
  function select(index){
    act=index;
    $$('[role=option]',hl).forEach((el,i)=>el.setAttribute('aria-selected',String(index===i)));
    if(index>=0){hi.setAttribute('aria-activedescendant','hh'+index);const el=$('#hh'+index);if(el){const top=el.offsetTop; if(top<hl.scrollTop)hl.scrollTop=top;else if(top+el.offsetHeight>hl.scrollTop+hl.clientHeight)hl.scrollTop=top+el.offsetHeight-hl.clientHeight}}
    else hi.removeAttribute('aria-activedescendant');
  }
  function render(){
    const q=hi.value.trim();
    if(!q){close();return}
    const matches=searchEntries(entries,q);res=matches.slice(0,7);hl.replaceChildren();
    for(const [i,r] of res.entries()){
      const li=document.createElement('li');li.id='hh'+i;li.setAttribute('role','option');
      const a=document.createElement('a');a.href=r.href;a.tabIndex=-1;
      for(const [tag,value] of [['small',r.group],['b',r.title],['span',r.desc]]){const el=document.createElement(tag);el.textContent=value;a.append(el)}
      li.append(a);hl.append(li);
    }
    if(!res.length){const li=document.createElement('li');li.className='none';li.setAttribute('role','option');li.setAttribute('aria-disabled','true');li.textContent=en?'No results.':'Ei osumia.';hl.append(li)}
    all.textContent=matches.length?(en?'Show all results (':'Näytä kaikki osumat (')+matches.length+')':en?'Open material directory':'Avaa aineistohakemisto';
    open=true;hl.hidden=false;all.hidden=false;hi.setAttribute('aria-expanded','true');select(-1);
  }
  if(di&&chips&&cnt&&empty){
    chips.hidden=false;di.addEventListener('input',apply);
    $$('button',chips).forEach(b=>b.addEventListener('click',()=>{setGroup(b.dataset.g);apply()}));
    $$('[data-try]',empty).forEach(b=>b.addEventListener('click',()=>{di.value=b.dataset.try;setGroup('');apply();di.focus()}));
    apply();
  }
  if(hi&&hl&&all&&di){
    hi.addEventListener('input',render);hi.addEventListener('focus',render);
    all.addEventListener('click',transfer);
    hi.addEventListener('keydown',e=>{
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        if(!open)render();if(!res.length)return;e.preventDefault();
        select(act<0?(e.key==='ArrowDown'?0:res.length-1):(act+(e.key==='ArrowDown'?1:-1)+res.length)%res.length);
      }else if(e.key==='Enter'){e.preventDefault();if(open&&act>=0&&res[act])location.href=res[act].href;else transfer()}
      else if(e.key==='Escape'){e.preventDefault();close()}
    });
    document.addEventListener('click',e=>{if(!e.target.closest('.finder'))close()});
    $('.finder').addEventListener('focusout',e=>{if(e.relatedTarget&&!$('.finder').contains(e.relatedTarget))close()});
  }
}
