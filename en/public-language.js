// The shared Auth bundle updates its navigation asynchronously. Localise only
// the displayed labels; never modify authentication or authorisation state.
(() => {
  const link=document.getElementById('auth-nav');
  if(!link)return;
  const labels=new Map([
    ['Kirjaudu','Sign in'],['Kirjaudu ulos','Sign out'],
    ['Kirjaudutaan ulos…','Signing out…'],['Yritä uudelleen','Try again'],
    ['Kirjaudu ulos työtilasta','Sign out of the workspace'],
    ['Kirjaudu työtilaan','Sign in to the workspace'],
    ['Uloskirjautuminen ei onnistunut.','Sign-out failed.']
  ]);
  const translate=()=>{
    if(labels.has(link.textContent))link.textContent=labels.get(link.textContent);
    if(labels.has(link.title))link.title=labels.get(link.title);
  };
  translate();
  new MutationObserver(translate).observe(link,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['title']});
})();
