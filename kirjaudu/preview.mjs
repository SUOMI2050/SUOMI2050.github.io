// The preference is not a credential. Only a server-confirmed admin may use it.
export const previewLabels={anonymous:'Kirjautumaton',member:'Kirjautunut',influencer:'Vaikuttaja',expert:'Asiantuntija tai päättäjä',admin:'Ylläpitäjä'};
const key=id=>'suomi2050.preview.'+id;
export function getPreview(id,win=window){
 try{const mode=win.localStorage.getItem(key(id));return Object.hasOwn(previewLabels,mode)?mode:'admin';}catch{return 'admin';}
}
export function setPreview(id,mode,win=window){
 if(!Object.hasOwn(previewLabels,mode))return;
 try{win.localStorage.setItem(key(id),mode);}catch{return;}
 win.location.reload();
}
export function previewControl(id,mode,doc=document,win=window){
 const bar=doc.createElement('label');bar.id='admin-preview-control';
 bar.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:.45rem;padding:.45rem .7rem;border:1px solid #c2cfc6;border-radius:.5rem;background:#f4f7ed;color:#173b30;font:600 .85rem/1.5 system-ui;max-width:100%;';
 const name=doc.createElement('span');name.textContent='Ylläpitäjän näkymä';
 const select=doc.createElement('select');select.setAttribute('aria-label','Esikatsele käyttäjän roolia');select.style.cssText='font:inherit;color:#173b30;background:white;border:1px solid #81978a;border-radius:.3rem;padding:.3rem;max-width:100%;margin:0;width:auto';
 for(const [role,label] of Object.entries(previewLabels)){const option=doc.createElement('option');option.value=role;option.textContent=label;option.selected=role===mode;select.append(option);}
 select.addEventListener('change',()=>setPreview(id,select.value,win));
 bar.append(name,select);
 if(mode!=='admin'){const badge=doc.createElement('span');badge.textContent='Esikatselu · vain luku';bar.append(badge);}
 return bar;
}
