import {Pool} from 'pg';
import {attachDatabasePool} from '@neon/functions';
import {createRemoteJWKSet,jwtVerify} from 'jose';
let pool, keys, jwksUrl;
export function getSQL(){
 if(!pool){
  if(!process.env.DATABASE_URL) throw Error('Database unavailable');
  pool=new Pool({connectionString:process.env.DATABASE_URL.replace('sslmode=require','sslmode=verify-full'),max:5,connectionTimeoutMillis:5000,statement_timeout:8000});
  attachDatabasePool(pool);
 }
 return async(strings,...values)=>(await pool.query(strings.reduce((s,t,i)=>s+t+(i<values.length?'$'+(i+1):''),''),values)).rows;
}
export async function identity(request,sql,env=process.env){
 const token=request.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9._-]{1,8192})$/i)?.[1];
 if(!token||!env.NEON_AUTH_BASE_URL||!env.NEON_AUTH_JWKS_URL) return null;
 try{
  if(jwksUrl!==env.NEON_AUTH_JWKS_URL){keys=createRemoteJWKSet(new URL(env.NEON_AUTH_JWKS_URL),{timeoutDuration:3000});jwksUrl=env.NEON_AUTH_JWKS_URL;}
  const {payload}=await jwtVerify(token,keys,{issuer:new URL(env.NEON_AUTH_BASE_URL).origin,algorithms:['EdDSA'],requiredClaims:['sub','exp']});
  if(typeof payload.sub!=='string'||!/^[a-f0-9-]{36}$/i.test(payload.sub))return null;
  const [user]=await sql`SELECT id::text AS id,email,"emailVerified" FROM neon_auth."user" WHERE id=${payload.sub}::uuid AND banned IS NOT TRUE`;
  return user?.emailVerified===true?user:null;
 }catch{return null;}
}
const origins=new Set(['https://suomi2050.fi','https://tyotila.suomi2050.fi']);
export const originAllowed=request=>!request.headers.has('origin')||origins.has(request.headers.get('origin'));
// Access is gated by tokens even for requests without an Origin header.
export function headers(request){
 const h=new Headers({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'});
 if(origins.has(request.headers.get('origin')))h.set('Access-Control-Allow-Origin',request.headers.get('origin'));
 return h;
}
export function json(request,value,status=200){return Response.json(value,{status,headers:headers(request)});}
export function preflight(request){
 const h=headers(request);h.set('Access-Control-Allow-Methods','GET,POST,OPTIONS');h.set('Access-Control-Allow-Headers','Authorization,Content-Type,X-Suomi2050-Preview');h.set('Access-Control-Max-Age','600');return new Response(null,{status:204,headers:h});
}
export async function readBody(request,max){
 const reader=request.body?.getReader();if(!reader)return Buffer.alloc(0);const chunks=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>max){await reader.cancel();throw Error('Too large')}chunks.push(Buffer.from(value));}}finally{reader.releaseLock()}
 return Buffer.concat(chunks);
}
export const readJSON=async(req,max=220000)=>JSON.parse((await readBody(req,max)).toString('utf8'));
export const isUUID=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
