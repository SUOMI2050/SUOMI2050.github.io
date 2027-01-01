import {mountScenarioPanels,clearScenarioPanels} from '../tyotila/scenario-panels.mjs';
import {getPreview,setPreview,previewControl} from "./preview.mjs";
// The public navigation reflects the Auth session; it does not grant data access.
let editor=null;
export function bindAuthNav(link, auth, doc=document, win=window){
  let signedIn=false, signingOut=false, generation=0, adminId=null, mode="admin", effectiveRole=null, workspaceURL=null,activeUser=null;
  function show(active){
    signedIn=active;
    if(active&&effectiveRole)mountScenarioPanels(effectiveRole,{call:async(path,{body}={})=>{if(!workspaceURL||!effectiveRole||!activeUser)throw Error();const session=await auth.getSession();if(session.data?.user?.id!==activeUser){clearScenarioPanels();throw Error();}const {data,error}=await auth.token();if(error||!data?.token)throw Error();const res=await fetch(new URL(path,workspaceURL),{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+data.token,...(body===undefined?{}:{'Content-Type':'application/json'}),...(adminId&&mode!=='admin'?{'X-Suomi2050-Preview':mode}:{})},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});if(!res.ok)throw Error();return res.json();},preview:!!adminId&&mode!=='admin'});else clearScenarioPanels();
    for(const item of doc.querySelectorAll('[data-auth-only]'))item.hidden=!active;
    // Julkinen kutsu osallistua näkyy vain kirjautumattomille.
    for(const item of doc.querySelectorAll('[data-guest-only]'))item.hidden=active;
    // WYSIWYG-ehdotustila vaikuttajille ja asiantuntijoille sekä ylläpidon tallentamattomaan esikatseluun.
    if(active&&['influencer','expert'].includes(effectiveRole)&&workspaceURL&&doc.querySelector?.('[data-edit]')){
      const owner=activeUser,role=effectiveRole,preview=!!adminId;
      editor??=import(new URL('muokkaus.js?v=3',import.meta.url).href);
      editor.then(m=>{if(signedIn&&activeUser===owner&&effectiveRole===role&&!!adminId===preview)m.mountEditor({workspace:workspaceURL,preview,token:async()=>{const s=await auth.getSession();if(s.data?.user?.id!==owner)throw Error();const {data,error}=await auth.token();if(error||!data?.token)throw Error();return data.token;}});}).catch(()=>{});
    }else editor?.then(m=>m.unmountEditor()).catch(()=>{});
    link.textContent=active?'Kirjaudu ulos':'Kirjaudu';
    link.title=active?'Kirjaudu ulos työtilasta':'Kirjaudu työtilaan';
  }
  async function refresh(){
    if(signingOut)return;
    const request=++generation;
    try{
      const {data,error}=await auth.getSession({fetchOptions:{headers:{'X-Force-Fetch':'true'}}});
      if(error)throw error;
      if(request!==generation||signingOut)return;
      const active=Boolean(data?.user&&data?.session);
      const nextUser=active?data.user.id:null;if(nextUser!==activeUser)clearScenarioPanels();activeUser=nextUser;
      adminId=null;mode='admin';effectiveRole=null;doc.getElementById('admin-preview-control')?.remove();
      if(active){
        try{
          const config=await fetch('/tyotila/config.json',{cache:'no-store'}).then(r=>r.json());
          const {data:token,error:tokenError}=await auth.token();
          const target=new URL('/api/workspace',config.workspace);
          if(tokenError||!token?.token||target.protocol!=='https:'||!target.hostname.endsWith('.neon.tech'))throw Error();
          const response=await fetch(target,{headers:{Authorization:'Bearer '+token.token},cache:'no-store'});
          const member=response.ok?await response.json():null;
          if(request!==generation||signingOut)return;
          workspaceURL=target.origin;effectiveRole=member?.role??null;
          if(member?.role==='admin'){adminId=data.user.id;mode=getPreview(adminId,win);effectiveRole=mode;link.after(previewControl(adminId,mode,doc,win));}
        }catch{}
      }
      if(request===generation&&!signingOut)show(active&&mode!=='anonymous');
    }catch{if(request===generation&&!signingOut){adminId=null;mode='admin';effectiveRole=null;doc.getElementById('admin-preview-control')?.remove();show(false);}}
  }
  link.addEventListener('click',async event=>{
    if(!signedIn)return;
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    if(signingOut)return;
    if(adminId&&mode!=='admin'){setPreview(adminId,'anonymous',win);return;}
    signingOut=true;generation++;link.textContent='Kirjaudutaan ulos…';link.setAttribute('aria-busy','true');
    try{
      const {error}=await auth.signOut();if(error)throw error;
      adminId=null;mode='admin';effectiveRole=null;doc.getElementById('admin-preview-control')?.remove();show(false);
    }catch{show(true);link.textContent='Yritä uudelleen';link.title='Uloskirjautuminen ei onnistunut.';}
    finally{signingOut=false;link.removeAttribute('aria-busy');}
  });
  win.addEventListener('pageshow',event=>{if(event.persisted)refresh();});
  doc.addEventListener('visibilitychange',()=>{if(doc.visibilityState==='visible')refresh();});
  win.addEventListener('storage',event=>{if(event.key?.startsWith('suomi2050.preview.'))refresh();});
  refresh();
  return {refresh};
}
