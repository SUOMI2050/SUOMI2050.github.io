export const pageCount=(count,size=3)=>Math.max(1,Math.ceil(count/size));
export const pageFor=(index,size=3)=>Math.max(0,Math.floor(index/size));
export const isOnPage=(index,page,size=3)=>pageFor(index,size)===page;

if(typeof document!=='undefined'){
  const root=document.querySelector('.project-switcher');
  if(root){
    const cards=[...root.querySelectorAll('.ptabs [role=tab]')], home=root.querySelector('#tab-aloitus');
    const tabs=[home,...cards],panels=tabs.map(t=>document.getElementById(t.getAttribute('aria-controls')));
    const pager=root.querySelector('.project-pager'),prev=pager.querySelector('[data-page-prev]'),next=pager.querySelector('[data-page-next]'),count=pager.querySelector('[data-page-count]');
    const total=pageCount(cards.length),rm=matchMedia('(prefers-reduced-motion:reduce)');
    let page=0,selected=0;
    function render(){
      cards.forEach((card,i)=>card.hidden=!isOnPage(i,page));
      prev.disabled=page===0;next.disabled=page===total-1;pager.hidden=total===1;
      count.textContent=(page+1)+' / '+total;
      tabs.forEach((tab,i)=>{
        const on=i===selected;tab.setAttribute('aria-selected',String(on));tab.tabIndex=on?0:-1;panels[i].hidden=!on;
      });
    }
    function select(i,focus=false,animate=true){
      selected=i;if(i>0)page=pageFor(i-1);render();
      if(i!==0)document.dispatchEvent(new Event('projectchange'));
      if(animate&&i>0&&!rm.matches){panels[i].classList.remove('enter');void panels[i].offsetWidth;panels[i].classList.add('enter')}
      if(focus)tabs[i].focus();
    }
    function flip(delta){
      const target=page+delta;if(target<0||target>=total)return;
      page=target;
      if(selected)select(page*3+1);else render();
    }
    tabs.forEach((tab,i)=>{
      tab.addEventListener('click',()=>select(i));
      tab.addEventListener('keydown',e=>{
        let n=null;if(e.key==='ArrowRight')n=(i+1)%tabs.length;else if(e.key==='ArrowLeft')n=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=tabs.length-1;
        if(n!==null){e.preventDefault();select(n,true)}
      });
    });
    prev.addEventListener('click',()=>flip(-1));next.addEventListener('click',()=>flip(1));
    function fromHash(){const i=panels.findIndex(p=>'#'+p.id===location.hash);if(i>=0){select(i,false,false);requestAnimationFrame(()=>panels[i].scrollIntoView({block:'start'}))}}
    root.hidden=false;document.querySelector('.ppanels').classList.add('tabs-on');
    select(0,false,false);fromHash();addEventListener('hashchange',fromHash);
  }
}
