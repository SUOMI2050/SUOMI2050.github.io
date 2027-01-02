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
