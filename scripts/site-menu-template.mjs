// Wrap only the original primary navigation, not document or section navigation.
export function addSiteMenu(html,prefix=''){
 if(html.includes('class="site-menu-toggle"'))return html;
 const body=html.match(/<body\b[^>]*>/i);
 if(!body)throw Error('Missing body');
 const start=body.index+body[0].length;
 const original=html.slice(start).match(/<(nav|header)\b[^>]*>[\s\S]*?<\/\1>/i);
 if(!original)throw Error('Missing primary navigation');
 let nav=original[0];
 nav=nav.replace(/<details id="home-menu"[^>]*>\s*<summary[\s\S]*?<\/summary>\s*<div id="home-menu-content"[^>]*>/,'').replace(/<\/div>\s*<\/details>\s*(?=<\/div><\/nav>)/,'');
 const menu='<details id="home-menu" class="site-menu"><summary class="site-menu-toggle" aria-label="Päävalikko" aria-controls="home-menu-content"><span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span></summary><div id="home-menu-content" class="site-menu-panel">'+nav+'</div></details>';
 const at=start+original.index;
 return (html.slice(0,at)+menu+html.slice(at+original[0].length))
   .replace(/<script defer src="etusivu-menu\.js\?v=1"><\/script>/,'')
   .replace(/<body\b([^>]*)>/i,(_,attrs)=>'<body'+(/\bclass="/.test(attrs)?attrs.replace(/\bclass="/,'class="site-menu-page '):attrs+' class="site-menu-page"')+'>')
   .replace(/<\/head>/i,'<link rel="stylesheet" href="'+prefix+'site-menu.css?v=1"><script defer src="'+prefix+'etusivu-menu.js?v=2"></script></head>')
   .replaceAll('section-rail.css?v=1','section-rail.css?v=2');
}
