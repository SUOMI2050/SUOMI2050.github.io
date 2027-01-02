export const pageCount=(count,size=3)=>Math.max(1,Math.ceil(count/size));
export const pageFor=(index,size=3)=>Math.max(0,Math.floor(index/size));
export const isOnPage=(index,page,size=3)=>pageFor(index,size)===page;

if(typeof document!=='undefined'){
  const root=document.querySelector('.project-switcher');
  if(root){
    const cards=[...root.querySelectorAll('.ptabs [role=tab]')];
    const panels=[document.getElementById('hanke-aloitus'),...cards.map(t=>document.getElementById(t.getAttribute('aria-controls')))];
    const pager=root.querySelector('.project-pager'),prev=pager.querySelector('[data-page-prev]'),next=pager.querySelector('[data-page-next]'),count=pager.querySelector('[data-page-count]');
    const total=pageCount(cards.length),rm=matchMedia('(prefers-reduced-motion:reduce)');
    let page=0,selected=0;
    function render(){
      cards.forEach((card,i)=>card.hidden=!isOnPage(i,page));
      prev.disabled=page===0;next.disabled=page===total-1;pager.hidden=total===1;
      count.textContent=(page+1)+' / '+total;
      panels.forEach((panel,i)=>panel.hidden=i!==selected);
      cards.forEach((tab,i)=>{
        const on=i+1===selected;tab.setAttribute('aria-selected',String(on));tab.tabIndex=on||(!selected&&i===page*3)?0:-1;
      });
    }
    function select(i,focus=false,animate=true){
      selected=i;page=i>0?pageFor(i-1):0;render();
      if(i!==0)document.dispatchEvent(new Event('projectchange'));
      if(animate&&i>0&&!rm.matches){panels[i].classList.remove('enter');void panels[i].offsetWidth;panels[i].classList.add('enter')}
      if(focus&&i>0)cards[i-1].focus();
    }
    function flip(delta){
      const target=page+delta;if(target<0||target>=total)return;
      page=target;
      if(selected)select(page*3+1);else render();
    }
    cards.forEach((tab,index)=>{
      const i=index+1;
      tab.addEventListener('click',()=>select(i));
      tab.addEventListener('keydown',e=>{
        let n=null;if(e.key==='ArrowRight')n=i===cards.length?1:i+1;else if(e.key==='ArrowLeft')n=i===1?cards.length:i-1;else if(e.key==='Home')n=1;else if(e.key==='End')n=cards.length;
        if(n!==null){e.preventDefault();select(n,true)}
      });
    });
    prev.addEventListener('click',()=>flip(-1));next.addEventListener('click',()=>flip(1));
    function fromHash(){const i=panels.findIndex(p=>'#'+p.id===location.hash);if(i>=0){select(i,false,false);requestAnimationFrame(()=>panels[i].scrollIntoView({block:'start'}))}}
    root.hidden=false;document.querySelector('.ppanels').classList.add('tabs-on');
    select(0,false,false);fromHash();addEventListener('hashchange',fromHash);
  }
}
