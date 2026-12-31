// Muokattavat tekstilohkot. Sama moduuli toimii selaimessa ja palvelimella ilman DOM:ia.
// Lohko on julkisen sivun kappale, otsikko tai listan kohta, jolla on pysyvä data-edit-tunniste.
// Luvut, kaaviot, kartat, taulukot ja lähdeluettelot eivät saa tunnistetta, ja lukujen muutos estetään.
export const BLOCK_TAGS=new Set(['p','h1','h2','h3','h4','li']);
export const INLINE_TAGS=new Set(['a','strong','em','b','i','br']);
const VOID=new Set(['area','base','br','col','embed','hr','img','input','link','meta','source','track','wbr']);
const RAW=new Set(['script','style','textarea','title','noscript','template']);
const IMPLICIT_P=new Set(['address','article','aside','blockquote','details','div','dl','fieldset','figcaption','figure','footer','form','h1','h2','h3','h4','h5','h6','header','hr','main','nav','ol','p','pre','section','table','ul']);
export const LOCKED_TAGS=new Set(['nav','footer','figure','table','svg','form','button','label','select','canvas','script','style','noscript','template','iframe','video','audio','pre','code']);
export const LOCKED_CLASSES=['sources','source','map-source','lahteet','lahde'];
export const MAX_BLOCK_HTML=6000;
export const EDITABLE_PAGE=/^(index\.html|karkihankkeet\/(?:[a-z0-9-]+\/)*[a-z0-9][a-z0-9.-]*\.html)$/;
export const BLOCK_ID=/^e[a-z0-9]{6,10}$/;
const TAG=/<!--[\s\S]*?-->|<![^>]*>|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
export function attr(raw,name){const m=String(raw??'').match(new RegExp('(?:^|\\s)'+name+'\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))','i'));return m?(m[1]??m[2]??m[3]??''):null;}
export function hasAttr(raw,name){return new RegExp('(?:^|\\s)'+name+'(?:\\s*=|\\s|$)','i').test(String(raw??'').replace(/\/$/,''));}
// Tokenize tags; contents of script/style etc. are skipped as raw text.
export function* tags(html){
 TAG.lastIndex=0;let m;
 while((m=TAG.exec(html))){
  if(m[0].startsWith('<!'))continue;
  if(m[1]){yield {type:'close',name:m[1].toLowerCase(),start:m.index,end:TAG.lastIndex};continue;}
  const name=m[2].toLowerCase(),raw=m[3]??'';
  yield {type:'open',name,attrs:raw,start:m.index,end:TAG.lastIndex,selfClosing:/\/\s*$/.test(raw)||VOID.has(name)};
  if(RAW.has(name)){const close=html.toLowerCase().indexOf('</'+name,TAG.lastIndex);if(close<0)return;TAG.lastIndex=close;}
 }
}
// Walk elements and report each element with its location, ancestors and whether it closed explicitly.
export function elements(html){
 const out=[],stack=[];
 const finish=(node,closeStart,closeEnd,explicit)=>{node.innerEnd=closeStart;node.end=closeEnd;node.closed=explicit;out.push(node);};
 for(const t of tags(html)){
  if(t.type==='open'){
   if(IMPLICIT_P.has(t.name)&&stack.length&&stack[stack.length-1].name==='p'){const p=stack.pop();finish(p,t.start,t.start,false);}
   if(t.name==='li'){const i=stack.map(s=>s.name).lastIndexOf('li'),list=Math.max(stack.map(s=>s.name).lastIndexOf('ul'),stack.map(s=>s.name).lastIndexOf('ol'));if(i>list&&i>=0){while(stack.length>i){const n=stack.pop();finish(n,t.start,t.start,false);}}}
   const node={name:t.name,attrs:t.attrs,start:t.start,innerStart:t.end,ancestors:stack.map(s=>({name:s.name,attrs:s.attrs}))};
   if(t.selfClosing){node.innerEnd=t.end;node.end=t.end;node.closed=true;out.push(node);}else stack.push(node);
  }else{
   const i=stack.map(s=>s.name).lastIndexOf(t.name);if(i<0)continue;
   while(stack.length>i+1){const n=stack.pop();finish(n,t.start,t.start,false);}
   finish(stack.pop(),t.start,t.end,true);
  }
 }
 while(stack.length)finish(stack.pop(),html.length,html.length,false);
 return out.sort((a,b)=>a.start-b.start);
}
export function findBlocks(html){
 return elements(html).filter(e=>BLOCK_TAGS.has(e.name)&&attr(e.attrs,'data-edit')!==null).map(e=>({id:attr(e.attrs,'data-edit'),name:e.name,start:e.start,innerStart:e.innerStart,innerEnd:e.innerEnd,end:e.end,closed:e.closed,inner:html.slice(e.innerStart,e.innerEnd)}));
}
export function getBlock(html,id){const all=findBlocks(html).filter(b=>b.id===id);return all.length===1&&all[0].closed?all[0]:null;}
export function replaceBlock(html,id,inner){const b=getBlock(html,id);if(!b)return null;return html.slice(0,b.innerStart)+inner+html.slice(b.innerEnd);}
const NAMED={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0',ndash:'–',mdash:'—',hellip:'…',shy:'',auml:'ä',ouml:'ö',aring:'å',Auml:'Ä',Ouml:'Ö',Aring:'Å',euro:'€',rarr:'→',larr:'←',middot:'·',times:'×',minus:'−',laquo:'«',raquo:'»',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“',bull:'•',deg:'°',sup2:'²',sup3:'³',frac12:'½'};
export function decode(s){return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi,(m,e)=>{if(e[0]==='#'){const n=e[1].toLowerCase()==='x'?parseInt(e.slice(2),16):parseInt(e.slice(1),10);return Number.isFinite(n)&&n>0&&n<0x110000?String.fromCodePoint(n):m;}return NAMED[e]??m;});}
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const escAttr=s=>esc(s).replace(/"/g,'&quot;');
export function safeHref(h){
 const v=decode(String(h??'')).trim();
 if(!v||v.length>500||/[\s"'<>`\\]/.test(v)||/[\u0000-\u001f]/.test(v))return null;
 if(/^[a-z][a-z0-9+.-]*:/i.test(v)&&!/^(https?:|mailto:)/i.test(v))return null;
 if(v.startsWith('//'))return null;
 return v;
}
// Restricted inline HTML: strong, em, a[href], br. Everything else is reduced to its text.
// Links that already existed in the original keep their original attributes (class, target, rel).
export function sanitizeInline(input,{original=''}={}){
 const html=String(input??'').replace(/<(script|style|textarea|title|noscript|template|svg)\b[\s\S]*?<\/\1\s*>/gi,'').replace(/<!--[\s\S]*?-->/g,'');const keep=new Map();
 for(const t of tags(String(original))){if(t.type==='open'&&t.name==='a'){const h=safeHref(attr(t.attrs,'href'));if(h&&!keep.has(h))keep.set(h,String(original).slice(t.start,t.end));}}
 let out='',text='',last=0;const stack=[];
 const addText=s=>{const d=decode(s).replace(/[\u00a0\s]+/g,' ');if(!d)return;out+=esc(d);text+=d;};
 for(const t of tags(html)){
  addText(html.slice(last,t.start));last=t.end;
  let name=t.name==='b'?'strong':t.name==='i'?'em':t.name;
  if(['div','p','li'].includes(name)){if(t.type==='open'&&out&&!/<br>\s*$/.test(out)){out+='<br>';text+=' ';}continue;}
  if(!['a','strong','em','br'].includes(name))continue;
  if(name==='br'){if(t.type==='open'){out+='<br>';text+=' ';}continue;}
  if(t.type==='open'){
   if(name==='a'){
    const h=safeHref(attr(t.attrs,'href'));if(!h||stack.includes('a')){stack.push('skip');continue;}
    out+=keep.get(h)??'<a href="'+escAttr(h)+'">';stack.push('a');
   }else{out+='<'+name+'>';stack.push(name);}
  }else{
   const i=stack.lastIndexOf(name==='a'?'a':name),skip=name==='a'?stack.lastIndexOf('skip'):-1;
   if(skip>i){stack.splice(skip,1);continue;}
   if(i<0)continue;
   while(stack.length>i){const n=stack.pop();if(n!=='skip')out+='</'+n+'>';}
  }
 }
 addText(html.slice(last));
 while(stack.length){const n=stack.pop();if(n!=='skip')out+='</'+n+'>';}
 out=out.replace(/(<br>\s*)+$/,'').replace(/^\s+|\s+$/g,'').replace(/<(strong|em)><\/\1>/g,'');
 return {html:out,text:text.replace(/\s+/g,' ').trim()};
}
// Preserve sequence, separators, signs, ranges and common financial/physical units.
export const numbersOf=text=>(String(text).match(/[+−-]?[ \u00a0\u202f]*\d+(?:(?:[.,]\d+)|(?:[ \u00a0\u202f]\d{3}(?!\d)))*(?:[ \u00a0\u202f]*(?:milj\.|mrd\.|tuhat(?:ta)?\b|(?:[kMGT]€|€|%|‰|EUR\b|euro(?:a|n|ja)?\b|(?:[kMGT]?Wh|[kMGT]?W|kg|km|cm|mm|ha|m²|m³|m2|m3|tonnia|tonni|litraa|litra)(?![\p{L}\d]))))?/gu)??[]).map(n=>n.replace(/\s+/g,'').replace(/−/g,'-'));
export function sameBaseline(a,b){return typeof a==='string'&&a.length<=MAX_BLOCK_HTML*4&&sanitizeInline(a).html===sanitizeInline(b).html;}
export function sameNumbers(a,b){const x=numbersOf(a),y=numbersOf(b);return x.length===y.length&&x.every((v,i)=>v===y[i]);}
export function linksOf(html){const out=[];for(const t of tags(String(html)))if(t.type==='open'&&t.name==='a'){const h=safeHref(attr(t.attrs,'href'));if(h)out.push(h);}return out;}
// Word-level diff for review. Returns [{type:'same'|'del'|'ins', text}].
export function wordDiff(a,b){
 const A=String(a).split(/(\s+)/).filter(Boolean),B=String(b).split(/(\s+)/).filter(Boolean);
 if(A.length*B.length>2500000)return [{type:'del',text:String(a)},{type:'ins',text:String(b)}];
 const n=A.length,m=B.length,L=Array.from({length:n+1},()=>new Uint16Array(m+1));
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=A[i]===B[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
 const out=[];const push=(type,text)=>{const p=out[out.length-1];if(p&&p.type===type)p.text+=text;else out.push({type,text});};
 let i=0,j=0;while(i<n&&j<m){if(A[i]===B[j]){push('same',A[i]);i++;j++;}else if(L[i+1][j]>=L[i][j+1])push('del',A[i++]);else push('ins',B[j++]);}
 while(i<n)push('del',A[i++]);while(j<m)push('ins',B[j++]);
 return out;
}
// Validate a proposed block change against the published source block.
export function checkChange(beforeRaw,afterInput){
 if(typeof afterInput!=='string'||afterInput.length>MAX_BLOCK_HTML*2)return {error:'Invalid text'};
 const before=sanitizeInline(beforeRaw,{original:beforeRaw}),after=sanitizeInline(afterInput,{original:beforeRaw});
 if(!after.text)return {error:'Empty text'};
 if(after.html.length>MAX_BLOCK_HTML)return {error:'Text too long'};
 if(after.html===before.html)return {error:'No change'};
 if(!sameNumbers(before.text,after.text))return {error:'Numbers locked',locked:true};
 return {before,after};
}
export function pagePath(pathname){let p=decodeURIComponent(String(pathname||'/')).replace(/^\/+/,'');if(!p||p.endsWith('/'))p+='index.html';return EDITABLE_PAGE.test(p)&&!p.includes('..')?p:null;}
