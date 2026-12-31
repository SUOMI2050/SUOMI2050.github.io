// GitHub-muutospyynnöt hyväksytyistä tekstilohkomuutoksista.
// Lukeminen käyttää julkista repoa; kirjoittaminen vaatii erillisen SUOMI2050_GITHUB_TOKEN-salaisuuden
// (fine-grained token vain tähän repoon: Contents ja Pull requests: Read and write).
import {getBlock,replaceBlock} from './editable.mjs';
export const REPO='SUOMI2050/SUOMI2050.github.io';
const API='https://api.github.com/repos/'+REPO;
const b64=s=>Buffer.from(s,'utf8').toString('base64');
const unb64=s=>Buffer.from(String(s).replace(/\n/g,''),'base64').toString('utf8');
export function createGitHub({token,fetchImpl=fetch,branch='main'}={}){
 const call=async(path,{method='GET',body}={})=>{
  const r=await fetchImpl(API+path,{method,headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'suomi2050-tyotila',...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(8000)});
  const data=r.status===204?null:await r.json().catch(()=>null);
  if(!r.ok){const e=Error('GitHub '+r.status);e.status=r.status;throw e;}
  return data;
 };
 return {
  configured:Boolean(token),
  // Current published source of one page from the main branch.
  async readPage(page){
   if(!token){
    const r=await fetchImpl('https://raw.githubusercontent.com/'+REPO+'/'+branch+'/'+page.split('/').map(encodeURIComponent).join('/'),{headers:{'User-Agent':'suomi2050-tyotila'},signal:AbortSignal.timeout(8000)});
    if(!r.ok){const e=Error('GitHub '+r.status);e.status=r.status;throw e;}
    return {html:await r.text(),sha:null};
   }
   const data=await call('/contents/'+page.split('/').map(encodeURIComponent).join('/')+'?ref='+branch);
   if(data?.type!=='file'||typeof data.content!=='string')throw Error('Not a file');
   return {html:unb64(data.content),sha:data.sha};
  },
  async openPullRequest({id,page,blockId,beforeHtml,afterHtml,title,body}){
   if(!token){const e=Error('Not configured');e.code='not_configured';throw e;}
   const ref=await call('/git/ref/heads/'+branch);
   const {html,sha}=await this.readPage(page);
   const block=getBlock(html,blockId);
   if(!block||block.inner!==beforeHtml){const e=Error('Source changed');e.code='conflict';throw e;}
   const next=replaceBlock(html,blockId,afterHtml);
   const head='muutosehdotus/'+id.slice(0,8);
   try{await call('/git/refs',{method:'POST',body:{ref:'refs/heads/'+head,sha:ref.object.sha}});}catch(e){if(e.status!==422)throw e;const e2=Error('Branch exists');e2.code='conflict';throw e2;}
   await call('/contents/'+page.split('/').map(encodeURIComponent).join('/'),{method:'PUT',body:{message:title+' ('+page+'#'+blockId+')',content:b64(next),sha,branch:head}});
   const pr=await call('/pulls',{method:'POST',body:{title,head,base:branch,body,maintainer_can_modify:true}});
   return {number:pr.number,url:pr.html_url};
  },
  async merged(number){const pr=await call('/pulls/'+Number(number));return pr?.merged===true;}
 };
}
