import { neon } from '@neondatabase/serverless';
import { handleAuthProxyRequest } from '@neon/auth/server';
import { verifyWebhook } from '../lib/webhook.mjs';
import { deliverOnce, sendTestMail } from '../lib/mail.mjs';
import { membership, mayRead, mayWrite, listDrafts, createDraft, listMembers, changeRole } from '../lib/workspace.mjs';
const json=(value,status=200,headers={})=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const authPaths=new Map([['get-session','GET'],['email-otp/send-verification-otp','POST'],['sign-in/email-otp','POST'],['sign-out','POST']]);
async function boundedBody(request,max){
  const reader=request.body?.getReader();if(!reader)return Buffer.alloc(0);const chunks=[];let total=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>max){await reader.cancel();throw Error('Too large');}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}
  return Buffer.concat(chunks);
}
function copySessionCookies(response,result){for(const cookie of response.headers.getSetCookie())result.headers.append('Set-Cookie',cookie);return result;}
export function createHandler({env=process.env,makeSQL=neon,proxy=handleAuthProxyRequest,verifyEvent=verifyWebhook,deliver=deliverOnce,testMail=sendTestMail}={}){
  const database=()=>makeSQL(env.DATABASE_URL,{fetchOptions:{signal:AbortSignal.timeout(6000)}});
  function authProxy(request,path){
    if(!env.NEON_AUTH_BASE_URL||!env.NEON_AUTH_COOKIE_SECRET||env.NEON_AUTH_COOKIE_SECRET.length<32)throw Error('Auth not configured');
    return proxy({request,path,baseUrl:env.NEON_AUTH_BASE_URL,cookieSecret:env.NEON_AUTH_COOKIE_SECRET,sameSite:'lax',sessionDataTtl:60});
  }
  return async request=>{
    const url=new URL(request.url);let path=url.pathname.replace(/^\/api\//,'');if(path==='index')path=url.searchParams.get('route')??'';
    if(path==='health'&&request.method==='GET')return json({service:'SUOMI2050',status:'ok'});
    if(path==='webhooks/neon-auth'&&request.method==='POST'){
      let event;try{const raw=await boundedBody(request,32768);event=await verifyEvent(raw,request.headers,{endpointId:env.NEON_AUTH_ENDPOINT_ID,baseUrl:env.NEON_AUTH_BASE_URL});}catch{return json({error:'Invalid webhook'},401);}
      try{const status=await deliver(database(),event);return status==='pending'?json({error:'Delivery processing'},503):json({ok:true});}catch{return json({error:'Delivery unavailable'},503);}
    }
    if(!env.APP_ORIGIN)return json({error:'Service not configured'},503);
    // Same-origin only. The browser never receives database or SMTP credentials.
    if(request.headers.has('origin')&&request.headers.get('origin')!==env.APP_ORIGIN)return json({error:'Invalid origin'},403);
    if(request.method!=='GET'&&request.headers.get('origin')!==env.APP_ORIGIN)return json({error:'Invalid origin'},403);
    try{
      const headers=new Headers(request.headers);if(!headers.has('origin'))headers.set('origin',env.APP_ORIGIN);
      if(path.startsWith('auth/')){
        const op=path.slice(5);if(authPaths.get(op)!==request.method)return json({error:'Not found'},404);
        const body=request.method==='POST'?await boundedBody(request,32768):undefined;headers.delete('content-length');
        const result=await authProxy(new Request(request.url,{method:request.method,headers,body}),op);const resultHeaders=new Headers(result.headers);resultHeaders.set('Cache-Control','no-store');return new Response(result.body,{status:result.status,headers:resultHeaders});
      }
      if(!['workspace','drafts','members','members/role','admin/mail-test'].includes(path))return json({error:'Not found'},404);
      const login=await authProxy(new Request(request.url,{method:'GET',headers}),'get-session');
      if(!login.ok)return copySessionCookies(login,json({error:'Authentication unavailable'},503));
      const session=await login.json();if(!session?.session||!session?.user?.id)return copySessionCookies(login,json({error:'Sign in required'},401));
      const member=await membership(database(),session.user,env.SUOMI2050_ADMIN_EMAIL);const reply=(value,status=200)=>copySessionCookies(login,json(value,status));
      if(!member)return reply({error:'Verified email required'},403);
      if(path==='workspace'&&request.method==='GET')return reply({role:member.role,email:member.email});
      if(!mayRead(member))return reply({error:'Influencer or invited expert role required'},403);
      if(path==='drafts'&&request.method==='GET')return reply({drafts:await listDrafts(database())});
      if(path==='drafts'&&request.method==='POST'){
        if(!mayWrite(member))return reply({error:'Writing permission required'},403);
        const body=JSON.parse((await boundedBody(request,220000)).toString('utf8'));const draft=await createDraft(database(),member,body);return draft?reply({draft},201):reply({error:'Invalid draft'},400);
      }
      if(path==='admin/mail-test'&&request.method==='POST'){if(member.role!=='admin')return reply({error:'Administrator required'},403);const claimed=await database()`INSERT INTO suomi2050_private.mail_tests(user_id, sent_at) VALUES (${member.user_id},now()) ON CONFLICT(user_id) DO UPDATE SET sent_at=now() WHERE suomi2050_private.mail_tests.sent_at < now()-interval '10 minutes' RETURNING user_id`;if(!claimed.length)return reply({error:'Try again later'},429);try{await testMail(member.email,env);}catch{return reply({error:'Mail delivery unavailable'},503);}return reply({ok:true});}
      if(path==='members'&&request.method==='GET')return member.role==='admin'?reply({members:await listMembers(database())}):reply({error:'Administrator required'},403);
      if(path==='members/role'&&request.method==='POST'){
        if(member.role!=='admin')return reply({error:'Administrator required'},403);
        const body=JSON.parse((await boundedBody(request,8192)).toString('utf8'));const changed=await changeRole(database(),member,body);return changed?reply({member:changed}):reply({error:'Invalid role change'},400);
      }
      return reply({error:'Not found'},404);
    }catch{return json({error:'Service unavailable'},503);}
  };
}
export default {fetch:createHandler()};
