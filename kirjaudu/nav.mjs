// The public navigation reflects the Auth session; it does not grant data access.
export function bindAuthNav(link, auth, doc=document, win=window){
  let signedIn=false, signingOut=false, generation=0;
  function show(active){
    signedIn=active;
    for(const item of doc.querySelectorAll('[data-auth-only]'))item.hidden=!active;
    link.textContent=active?'Kirjaudu ulos':'Kirjaudu';
    link.title=active?'Kirjaudu ulos työtilasta':'Kirjaudu työtilaan';
  }
  async function refresh(){
    if(signingOut)return;
    const request=++generation;
    try{
      const {data,error}=await auth.getSession({fetchOptions:{headers:{'X-Force-Fetch':'true'}}});
      if(error)throw error;
      if(request===generation&&!signingOut)show(Boolean(data?.user&&data?.session));
    }catch{if(request===generation&&!signingOut)show(false);}
  }
  link.addEventListener('click',async event=>{
    if(!signedIn)return;
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    if(signingOut)return;
    signingOut=true;generation++;link.textContent='Kirjaudutaan ulos…';link.setAttribute('aria-busy','true');
    try{
      const {error}=await auth.signOut();if(error)throw error;
      show(false);
    }catch{show(true);link.textContent='Yritä uudelleen';link.title='Uloskirjautuminen ei onnistunut.';}
    finally{signingOut=false;link.removeAttribute('aria-busy');}
  });
  win.addEventListener('pageshow',event=>{if(event.persisted)refresh();});
  doc.addEventListener('visibilitychange',()=>{if(doc.visibilityState==='visible')refresh();});
  refresh();
  return {refresh};
}
