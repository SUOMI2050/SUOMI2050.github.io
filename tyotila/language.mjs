import english from './language-en.json' with {type:'json'};

export function resolveLanguage({search='',stored='',referrer='',origin='https://suomi2050.fi'}={}){
 const choice=new URLSearchParams(search).get('lang');
 if(choice==='fi'||choice==='en')return choice;
 try{const source=new URL(referrer);if(source.origin===origin&&source.pathname.startsWith('/en/'))return 'en';}catch{}
 return stored==='en'?'en':'fi';
}
const win=typeof window==='undefined'?null:window;
let stored='';
try{stored=win?.localStorage.getItem('suomi2050.workspace.language')||'';}catch{}
export const locale=resolveLanguage({search:win?.location.search,stored,referrer:win?.document.referrer,origin:win?.location.origin});
export const t=(value,lang=locale)=>lang==='en'&&Object.hasOwn(english,value)?english[value]:value;

// Only run on authored interface markup, never on a container containing user content.
export function translateStatic(root,lang=locale){
 if(lang!=='en')return;
 const doc=root.ownerDocument||root;
 const walker=doc.createTreeWalker(root,4);
 while(walker.nextNode()){
  const n=walker.currentNode;
  if(n.parentElement?.closest('script,style'))continue;
  const raw=n.nodeValue,trimmed=raw.trim();
  if(trimmed&&Object.hasOwn(english,trimmed))n.nodeValue=raw.replace(trimmed,t(trimmed,lang));
 }
 const elements=[...(root.matches?.('[title],[aria-label],[placeholder]')?[root]:[]),...root.querySelectorAll('[title],[aria-label],[placeholder]')];
 for(const el of elements)for(const attr of ['title','aria-label','placeholder'])if(el.hasAttribute(attr))el.setAttribute(attr,t(el.getAttribute(attr),lang));
}
export function initWorkspaceLanguage(doc=document,win=window){
 try{win.localStorage.setItem('suomi2050.workspace.language',locale);}catch{}
 doc.documentElement.lang=locale;
 translateStatic(doc);
 for(const link of doc.querySelectorAll('[data-workspace-lang]')){
  const url=new URL(win.location.href);url.searchParams.set('lang',link.dataset.workspaceLang);link.href=url.href;
  if(link.dataset.workspaceLang===locale)link.setAttribute('aria-current','page');
 }
 if(locale==='en'){
  for(const a of doc.querySelectorAll('a[href]')){
   const u=new URL(a.href);
   if(u.hostname==='suomi2050.fi'&&u.pathname==='/')a.href='https://suomi2050.fi/en/';
   if(u.pathname==='/karkihankkeet/jarvi2050/')a.href='https://suomi2050.fi/en/karkihankkeet/jarvi2050/';
  }
 }
}
