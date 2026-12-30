import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const repo="https://github.com/SUOMI2050/SUOMI2050.github.io";
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function shell(title,body,depth=0){const up=depth? "../":"";return `<!doctype html>
<html lang="fi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#07131f"><title>${esc(title)} – SUOMI 2050</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,300;9..144,500&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="${up}tyyli.css"></head><body><a class="skip" href="#main">Siirry sisältöön</a><nav aria-label="Päävalikko"><div class="wrap"><a class="brand" href="${up}../index.html"><i></i>SUOMI 2050</a><div class="links"><a href="${up}index.html">Valmistelupöytä</a><a href="${up}tutkimus.html">Tutkimus</a><a href="${up}osallistujat.html">Osaamisverkosto</a><a href="${up}osallistu.html">Osallistu</a></div></div></nav><main class="wrap" id="main">${body}</main><footer><div class="wrap">SUOMI 2050 · Valmistelualusta 0.1 · <a href="${up}perustamiskirja.html">Perustamiskirja 0.4</a> · <a href="${up}kehityspolku.html">Kehityspolku</a> · <a href="${up}periaatteet.html">Keskustelun periaatteet</a> · <a href="${up}paatosloki.html">Valmisteluloki</a> · <a href="https://github.com/SUOMI2050/SUOMI2050.github.io">GitHub</a></div></footer></body></html>\n`}
function intro(label,title,desc){return `<p class="eyebrow">${esc(label)}</p><h1>${esc(title)}</h1><p class="lede">${esc(desc)}</p>`;}
function notice(s){return `<div class="notice">${esc(s)}</div>`;}
function btn(href,label,primary=false){return `<a class="btn${primary?" primary":""}" href="${esc(href)}">${esc(label)}</a>`;}
function card(title,desc,href,label="Avaa"){return `<article class="card"><h3>${esc(title)}</h3><p>${esc(desc)}</p>${href?`<a href="${esc(href)}">${esc(label)} →</a>`:""}</article>`;}

