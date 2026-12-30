import {S3Client,PutObjectCommand,GetObjectCommand,DeleteObjectCommand} from '@aws-sdk/client-s3';
import {randomUUID} from 'node:crypto';
let client;
const bucket='aineistot';
function s3(){return client??=new S3Client({forcePathStyle:true});}
export async function uploadFile(sql,member,bytes,title){
 if(typeof title!=='string'||!title.trim()||title.length>160||bytes.length<5||bytes.length>10*1024*1024||bytes.subarray(0,5).toString()!=='%PDF-')return null;
 const id=randomUUID(),key='private/'+id+'.pdf';
 await s3().send(new PutObjectCommand({Bucket:bucket,Key:key,Body:bytes,ContentType:'application/pdf'}));
 try{const [file]=await sql`INSERT INTO suomi2050_private.files(id,object_key,title,uploaded_by,size_bytes) VALUES (${id}::uuid,${key},${title.trim()},${member.user_id},${bytes.length}) RETURNING id,title,size_bytes,created_at`;return file;}
 catch(error){await s3().send(new DeleteObjectCommand({Bucket:bucket,Key:key})).catch(()=>{});throw error;}
}
export async function getFile(sql,id){
 const [file]=await sql`SELECT object_key FROM suomi2050_private.files WHERE id=${id}::uuid`;if(!file)return null;
 const result=await s3().send(new GetObjectCommand({Bucket:bucket,Key:file.object_key}));
 return result.Body.transformToWebStream();
}
