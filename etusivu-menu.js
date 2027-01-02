/* Native disclosure: usable without JavaScript, with outside-click and Escape support. */
(() => {
  const menu=document.getElementById('home-menu');
  if(!menu)return;
  const toggle=menu.querySelector('summary');
  function close(restoreFocus=false){
    if(!menu.open)return;
    menu.open=false;
    if(restoreFocus)toggle.focus();
  }
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&menu.open){event.preventDefault();close(true)}
  });
  document.addEventListener('click',event=>{
    if(menu.open&&!menu.contains(event.target))close(menu.contains(document.activeElement));
  });
  menu.addEventListener('click',event=>{
    const link=event.target.closest('a[href^="#"]:not(#auth-nav)');
    if(link)close(true);
  });
})();
/* Persist explicit language selections without redirecting deep links. */
if(typeof location!=='undefined'&&typeof document.querySelectorAll==='function'){
  const key='suomi2050.language';
  const switches=document.querySelectorAll('.language-switch a[data-language]');
  switches.forEach(link=>link.addEventListener('click',()=>{
    try{localStorage.setItem(key,link.dataset.language)}catch{}
  }));
  try{
    if(location.pathname==='/'&&!location.hash&&!location.search&&localStorage.getItem(key)==='en'&&(!document.referrer||new URL(document.referrer).origin!==location.origin))location.replace('/en/');
  }catch{}
}
