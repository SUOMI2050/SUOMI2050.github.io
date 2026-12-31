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
  // One pull request for one or many approved block changes. Changes on the same page are applied
  // to that page together; any block whose source differs from the approved text aborts the whole request.
  async openPullRequest(input){
   if(!token){const e=Error('Not configured');e.code='not_configured';throw e;}
   const changes=input.changes??[{id:input.id,page:input.page,blockId:input.blockId,beforeHtml:input.beforeHtml,afterHtml:input.afterHtml}];
   const ref=await call('/git/ref/heads/'+branch);
   const pages=new Map();for(const c of changes){if(!pages.has(c.page))pages.set(c.page,[]);pages.get(c.page).push(c);}
   const files=[],conflicts=[];
   for(const [page,list] of pages){
    let {html,sha}=await this.readPage(page);
    for(const c of list){const block=getBlock(html,c.blockId);if(!block||block.inner!==c.beforeHtml){conflicts.push(c.id);continue;}html=replaceBlock(html,c.blockId,c.afterHtml);}
    files.push({page,html,sha,count:list.length});
   }
   if(conflicts.length){const e=Error('Source changed');e.code='conflict';e.ids=conflicts;throw e;}
   const head=(changes.length>1?'muutoserä/':'muutosehdotus/')+String(input.branchId??changes[0].id).slice(0,8);
   try{await call('/git/refs',{method:'POST',body:{ref:'refs/heads/'+head,sha:ref.object.sha}});}catch(e){if(e.status!==422)throw e;const e2=Error('Branch exists');e2.code='conflict';e2.ids=[];throw e2;}
   for(const f of files)await call('/contents/'+f.page.split('/').map(encodeURIComponent).join('/'),{method:'PUT',body:{message:input.title+' ('+f.page+', '+f.count+' lohko'+(f.count>1?'a':'')+')',content:b64(f.html),sha:f.sha,branch:head}});
   const pr=await call('/pulls',{method:'POST',body:{title:input.title,head,base:branch,body:input.body,maintainer_can_modify:true}});
   return {number:pr.number,url:pr.html_url};
  },
  async merged(number){const pr=await call('/pulls/'+Number(number));return pr?.merged===true;}
 };
}
