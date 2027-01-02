"""Check SUOMI 2050 static workspace structure (stdlib only)."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import json
import re

root = Path(__file__).resolve().parents[1]
class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links=[]; self.ids=set()
    def handle_starttag(self, tag, attrs):
        d=dict(attrs)
        if "id" in d:
            assert d["id"] not in self.ids, f"Duplicate ID: {d['id']}"
            self.ids.add(d["id"])
        for attr in ("href","src"):
            if attr in d and tag in {"a","link","script","img"}:
                self.links.append(d[attr])

pages={}
paths=[root/"index.html", *sorted((root/"en").rglob("*.html")), *sorted((root/"valmistelu").rglob("*.html")), *sorted((root/"karkihankkeet").rglob("*.html")), *sorted((root/"aanestys").rglob("*.html"))]
for p in paths:
    parser=Page(); parser.feed(p.read_text(encoding="utf-8")); pages[p.resolve()]=parser
for page, parser in pages.items():
    for href in parser.links:
        u=urlsplit(href)
        if u.scheme or u.netloc: continue
        target=(root / unquote(u.path).lstrip("/")).resolve() if u.path.startswith("/") else ((page.parent / unquote(u.path)).resolve() if u.path else page)
        if target.is_dir(): target=target/"index.html"
        assert target.is_file(), f"Broken local link {page.relative_to(root)}: {href}"
        if u.fragment and target in pages:
            assert unquote(u.fragment) in pages[target].ids, f"Broken anchor {href} at {page.relative_to(root)}"

data=json.loads((root/"valmistelu/data/tyopaketit.json").read_text())
assert len(data["packs"]) == 4 and data["status"]=="valmisteluluonnos"
ids=set()
for pack in data["packs"]:
    p=root/"valmistelu/karkihankkeet"/(pack["id"]+".html")
    for item in pack["items"]:
        assert len(item)==7 and all(isinstance(s,str) and s.strip() for s in item)
        assert item[0] not in ids and item[0] in pages[p.resolve()].ids
        ids.add(item[0])
assert len(ids)==16
for p in ["perustamiskirja.md","ROADMAP.md","CONTRIBUTING.md","CODE_OF_CONDUCT.md","tutkimus/README.md","osallistujat/README.md","paatosloki/README.md"]:
    assert (root/p).is_file()
for f in ["ehdotus","aineisto","osaaminen"]:
    assert (root/".github/ISSUE_TEMPLATE"/(f+".yml")).is_file()
assert "erilliset toteutus- ja rahoituspäätökset" in (root/"perustamiskirja.md").read_text().lower()
for p in (root/"karkihankkeet/data").glob("*.json"):
    json.loads(p.read_text(encoding="utf-8"))
for p in (root/"karkihankkeet").glob("*.html"):
    content=p.read_text(encoding="utf-8")
    assert "Valmisteluluonnos – ei toteutus- tai rahoituspäätöstä" in content
    assert 'src="aanestys.js"' not in content
    assert "Alkuperäinen TTT-aineisto" in content
assert all((root/"valmistelu/karkihankkeet"/(p["id"]+".html")).parent.joinpath(p["material"]).is_file() for p in data["packs"])
print(f"OK: {len(pages)} HTML-sivua, {len(ids)} yksilöllistä työpakettia, paikalliset linkit ja olennaiset dokumentit.")
