#!/usr/bin/env python3
"""Rank Math style on-page check for one BarnTicker page.

Usage: python3 -I scripts/rankmath_check.py <file.html or https URL> "<focus keyword>" [--type article|data|list|trust]

Rebuilds the Rank Math content-analysis tests (Basic SEO, Additional, Title
readability, Content readability) from the rendered HTML and gives a 0-100
score. Rank Math does not publish its exact weights; these follow its test
list and its own scoring bands (80+ green). Also lists AI-sounding phrases
for the human-writing reviewer. Output is JSON.
"""
import json, re, sys, urllib.request
from html.parser import HTMLParser

POWER = set("""best proven simple easy quick fast complete ultimate essential exact real free new top guide
 every actual true honest plain clear practical smart surprising know weekly today live latest
 average official checked trusted""".split())
POS = set("best easy simple good great proven free clear honest trusted smart helpful plain fast".split())
NEG = set("mistake avoid lose loss wrong worst danger risk costly don't never warning bad".split())
AI_TELLS = ["delve", "in today's", "fast-paced", "ever-evolving", "it's important to note", "it is important to note",
  "in conclusion", "unlock", "navigate the", "landscape", "tapestry", "embark", "game-changer", "seamless",
  "robust", "leverage", "furthermore", "moreover", "in the realm", "when it comes to", "whether you're",
  "look no further", "dive into", "let's dive", "comprehensive guide", "plays a crucial role", "crucial",
  "vital", "elevate", "harness", "testament", "myriad", "plethora", "bustling", "it's worth noting",
  "at the end of the day", "rest assured", "—"]

class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.stack=[]; s.title=""; s.desc=""; s.canon=""; s.in_main=0; s.text=[]; s.h=[]; s.cur_h=None
        s.imgs=[]; s.links=[]; s.paras=[]; s.cur_p=None; s.ld=[]; s.in_ld=False; s.in_title=False; s.toc=False; s.robots=""
    def handle_starttag(s,t,a):
        a=dict(a)
        if t=="svg": s.stack.append("svg")
        if t=="title" and not s.title and not s.in_main and "svg" not in s.stack: s.in_title=True
        if t=="meta" and a.get("name")=="description": s.desc=a.get("content","")
        if t=="meta" and a.get("name")=="robots": s.robots=a.get("content","")
        if t=="link" and a.get("rel")=="canonical": s.canon=a.get("href","")
        if t=="script" and a.get("type")=="application/ld+json": s.in_ld=True; s.ld.append("")
        if t=="main": s.in_main+=1
        if not s.in_main: return
        if t in("h1","h2","h3","h4"): s.cur_h=[t,""]
        if t=="img": s.imgs.append(a)
        if t=="a" and a.get("href"): s.links.append(a)
        if t=="p": s.cur_p=""
        if t=="nav" and "toc" in (a.get("class") or ""): s.toc=True
    def handle_endtag(s,t):
        if t=="title": s.in_title=False
        if t=="svg" and "svg" in s.stack: s.stack.remove("svg")
        if t=="script": s.in_ld=False
        if t=="main": s.in_main-=1
        if t in("h1","h2","h3","h4") and s.cur_h: s.h.append(tuple(s.cur_h)); s.cur_h=None
        if t=="p" and s.cur_p is not None: s.paras.append(s.cur_p); s.cur_p=None
    def handle_data(s,d):
        if s.in_title: s.title+=d
        if s.in_ld: s.ld[-1]+=d
        if s.in_main:
            s.text.append(d)
            if s.cur_h: s.cur_h[1]+=d
            if s.cur_p is not None: s.cur_p+=d

STATES={}
def words(t): return re.findall(r"[a-z0-9$][a-z0-9'’.,$-]*", t.lower())
def norm(t): return re.sub(r"\s+"," ",re.sub(r"[^a-z0-9 ]"," ",t.lower())).strip()
def has(t,kw): return norm(kw) in norm(t)

