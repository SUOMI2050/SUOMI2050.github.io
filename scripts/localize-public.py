"""Generate full English pages from the canonical Finnish HTML and reviewed segment translations.
Untranslated text fails generation, never silently falls back to Finnish.
Usage: python scripts/localize-public.py [--check] [--extract PATH]
"""
import argparse, html, json, posixpath, re, hashlib
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, urlunsplit
ROOT=Path(__file__).resolve().parents[1]
TRANSLATIONS=ROOT/'translations'
PAGES={'index.html':'home','karkihankkeet/alueet/index.html':'regions','karkihankkeet/kaakkois2050/index.html':'kaakko','karkihankkeet/jarvi2050/index.html':'jarvi','karkihankkeet/pohjois2050/index.html':'north','karkihankkeet/alueet/kaakkois-suomi.html':'region-kaakko','karkihankkeet/alueet/jarvi-suomi.html':'region-jarvi','karkihankkeet/alueet/pohjois-suomi.html':'region-north'}
# The 12 canonical JÄRVI 2050 concept sections (section 10 uses matkailu.html).
for slug in ('lahtotilanne','strategia','omistus','rahoitus','tuotanto','logistiikka','tutkimus','osaaminen','vienti','matkailu','vaikutukset','toteutus','asuminen','yhteiso'):
 PAGES['karkihankkeet/jarvi2050/'+slug+'.html']='jarvi-'+slug
# The 12 canonical KAAKKO 2050 concept sections.
for slug in ('lahtotilanne','strategia','omistus','rahoitus','tuotanto','logistiikka','tutkimus','osaaminen','vienti','elinvoima','vaikutukset','toteutus'):
 PAGES['karkihankkeet/kaakkois2050/'+slug+'.html']='kaakko-'+slug
# The 12 canonical POHJOINEN 2050 concept sections.
for slug in ('lahtotilanne','strategia','omistus','rahoitus','tuotanto','logistiikka','tutkimus','osaaminen','vienti','elinvoima','vaikutukset','toteutus'):
 PAGES['karkihankkeet/pohjois2050/'+slug+'.html']='north-'+slug
# Full project summaries and common flagship overview.
for slug in ('etela-savo','etela-kymenlaakso','oulu-kemi','index'):
 PAGES['karkihankkeet/'+slug+'.html']='summary-'+slug
ATTRS={'alt','aria-label','placeholder','title','aria-description'}
def clean(s):return s.strip()
class Extract(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True); self.skip=0;self.segments=[]
 def add(self,s):
  if s and clean(s) and clean(s) not in self.segments:self.segments.append(clean(s))
 def handle_starttag(self,t,a):
  if t in ['script','style']:self.skip+=1
  if not self.skip:
   for k,v in a:
    if k in ATTRS or t=='meta' and k=='content' and dict(a).get('name',dict(a).get('property','')) in ['description','og:title','og:description']:self.add(v)
 def handle_startendtag(self,t,a):self.handle_starttag(t,a)
 def handle_endtag(self,t):
  if t in ['script','style']:self.skip-=1
 def handle_data(self,d):
  if not self.skip:self.add(d)
def extract(f):
 p=Extract();p.feed((ROOT/f).read_text());return p.segments
def read_map(name):return json.loads((TRANSLATIONS/(name+'.json')).read_text())
def target_file(f):return 'en/'+f
def has_english(candidate,fragment=''):
 if candidate in PAGES:return True
 dest=ROOT/'en'/candidate
 return dest.is_file() and (not fragment or re.search(r'\bid=["\']'+re.escape(fragment)+r'["\']',dest.read_text()) is not None)
def rewrite_url(u,f,tag,attr,attrs):
 if not u or u.startswith('#'):return u
 if u.startswith('//'):return u
 x=urlsplit(u)
 if x.scheme or x.netloc:return u
 # language links must stay explicit
 if attrs.get('data-language'):return u
 path=x.path
 if not path:return u
 target=posixpath.normpath(path.lstrip('/') if path.startswith('/') else posixpath.join(posixpath.dirname(f),path))
 if target=='.':target=''
 candidate=(target.rstrip('/')+'/index.html').lstrip('/') if (ROOT/target).is_dir() else target
 if tag=='a' and has_english(candidate,x.fragment) and not target.startswith('en/'):
  target='en/'+target
 if path.endswith('/') or (ROOT/target).is_dir():target=target.rstrip('/')+'/'
 rel=posixpath.relpath(target or '.',posixpath.dirname(target_file(f)))
 if target.endswith('/') and not rel.endswith('/'):rel+='/'
 return urlunsplit(('','',rel,x.query,x.fragment))