function inline(s){return esc(s).replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>").replace(/\*([^*]+)\*/g,"<em>$1</em>").replace(/\[([^\]]+)\]\(([^)]+)\)/g,(m,t,h)=>`<a href="${h}">${t}</a>`).replace(/ {2}$/,"<br>");}
function mdToHtml(src){const L=src.replace(/\r/g,"").split("\n");let out=[],i=0;
  while(i<L.length){const l=L[i];
    if(!l.trim()){i++;continue}
    if(/^---+$/.test(l.trim())){out.push("<hr>");i++;continue}
    let m=l.match(/^(#{1,4}) (.*)/);if(m){out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`);i++;continue}
    if(l.startsWith("|")){const rows=[];while(i<L.length&&L[i].startsWith("|")){rows.push(L[i]);i++}
      const cells=r=>r.trim().replace(/^\||\|$/g,"").split("|").map(c=>c.trim());
      const head=cells(rows[0]),body=rows.slice(2).map(cells);
      out.push(`<div class="table"><table><thead><tr>${head.map(c=>`<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${body.map(r=>`<tr>${r.map(c=>`<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);continue}
    if(/^(\s*)([-*]|\d+\.) /.test(l)){const ordered=/^\d+\./.test(l.trim());let items=[];
      while(i<L.length&&/^(\s*)([-*]|\d+\.) /.test(L[i])){const ind=L[i].match(/^\s*/)[0].length;const txt=L[i].replace(/^\s*([-*]|\d+\.) /,"");
        if(ind>0&&items.length){(items[items.length-1].sub??=[]).push(txt)}else items.push({txt,sub:null,ord:/^\s*\d+\./.test(L[i])});i++}
      const tag=ordered?"ol":"ul";
      out.push(`<${tag}>${items.map(it=>`<li>${inline(it.txt)}${it.sub?`<ol>${it.sub.map(x=>`<li>${inline(x)}</li>`).join("")}</ol>`:""}</li>`).join("")}</${tag}>`);continue}
    let para=[];while(i<L.length&&L[i].trim()&&!/^(#|\||---|\s*([-*]|\d+\.) )/.test(L[i])){para.push(L[i]);i++}
    out.push(`<p>${para.map(inline).join(" ").replace(/<br> /g,"<br>")}</p>`);}
  return out.join("\n");}
function docPage(file,eyebrow,note,ghPath){const html=mdToHtml(fs.readFileSync(path.join(root,file),"utf8"));
  return shell(html.match(/<h1>(.*?)<\/h1>/)?.[1].replace(/<[^>]+>/g,"")||eyebrow,`<p class="eyebrow">${esc(eyebrow)}</p>${note?notice(note):""}<div class="prose doc">${html}</div><div class="row">${btn(repo+"/blob/main/"+ghPath,"Muutoshistoria GitHubissa")}${btn("osallistu.html","Kommentoi",true)}</div>`);}
function renderPack(p){return shell(p.name,intro("Valmisteluluonnos · "+p.name,p.title,p.problem)+`<div class="row">${btn(p.vote||p.source+"#aanesta","Äänestä ja keskustele – ei tunnusta",true)}${btn(repo+"/issues/new?template=ehdotus.yml","Ehdota täydennystä (GitHub)")}${btn(p.source,"TTT:n hankeaineisto")}</div><h2>Työpaketit</h2><p class="small">Valmistelukysymys · tarvittava tieto · mahdollinen osaaminen · valmistelun tuotos · ehdollinen etenemiskriteeri.</p>`+p.items.map(x=>`<article class="card work" id="${esc(x[0])}"><span class="tag">${esc(x[0])} · Avoin tutkimuskysymys</span><h2>${esc(x[1])}</h2><p>${esc(x[2])}</p><div class="facts">${[["Tietotarve",x[3]],["Mahdolliset osaamistahot",x[4]],["Valmistelun tuotos",x[5]],["Edellytys mahdolliselle toteutukselle",x[6]]].map(([a,b])=>`<div><b>${esc(a)}</b><p>${esc(b)}</p></div>`).join("")}</div><a href="${esc(repo+"/issues/new?template=ehdotus.yml&title="+encodeURIComponent("["+x[0]+"] "))}">Täydennä työpakettia GitHubissa →</a></article>`).join("")+`<p class="small">Työpaketteja voi täydentää tai ehdottaa poistettavaksi.</p>`,1);}
function renderIndex(packs){return shell("Valmistelupöytä",intro("Valmistelualusta 0.1","Yhteinen valmistelupöytä","Tutkimushavainnoista vaihtoehtoihin ja yhteisiin hankesuunnitelmiin. Tutustu alustaviin työpaketteihin ja tuo mukaan oma osaamisesi.")+notice("Avoin alkuversio: kaikki 16 työpakettia ovat valmisteltavina, ja niitä voi täydentää, haastaa tai ehdottaa poistettavaksi.")+`<div class="row">${btn("osallistu.html","Osallistu valmisteluun",true)}${btn("tutkimus.html","Tutkimusohjelma")}</div><h2>Kärkihankkeet ja yhteinen toimintaympäristö</h2><div class="grid">${packs.map(p=>`<article class="card index-card" style="--pack:${esc(p.color)}"><span class="tag">${p.items.length} työpakettia</span><h3>${esc(p.name)}</h3><p>${esc(p.title)}</p><p>${esc(p.problem)}</p><a href="karkihankkeet/${p.id}.html">Avaa valmistelunäkymä →</a></article>`).join("")}</div><h2>Yhteisen työn aineistot</h2><div class="grid">${card("Perustamiskirja 0.4","Päätöksenteko, ensimmäisen vuoden tavoitteet ja riippumaton arviointi. Luonnos kommentoitavaksi.","perustamiskirja.html")}${card("Tutkimusohjelma","Tutkimuskysymykset, aineistot, vertailuasetelmat ja vaikutusten arviointi.","tutkimus.html")}${card("Osaamisverkosto","Tarvittavat osaamisalueet, osallistujien roolit ja vahvistamisen periaatteet.","osallistujat.html")}${card("Osallistumisohje","Kansalaiselle, asiantuntijalle tai organisaatiolle. Ei ohjelmointitaitoja.","osallistu.html")}${card("Kehityspolku","Valmistelusta kumppanuuksiin ja erillisiin toteutuspäätöksiin.","kehityspolku.html")}${card("Valmisteluloki","Ehdotukset, muutokset ja ratkaisujen perustelut.","paatosloki.html")}</div>`);}
const {packs}=JSON.parse(fs.readFileSync(path.join(root,'valmistelu/data/tyopaketit.json'),'utf8'));
fs.mkdirSync(path.join(root,'valmistelu/karkihankkeet'),{recursive:true});
fs.writeFileSync(path.join(root,'valmistelu/index.html'),renderIndex(packs));
for(const p of packs)fs.writeFileSync(path.join(root,'valmistelu/karkihankkeet',p.id+'.html'),renderPack(p));
fs.writeFileSync(path.join(root,'valmistelu/perustamiskirja.html'),docPage('perustamiskirja.md','Luonnos kommentoitavaksi','','perustamiskirja.md'));
fs.writeFileSync(path.join(root,'valmistelu/kehityspolku.html'),docPage('ROADMAP.md','Kehityspolku','', 'ROADMAP.md'));
fs.writeFileSync(path.join(root,'valmistelu/periaatteet.html'),docPage('CODE_OF_CONDUCT.md','Keskustelun periaatteet','', 'CODE_OF_CONDUCT.md'));