def main():
    src, kw = sys.argv[1], sys.argv[2]
    typ = sys.argv[sys.argv.index("--type")+1] if "--type" in sys.argv else "article"
    html = urllib.request.urlopen(src).read().decode() if src.startswith("http") else open(src).read()
    p=P(); p.feed(html)
    text=" ".join(" ".join(p.text).split())
    w=words(text); n=len(w)
    nk=norm(kw); kwn=len(nk.split())
    occ=len(re.findall(r"\b"+re.escape(nk)+r"\b", norm(text)))
    dens=round(100*occ*kwn/max(n,1),2)
    first=" ".join(w[:max(int(n*0.1),60)])
    path=re.sub(r"^https?://[^/]+","",p.canon)
    slug=path.strip("/").split("/")[-1] if path.strip("/") else ""
    kws=set(nk.split())-{"a","of","the","and","to","in","is","how","does","do","what","much"}
    pth=path.replace("/"," ").replace("-"," ")
    slug_ok = has(pth,kw) or bool(kws and all(re.search(r"\b"+re.escape(k)+r"s?\b", pth) or (len(k)==2 and k in STATES.get(k,"")) for k in kws))
    h2=[h for h in p.h if h[0] in("h2","h3")]
    ext=[l for l in p.links if l["href"].startswith("http") and "barnticker.com" not in l["href"]]
    ext_follow=[l for l in ext if "nofollow" not in (l.get("rel") or "")]
    internal=[l for l in p.links if l["href"].startswith("/") and not l["href"].startswith("/#") and l["href"]!="#main"]
    long_p=[x for x in p.paras if len(x.split())>120]
    tw=set(norm(p.title).split())
    ld_types=re.findall(r'"@type":"(\w+)"', "".join(p.ld))
    min_len={"article":1500,"data":600,"list":600,"trust":400}[typ]
    T=[]  # (group, test, pass, weight, detail)
    def t(g,name,ok,wt,det=""): T.append({"group":g,"test":name,"pass":bool(ok),"weight":wt,"detail":det})
    t("Basic","Focus keyword in SEO title",has(p.title,kw),8,p.title)
    t("Basic","Focus keyword in meta description",has(p.desc,kw),5,p.desc)
    t("Basic","Focus keyword in URL",slug_ok,5,path)
    t("Basic","Focus keyword at start of content (first 10%)",has(first,kw),5)
    t("Basic","Focus keyword in content",occ>0,5,f"{occ} times")
    t("Basic",f"Content length ≥ {min_len} words ({typ})",n>=min_len,8,f"{n} words")
    t("Additional","Focus keyword in a subheading (H2/H3)",any(has(h[1],kw) for h in h2),4)
    t("Additional","Focus keyword in an image alt",any(has(i.get("alt",""),kw) for i in p.imgs),4)
    t("Additional","Keyword density 0.5–2.5%",0.5<=dens<=2.5 if typ!="trust" else dens<=2.5,4,f"{dens}%")
    t("Additional","URL under 75 characters",len(path)<75,2,f"{len(path)}")
    t("Additional","Links to external sources",len(ext)>0,4,f"{len(ext)} external")
    t("Additional","At least one dofollow external link",len(ext_follow)>0,2)
    t("Additional","Internal links",len(internal)>=3,4,f"{len(internal)} internal")
    t("Additional","Schema present",len(ld_types)>0,3,",".join(sorted(set(ld_types))))
    t("Title","Focus keyword near start of title",norm(p.title).startswith(nk) or norm(p.title).find(nk)<=10,4)
    t("Title","Title 30–60 characters",30<=len(p.title)<=60,3,f"{len(p.title)} chars")
    t("Title","Power word in title",bool(tw&POWER),2)
    t("Title","Sentiment word in title",bool(tw&(POS|NEG)),2)
    t("Title","Number in title",bool(re.search(r"\d",p.title)),2)
    t("Readability","Meta description 120–160 characters",120<=len(p.desc)<=160,3,f"{len(p.desc)} chars")
    t("Readability","Table of contents (or short page)",p.toc or typ!="article",2)
    t("Readability","Short paragraphs (none over 120 words)",not long_p,3,f"{len(long_p)} long")
    t("Readability","Images or media present",len(p.imgs)>=3,3,f"{len(p.imgs)} images")
    t("Readability","Exactly one H1",sum(1 for h in p.h if h[0]=="h1")==1,3)
    tot=sum(x["weight"] for x in T); got=sum(x["weight"] for x in T if x["pass"])
    lowered=html.lower()
    tells=[x for x in AI_TELLS if x in " ".join(p.text).lower()]
    body=" ".join(p.text).lower()
    leaks=[x for x in ["{{","[author","[editor","[reviewer","lorem","undefined","nan","todo","placeholder","null","[object"] if re.search(r"(?<![a-z])"+re.escape(x)+r"(?![a-z])", body)]
    print(json.dumps({"url":path,"keyword":kw,"type":typ,"score":round(100*got/tot),"words":n,"density":dens,
      "failed":[x for x in T if not x["pass"]],"ai_phrases":tells,"leaks":leaks,"noindex":"noindex" in p.robots,"tests":T},indent=1,ensure_ascii=False))
main()
