"""Protect the signed-out showcase: no vote prompts or participation controls.

Exception: one clearly marked invitation to sign in (data-public-join). It may
say that signed-in visitors can vote and discuss, and it may only link to the
sign-in page (tyotila/ without a fragment) - never to votes or forms directly.
"""
from html.parser import HTMLParser
from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
void = set("area base br col embed hr img input link meta param source track wbr".split())
vote = re.compile(r"äänest|ota kantaa|lukijoiden kanta|valmistelun eteneminen|valmistelun etenemistä|valmistelutilanne|tammikuun osiota", re.I)
prompt = re.compile(r"^(osallistu(?:\s|$)|kommentoi|ehdota lähdettä|tarjoa osaamistasi|täydennä (?:tai korjaa|työpakettia)|muut osallistumistavat)", re.I)
approval = re.compile(r"hyväksyt\w*\s+osallistuj\w*|osallistujien hyväksyminen|odottaa ylläpitäjän hyväksyntää", re.I)

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path=path
        self.stack=[]
        self.visible=[]
    def handle_starttag(self, tag, attrs):
        d=dict(attrs)
        hidden=any(h for _,h,_ in self.stack) or "hidden" in d or tag in {"script","style","template"}
        join=any(j for _,_,j in self.stack) or "data-public-join" in d
        if join and not hidden and tag=="a":
            assert re.fullmatch(r"(?:\.\./)*tyotila/",d.get("href","")), f"Public join may only link to sign-in {self.path}: {d.get('href')}"
        if "data-auth-only" in d:
            assert "hidden" in d, f"Must hide before session check: {self.path}"
        if not hidden and tag=="a" and self.path.parent.name!="aanestys":
            href=d.get("href","")
            if (root/"karkihankkeet") in self.path.parents:
                assert not re.search(r"(?:^|/)valmistelu/(?:karkihankkeet/[^\s]+)?$",href), f"Public workspace package link {self.path}: {href}"
            assert not re.search(r"#aanesta|#osallistu|/aanestys/|/tyotila/#|osallistu\.html$",href,re.I), f"Public participation link {self.path}: {href}"
        if tag not in void:self.stack.append((tag,hidden,join))
    def handle_startendtag(self, tag, attrs): 
        self.handle_starttag(tag,attrs)
        if tag not in void:self.handle_endtag(tag)
    def handle_endtag(self, tag):
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i][0]==tag:
                del self.stack[i:];break
    def handle_data(self,data):
        if not any(h for _,h,_ in self.stack) and not any(j for _,_,j in self.stack) and data.strip():
            self.visible.append(data.strip())

paths=[root/"index.html", *root.glob("karkihankkeet/**/*.html"), *root.glob("valmistelu/**/*.html"), *root.glob("aanestys/*.html"), *root.glob("kirjaudu/*.html"), *root.glob("kirjaudu-eu/*.html")]
for p in paths:
    page=Page(p); source=p.read_text();page.feed(source)
    for t in page.visible:
        assert not vote.search(t), f"Public voting text {p}: {t[:150]}"
        assert not prompt.search(t), f"Public participation prompt {p}: {t[:150]}"
for p in [*paths, *root.glob("tyotila/*.html"), *root.glob("backend/**/index.html"), *root.glob("backend/**/workspace-src.mjs"), root/"kirjaudu/auth-src.mjs"]:
    assert not approval.search(p.read_text()), f"Obsolete participant wording: {p}"
assert "data-section=" not in (root/"karkihankkeet/valmistelutilanne/index.html").read_text()
print(f"OK: {len(paths)} public pages without visible voting or participation prompts; participant wording checked.")