class Localizer(HTMLParser):
 def __init__(self,f,translations):super().__init__(convert_charrefs=True);self.f=f;self.tr=translations;self.skip=0;self.out=[];self.missing=set()
 def tr_text(self,s):
  x=clean(s)
  if not x:return s
  if x not in self.tr:self.missing.add(x);return s
  return s[:len(s)-len(s.lstrip())]+self.tr[x]+s[len(s.rstrip()):]
 def start(self,t,a,closed=False):
  raw=self.get_starttag_text(); attrs=dict(a)
  if t in ['script','style']:self.skip+=1
  def sub(m):
   k=m.group(1).lower();v=html.unescape(m.group(3)); changed=v
   if k in ATTRS or t=='meta' and k=='content' and attrs.get('name',attrs.get('property','')) in ['description','og:title','og:description']:changed=self.tr_text(v)
   if t=='html' and k=='lang':changed='en'
   if t=='link' and attrs.get('rel')=='canonical' and k=='href':changed='https://suomi2050.fi/'+target_file(self.f).replace('index.html','')
   if t=='meta' and attrs.get('property')=='og:url' and k=='content':changed='https://suomi2050.fi/'+target_file(self.f).replace('index.html','')
   if t=='meta' and attrs.get('property')=='og:locale' and k=='content':changed='en_GB'
   if k in ['src','href'] and not (t=='link' and attrs.get('rel') in ['canonical','alternate']):changed=rewrite_url(v,self.f,t,k,attrs)
   if k=='data-try':changed=self.tr.get(v,v)
   if changed==v:return m.group(0)
   return m.group(1)+'='+m.group(2)+html.escape(changed,quote=True)+m.group(2)
  raw=re.sub(r'([\w:-]+)\s*=\s*(["\'])(.*?)\2',sub,raw,flags=re.S)
  if attrs.get('data-language')=='fi':raw=raw.replace(' aria-current="true"','')
  if attrs.get('data-language')=='en' and 'aria-current' not in attrs:raw=raw[:-1]+' aria-current="true">'
  # Keep the canonical Finnish page as the only editable source.
  raw=re.sub(r'\sdata-edit="[^"]*"','',raw)
  if t=='a' and attrs.get('href') and not attrs.get('data-language'):
   u=attrs['href']; x=urlsplit(u)
   if not x.scheme and not x.netloc and x.path and not u.startswith('#'):
    target=posixpath.normpath(x.path.lstrip('/') if x.path.startswith('/') else posixpath.join(posixpath.dirname(self.f),x.path))
    candidate=(target.rstrip('/')+'/index.html').lstrip('/') if (ROOT/target).is_dir() else target
    if candidate.endswith('.html') and (ROOT/candidate).is_file() and not has_english(candidate,x.fragment) and not target.startswith('en/'):
     raw=raw[:-1]+' hreflang="fi">' if 'hreflang=' not in raw else raw
  self.out.append(raw)
 def handle_starttag(self,t,a):self.start(t,a)
 def handle_startendtag(self,t,a):self.start(t,a,True)
 def handle_endtag(self,t):
  if t in ['script','style']:self.skip-=1
  self.out.append('</'+t+'>')
 def handle_data(self,d):self.out.append(d if self.skip else html.escape(self.tr_text(d),quote=False))
 def handle_comment(self,d):self.out.append('<!--'+d+'-->')
 def handle_decl(self,d):self.out.append('<!'+d+'>')
def render(f,name):
 d=read_map(name);p=Localizer(f,d);p.feed((ROOT/f).read_text())
 if p.missing: raise ValueError(f'{f}: missing {len(p.missing)} segments: '+str(sorted(p.missing)[:10]))
 result=''.join(p.out)
 # Parser lowercases SVG end tags; restore camel case for shared inline SVG.
 for tag in ['linearGradient','radialGradient','clipPath','textPath','foreignObject']:
  result=result.replace('</'+tag.lower()+'>','</'+tag+'>')
 result=result.replace('etusivu.js?v=4','etusivu.js?v=5').replace('etusivu-haku.mjs?v=1','etusivu-haku.mjs?v=2')
 # Distinguish untranslated linked documents without changing page navigation.
 result=result.replace('</body>','<script defer src="/en/public-language.js?v=1"></script></body>')
 result=result.replace('</head>','<style>html[lang=en] a[hreflang=fi]:not([data-language])::after{content:" (FI)";font-size:.72em;opacity:.8}</style></head>')
 return result
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--extract');ap.add_argument('--check',action='store_true');args=ap.parse_args()
 if args.extract:
  for i,s in enumerate(extract(args.extract)):print(i,s.replace('\n',' '))
  return
 for f,name in PAGES.items():
  result=render(f,name)
  dest=ROOT/target_file(f)
  if args.check:assert dest.read_text()==result,f'Out of sync: {f}; regenerate after reviewing English translations'
  else:dest.write_text(result)
 print(f'OK: {len(PAGES)} full-layout English pages generated from their Finnish sources.')
if __name__=='__main__':main()
