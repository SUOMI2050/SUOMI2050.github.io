import {createServer} from 'node:http';
import workspace from './tyotila.mjs';
import mail from './kirjautumisposti.mjs';
const port=Number(process.env.PORT??8788);
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  const isMail=path.startsWith('/mail/'),targetPath=isMail?req.url.slice(5):req.url;
  const h=new Headers();for(const [k,v] of Object.entries(req.headers))if(v!==undefined&&!['host','transfer-encoding','connection','content-length'].includes(k))h.set(k,Array.isArray(v)?v.join(', '):v);
  const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>11*1024*1024)throw Error('Request too large');chunks.push(chunk);}
  const request=new Request('http://127.0.0.1:'+port+targetPath,{method:req.method,headers:h,body:['GET','HEAD'].includes(req.method)?undefined:Buffer.concat(chunks)});
  const response=await (isMail?mail:workspace).fetch(request);
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch{res.writeHead(503).end('Unavailable');}
});
server.listen(port,'127.0.0.1',()=>console.log('Local Neon function adapter: http://127.0.0.1:'+port));
