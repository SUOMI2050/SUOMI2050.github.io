const message=document.getElementById('published-message');
try{
 const config=await fetch('../../tyotila/config.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()});
 const res=await fetch(new URL('/api/public/published-preparation',config.workspace),{signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error();
 const {sections}=await res.json();if(!Array.isArray(sections))throw Error();
 for(const row of sections){
  const list=document.getElementById(row.project)?.querySelector('.published-list');
  if(!list||typeof row.published_summary!=='string'||!row.published_summary)continue;
  const title=document.createElement('h3'),p=document.createElement('p');
  title.textContent=row.title;p.textContent=row.published_summary;p.className='published-summary';list.append(title,p);
 }
}catch{message.textContent='Julkaistuja yhteenvetoja ei saatu ladattua.';}
