import { createPublicKey, verify } from 'node:crypto';
const PREFIX='neon-better-auth-';
const B64=/^[A-Za-z0-9_-]+$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let cached=null, refreshed=0;
export async function fetchKeys(baseUrl,kid){
  if(!baseUrl)throw Error('Missing Auth configuration');
  if(cached?.baseUrl===baseUrl && Date.now()-refreshed<300000 && cached.keys.some(k=>k.kid===kid)) return cached.keys;
  if(cached?.baseUrl===baseUrl && Date.now()-refreshed<10000) return cached.keys;
  const response=await fetch(baseUrl.replace(/\/$/,'')+'/.well-known/jwks.json',{signal:AbortSignal.timeout(2500),redirect:'error'});
  if(!response.ok)throw Error('JWKS unavailable');
  const {keys}=await response.json();if(!Array.isArray(keys))throw Error('Invalid JWKS');
  cached={baseUrl,keys};refreshed=Date.now();return keys;
}
export async function verifyWebhook(raw,headers,{endpointId,baseUrl,getKeys=fetchKeys,now=Date.now()}={}){
  const signature=headers.get(PREFIX+'signature'),kid=headers.get(PREFIX+'signature-kid'),timestamp=headers.get(PREFIX+'timestamp'),eventId=headers.get(PREFIX+'event-id'),eventType=headers.get(PREFIX+'event-type');
  if(!signature||!kid||!timestamp||!eventId||!eventType||!endpointId||!UUID.test(eventId)||!/^\d{13}$/.test(timestamp)||Math.abs(now-Number(timestamp))>300000)throw Error('Invalid webhook headers');
  const parts=signature.split('.'); if(parts.length!==3||parts[1]!==''||!B64.test(parts[0])||!B64.test(parts[2]))throw Error('Invalid JWS');
  const protectedHeader=JSON.parse(Buffer.from(parts[0],'base64url').toString('utf8'));
  if(protectedHeader.alg!=='EdDSA'||protectedHeader.kid!==kid||protectedHeader.crit)throw Error('Invalid algorithm');
  const jwk=(await getKeys(baseUrl,kid)).find(k=>k.kid===kid&&k.kty==='OKP'&&k.crv==='Ed25519');if(!jwk)throw Error('Unknown key');
  const payload=Buffer.from(`${timestamp}.${raw.toString('base64url')}`).toString('base64url');
  if(!verify(null,Buffer.from(`${parts[0]}.${payload}`),createPublicKey({key:jwk,format:'jwk'}),Buffer.from(parts[2],'base64url')))throw Error('Invalid signature');
  const event=JSON.parse(raw.toString('utf8'));
  if(event.event_id!==eventId||event.event_type!==eventType||event.context?.endpoint_id!==endpointId)throw Error('Event mismatch');
  if(eventType!=='send.otp')throw Error('Unsupported event');
  const {otp_code:code,otp_type:type,expires_at:expires,delivery_preference:delivery}=event.event_data??{};
  const email=event.user?.email;
  if(typeof email!=='string'||email.length>254||!/^[^\s@<>\r\n]+@[^\s@<>\r\n]+\.[^\s@<>\r\n]+$/.test(email)||typeof code!=='string'||!/^\d{6}$/.test(code)||!['sign-in','email-verification','forget-password','change-email'].includes(type)||delivery==='sms'||!Number.isFinite(Date.parse(expires))||Date.parse(expires)<=now)throw Error('Invalid OTP event');
  return {eventId,email,code,type,expires};
}
