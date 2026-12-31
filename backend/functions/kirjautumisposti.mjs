import {getSQL,identity,originAllowed,json,preflight,readBody} from './shared.mjs';
import {membership} from '../lib/workspace.mjs';
import {verifyWebhook} from '../lib/webhook.mjs';
import {deliverOnce,sendOtp,sendTestMail} from '../lib/mail.mjs';
export function createMailHandler({env=process.env,makeSQL=getSQL,authenticate=identity,verifyEvent=verifyWebhook,deliver=deliverOnce,send=sendOtp,testMail=sendTestMail}={}){
 return async request=>{
  const path=new URL(request.url).pathname.replace(/\/$/,'');
  const reply=(value,status=200)=>json(request,value,status);
  if(path==='/api/webhooks/neon-auth'&&request.method==='POST'){
   let event;try{
    const baseUrl=env.NEON_AUTH_BASE_URL;const endpointId=new URL(baseUrl).hostname.split('.')[0];
    event=await verifyEvent(await readBody(request,32768),request.headers,{baseUrl,endpointId});
   }catch{return reply({error:'Invalid webhook'},401);}
   try{
    if(env.MAIL_DELIVERY_ENABLED!=='true')return reply({error:'Delivery not enabled'},503);
    const status=await deliver(makeSQL(),event,e=>send(e,env));return status==='pending'?reply({error:'Delivery pending'},503):reply({ok:true});
   }catch{return reply({error:'Delivery unavailable'},503);}
  }
  if(!originAllowed(request))return reply({error:'Invalid origin'},403);
  if(request.method==='OPTIONS')return preflight(request);
  if(request.headers.has('x-suomi2050-preview'))return reply({error:'Preview is read-only'},403);
  if(path==='/api/health'&&request.method==='GET')return reply({service:'kirjautumisposti',status:'ok'});
  if(path==='/api/admin/mail-test'&&request.method==='POST'){
   if(!request.headers.has('authorization'))return reply({error:'Sign in required'},401);
   try{
    const sql=makeSQL(),user=await authenticate(request,sql,env);if(!user)return reply({error:'Sign in required'},401);
    const member=await membership(sql,user,env.SUOMI2050_ADMIN_EMAIL);if(member?.role!=='admin')return reply({error:'Administrator required'},403);
    const claimed=await sql`INSERT INTO suomi2050_private.mail_tests(user_id,sent_at) VALUES (${member.user_id},now()) ON CONFLICT(user_id) DO UPDATE SET sent_at=now() WHERE suomi2050_private.mail_tests.sent_at < now()-interval '10 minutes' RETURNING user_id`;
    if(!claimed.length)return reply({error:'Try again later'},429);
    await testMail(member.email,env);return reply({ok:true});
   }catch{return reply({error:'Mail unavailable'},503);}
  }
  return reply({error:'Not found'},404);
 };
}
export default {fetch:createMailHandler()};
