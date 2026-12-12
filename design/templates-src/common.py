import json, html, math
HEADER=open('header.html').read()
FOOTER=open('footer.html').read()
ICON="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cg transform='translate(5.6 0) scale(.72) rotate(-7 17 22)'%3E%3Cpath fill-rule='evenodd' fill='%23FFB020' d='M13 0H21Q24 0 24 3V9L32 14Q34 15.2 34 17.5V39Q34 44 29 44H5Q0 44 0 39V17.5Q0 15.2 2 14L10 9V3Q10 0 13 0ZM19.6 5.2A2.6 2.6 0 1 0 14.4 5.2A2.6 2.6 0 1 0 19.6 5.2Z'/%3E%3C/g%3E%3Cpath transform='translate(10.60 27.6) rotate(-7)' fill='%231B1C18' d='M1.03 0.0V-13.03H7.12Q8.19 -13.03 8.95 -12.63Q9.71 -12.24 10.13 -11.52Q10.54 -10.81 10.54 -9.88Q10.54 -8.91 10.21 -8.29Q9.88 -7.68 9.36 -7.33Q8.83 -6.99 8.25 -6.82V-6.73Q8.7 -6.63 9.16 -6.42Q9.61 -6.21 10 -5.84Q10.39 -5.47 10.62 -4.89Q10.85 -4.31 10.85 -3.48Q10.85 -2.47 10.39 -1.68Q9.94 -0.89 9.13 -0.45Q8.32 0.0 7.24 0.0ZM3.91 -2.43H6.35Q6.82 -2.43 7.14 -2.65Q7.47 -2.87 7.63 -3.23Q7.79 -3.59 7.79 -3.99Q7.79 -4.5 7.6 -4.85Q7.41 -5.19 7.08 -5.36Q6.75 -5.53 6.35 -5.53H3.91ZM3.91 -7.79H6.14Q6.55 -7.79 6.87 -7.97Q7.18 -8.15 7.35 -8.5Q7.52 -8.85 7.52 -9.31Q7.52 -10.07 7.17 -10.42Q6.82 -10.77 6.21 -10.77H3.91Z'/%3E%3C/svg%3E"
DOM="https://barnticker.com"
PAGES=[('index.html','All templates'),('hub-cattle.html','Cattle hub'),('hub-hay.html','Hay hub'),('hub-auctions.html','Auctions hub'),('hub-goat.html','Sheep & goat hub'),('state-cattle.html','State cattle'),('state-hay.html','State hay'),('barn.html','Sale barn'),('hay-auction.html','Hay auction'),('blog.html','Blog'),('blog-category.html','Blog category'),('article.html','Article'),('about.html','About'),('about-data.html','Our data'),('author.html','Author'),('contact.html','Contact'),('privacy.html','Privacy')]
DEVCSS=".devbar{background:var(--tag);color:var(--tagink);font-family:var(--mono);font-size:12px}.devbar .wrap{display:flex;gap:4px 16px;align-items:center;min-height:36px;flex-wrap:wrap;padding-top:4px;padding-bottom:4px}.devbar a{color:var(--tagink);text-decoration:underline;text-underline-offset:3px}.devbar a[aria-current]{font-weight:700;text-decoration:none}"
def devbar(cur):
    names=[p for p,_ in PAGES]; k=names.index(cur) if cur in names else 0
    nxt=PAGES[(k+1)%len(PAGES)]; prv=PAGES[k-1]
    return f'<!-- TEMPLATE PREVIEW BAR: remove in production -->\n<div class="devbar"><div class="wrap"><b>TEMPLATE PREVIEW {k}/{len(PAGES)-1}</b><span>{PAGES[k][1]}</span><a href="{prv[0]}">← {prv[1]}</a><a href="{nxt[0]}">{nxt[1]} →</a><a href="index.html">All templates</a></div></div>\n'
def page(fn,title,desc,path,ld,body,extra_head=''):
    g={"@context":"https://schema.org","@graph":ld}
    return f'''<!DOCTYPE html>
<html lang="en" data-scheme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<!-- TODO: replace https://barnticker.com with the real domain before launch -->
<link rel="canonical" href="{DOM}{path}">
<meta name="theme-color" content="#F2EDE0" id="tc">
<meta name="color-scheme" content="light dark">
<meta property="og:type" content="website">
<meta property="og:site_name" content="BarnTicker">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{DOM}{path}">
<link rel="icon" type="image/svg+xml" href="{ICON}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@700;800&family=Chivo:wght@400;500;700;800&family=Chivo+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/home.css">
<link rel="stylesheet" href="css/inner.css">
<style>{DEVCSS}</style>{extra_head}
<script type="application/ld+json">
{json.dumps(g,ensure_ascii=False,indent=0)}
</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
{devbar(fn)}{HEADER}
<main id="main">
{body}
</main>
{FOOTER}
<script src="js/site.js"></script>
</body>
</html>
'''
def crumbs(items):
    lis=[]
    for i,(t,u) in enumerate(items):
        if i==len(items)-1: lis.append(f'<li><span aria-current="page">{t}</span></li>')
        else: lis.append(f'<li><a href="{u}">{t}</a></li>')
    return '<nav class="crumbs wrap" aria-label="Breadcrumb"><ol>'+''.join(lis)+'</ol></nav>'
def crumbs_ld(items):
    return {"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":i+1,"name":html.unescape(t),"item":DOM+u} for i,(t,u) in enumerate(items)]}
def facts(items):
    out=[]
    for dt,dd,small,hot in items:
        out.append(f'<div><dt>{dt}</dt><dd{" class=\"hot\"" if hot else ""}>{dd}'+(f'<small>{small}</small>' if small else '')+'</dd></div>')
    return '<dl class="facts">'+''.join(out)+'</dl>'
def toc(secs):
    lis=''.join(f'<li><a href="#{i}">{t}</a></li>' for i,t in secs)
    return f'''<nav class="toc" aria-label="On this page">
  <button class="tocbtn" type="button" aria-expanded="false"><small>CONTENTS</small><span>{secs[0][1]}</span></button>
  <p class="tl">ON THIS PAGE</p>
  <div class="bar" aria-hidden="true"><i></i></div>
  <ol>{lis}</ol>
  <a class="totop" href="#main">↑ Back to top</a>
 </nav>'''
def blk(id,title,inner,sub=None,src=None):
    return f'''<section class="blk" id="{id}" aria-labelledby="{id}-h">
 <h2 id="{id}-h">{title}</h2>
 {f'<p class="sub">{sub}</p>' if sub else ''}
 {inner}
 {f'<p class="srcn">{src}</p>' if src else ''}
</section>'''
def line_chart(cid,title,labels,series,ymin,ymax,prefix='$',dec=2,note='',ticks=5,xlabels=None,extra=''):
    n=len(labels)
    W,H=600,220
    def pts(v): return ' '.join(f'{i/(n-1)*W:.1f},{(1-(x-ymin)/(ymax-ymin))*H:.1f}' for i,x in enumerate(v))
    grid=''.join(f'<line x1="0" y1="{H*k/(ticks-1):.1f}" x2="{W}" y2="{H*k/(ticks-1):.1f}" vector-effect="non-scaling-stroke"/>' for k in range(1,ticks-1))
    s0=series[0]
    area=f'<path class="area" d="M{pts(s0[1]).replace(" "," L")} L{W},{H} L0,{H} Z"/>'
    lines=''
    clsmap=['cur','s2','s3']
    for k,(nm,v) in enumerate(series[::-1]):
        kk=len(series)-1-k
        dash=' stroke-dasharray="5 5"' if kk==2 else ''
        lines+=f'<polyline class="{clsmap[kk]}" points="{pts(v)}" fill="none" stroke-width="{2.5 if kk==0 else 1.8}"{dash} stroke-linejoin="round" vector-effect="non-scaling-stroke"/>'
    yt=''.join(f'<span>{prefix}{(ymax-(ymax-ymin)*k/(ticks-1)):,.0f}</span>' for k in range(ticks))
    xl=xlabels or [labels[0],labels[n//3],labels[2*n//3],labels[-1]]
    leg=''.join(f'<span><i class="{["","s2","s3"][k]}"></i>{nm}</span>' for k,(nm,v) in enumerate(series))
    data={"l":labels,"s":[{"n":nm,"v":v} for nm,v in series],"min":ymin,"max":ymax,"p":prefix,"dec":dec}
    desc=f'{s0[0]} went from {prefix}{s0[1][0]:,.{dec}f} on {labels[0]} to {prefix}{s0[1][-1]:,.{dec}f} on {labels[-1]}. Sample data.'
    return f'''<figure class="panel lc" data-chart='{html.escape(json.dumps(data),quote=True)}'>
 <div class="lhead"><h3>{title}</h3>{extra}</div>
 <div class="legend">{leg}</div>
 <p class="read" aria-live="polite"></p>
 <div class="plot"><div class="yax" aria-hidden="true">{yt}</div>
  <div class="pbox"><span class="vline"></span><span class="dotx"></span>
  <svg viewBox="0 0 {W} {H}" preserveAspectRatio="none" role="img" aria-labelledby="{cid}-t {cid}-d"><title id="{cid}-t">{html.escape(html.unescape(title))}</title><desc id="{cid}-d">{html.escape(desc)}</desc>
   <g class="g" stroke-width="1">{grid}</g>{area}{lines}</svg></div></div>
 <div class="xax" aria-hidden="true">{''.join(f'<span>{x}</span>' for x in xl)}</div>
 {f'<figcaption class="note" style="margin-top:12px">{note}</figcaption>' if note else ''}
</figure>'''
def cols(labels,values,fmt=lambda v:f'{v:,}',hi=None,ref=None,maxv=None):
    n=len(labels); m=maxv or max(values+(ref or []))*1.05
    cells=''
    for i,v in enumerate(values):
        r=f'<b style="bottom:{ref[i]/m*100:.1f}%"></b>' if ref else ''
        cells+=f'<div class="{"on" if i==(hi if hi is not None else n-1) else ""}"><span>{fmt(v)}</span><i style="height:{v/m*100:.1f}%"></i>{r}</div>'
    gc=f'grid-template-columns:repeat({n},minmax(0,1fr))'
    mc=' many' if n>8 else ''
    return f'<div class="cols{mc}" style="{gc}" aria-hidden="true">{cells}</div><div class="colx{mc}" style="{gc}" aria-hidden="true">'+''.join(f'<span>{l}</span>' for l in labels)+'</div>'
def faq(qs):
    return '<div class="faq">'+''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q,a in qs)+'</div>'
def faq_ld(qs):
    import re
    strip=lambda s:html.unescape(re.sub('<[^>]+>','',s))
    return {"@type":"FAQPage","mainEntity":[{"@type":"Question","name":strip(q),"acceptedAnswer":{"@type":"Answer","text":strip(a)}} for q,a in qs]}
def doc(secs,blocks):
    return f'<div class="wrap doc">\n {toc(secs)}\n <div class="content">\n'+'\n'.join(blocks)+'\n </div>\n</div>'
def calc_block(options,head=20,note=''):
    opts=''.join(f'<option value="{p}|{w}">{n} · ${p}</option>' for n,p,w in options)
    p0,w0=options[0][1],options[0][2]
    return f'''<div class="calc">
   <form class="cform" id="calc" action="/tools/cattle-value/">
    <div class="full"><label for="c-class">CLASS</label><select id="c-class" name="class">{opts}</select></div>
    <div><label for="c-head">HEAD</label><input id="c-head" name="head" type="number" inputmode="numeric" min="1" max="2000" value="{head}"></div>
    <div><label for="c-wt">AVG WEIGHT, LB</label><input id="c-wt" name="weight" type="number" inputmode="numeric" min="100" max="2500" step="5" value="{w0}"></div>
    <div><label for="c-pr">PRICE, $/CWT</label><input id="c-pr" name="price" type="number" inputmode="decimal" min="0" step="0.25" value="{p0}"></div>
    <div><label for="c-sh">SHRINK, %</label><input id="c-sh" name="shrink" type="number" inputmode="decimal" min="0" max="10" step="0.5" value="0"><p class="hint">Use 0 at the sale barn. Direct sales often take 2–3%.</p></div>
    <div class="full"><label for="c-cm">BARN COMMISSION, %</label><input id="c-cm" name="commission" type="number" inputmode="decimal" min="0" max="10" step="0.25" value="2.5"><p class="hint">{note or 'Rates differ by barn and by class. Yardage and trucking are not included.'}</p></div>
   </form>
   <div class="panel sheet" aria-live="polite">
    <p class="kick">SALE SHEET · ESTIMATE</p>
    <dl><dt>Pay weight</dt><dd id="o-pw">–</dd><dt>Per head</dt><dd id="o-ph">–</dd><dt>Lot, before costs</dt><dd id="o-gross">–</dd><dt>Commission</dt><dd id="o-cm">–</dd><dt>Beef checkoff, $1/head</dt><dd id="o-ck">–</dd><dt class="tot">Net to you</dt><dd class="tot" id="o-net">–</dd></dl>
    <p class="slide" id="o-slide"></p>
   </div>
  </div>'''
def tbl(caption,head,rows,cls='',foot=None,right_from=1):
    th=''.join(f'<th scope="col"{" class=\"r\"" if i>=right_from else ""}>{h}</th>' for i,h in enumerate(head))
    body=''
    for r in rows:
        body+='<tr><th scope="row">'+r[0]+'</th>'+''.join(f'<td class="r{(" "+c[1]) if isinstance(c,tuple) else ""}">{c[0] if isinstance(c,tuple) else c}</td>' for c in r[1:])+'</tr>'
    ft=f'<tfoot><tr><td colspan="{len(head)}">{foot}</td></tr></tfoot>' if foot else ''
    cap=f'<caption class="cap">{caption}</caption>' if caption else ''
    return f'<div class="panel scroll"><table class="tbl {cls}">{cap}<thead><tr>{th}</tr></thead><tbody>{body}</tbody>{ft}</table></div>'
def chg(v,dec=2):
    if v>0: return (f'▲ {v:.{dec}f}','chg up')
    if v<0: return (f'▼ {abs(v):.{dec}f}','chg down')
    return ('steady','chg')

import datetime as _dt, math as _m
def weeks(n,end=_dt.date(2026,12,11)):
    return [(end-_dt.timedelta(weeks=n-1-i)).strftime('%b %-d, %Y') for i in range(n)]
def series(n,end,slope,amp,per,phase=0):
    f=lambda i:amp*_m.sin((i+phase)/per)
    return [round(end-slope*(n-1-i)+f(i)-f(n-1),2) for i in range(n)]

TILES={'AK':(0,0),'ME':(0,10),'WI':(1,5),'VT':(1,9),'NH':(1,10),'WA':(2,0),'ID':(2,1),'MT':(2,2),'ND':(2,3),'MN':(2,4),'IL':(2,5),'MI':(2,6),'NY':(2,8),'MA':(2,9),
'OR':(3,0),'NV':(3,1),'WY':(3,2),'SD':(3,3),'IA':(3,4),'IN':(3,5),'OH':(3,6),'PA':(3,7),'NJ':(3,8),'CT':(3,9),'RI':(3,10),
'CA':(4,0),'UT':(4,1),'CO':(4,2),'NE':(4,3),'MO':(4,4),'KY':(4,5),'WV':(4,6),'VA':(4,7),'MD':(4,8),'DE':(4,9),
'AZ':(5,1),'NM':(5,2),'KS':(5,3),'AR':(5,4),'TN':(5,5),'NC':(5,6),'SC':(5,7),'OK':(6,3),'LA':(6,4),'MS':(6,5),'AL':(6,6),'GA':(6,7),'HI':(7,0),'TX':(7,3),'FL':(7,8)}
STN={'AL':'Alabama','AK':'Alaska','AZ':'Arizona','AR':'Arkansas','CA':'California','CO':'Colorado','CT':'Connecticut','DE':'Delaware','FL':'Florida','GA':'Georgia','HI':'Hawaii','ID':'Idaho','IL':'Illinois','IN':'Indiana','IA':'Iowa','KS':'Kansas','KY':'Kentucky','LA':'Louisiana','ME':'Maine','MD':'Maryland','MA':'Massachusetts','MI':'Michigan','MN':'Minnesota','MS':'Mississippi','MO':'Missouri','MT':'Montana','NE':'Nebraska','NV':'Nevada','NH':'New Hampshire','NJ':'New Jersey','NM':'New Mexico','NY':'New York','NC':'North Carolina','ND':'North Dakota','OH':'Ohio','OK':'Oklahoma','OR':'Oregon','PA':'Pennsylvania','RI':'Rhode Island','SC':'South Carolina','SD':'South Dakota','TN':'Tennessee','TX':'Texas','UT':'Utah','VT':'Vermont','VA':'Virginia','WA':'Washington','WV':'West Virginia','WI':'Wisconsin','WY':'Wyoming'}
def slug(s): return s.lower().replace(' ','-')
def tilemap(vals,base,label,fmt=lambda v:f'{v:.0f}',unit='',none='No USDA report'):
    lo,hi=min(vals.values()),max(vals.values())
    def col(v):
        t=(v-lo)/(hi-lo) if hi>lo else .5; a=(0xF6,0xD9,0xA0); b=(0xFF,0xB0,0x20); c=(0xB8,0x6E,0x00)
        p,q,u=(a,b,t*2) if t<.5 else (b,c,(t-.5)*2)
        return '#%02X%02X%02X'%tuple(int(p[i]+(q[i]-p[i])*u) for i in range(3))
    tm=''
    for st,(r,c) in TILES.items():
        pos=f'grid-row:{r+1};grid-column:{c+1}'
        if st in vals:
            tm+=f'<a class="r" href="{base}{slug(STN[st])}/" style="{pos};background:{col(vals[st])}" aria-label="{STN[st]}: {fmt(vals[st])}{unit}"><b>{st}</b><small>{fmt(vals[st])}</small></a>'
        else:
            tm+=f'<span style="{pos};background:var(--sunk);color:var(--mute);border:1px solid var(--line)" title="{none}">{st}</span>'
    return f'<div class="tmap" role="group" aria-label="{label}">{tm}</div><div class="tscale"><span>{fmt(lo)}</span><i></i><span>{fmt(hi)}{unit}</span><span style="margin-left:12px">Grey: {none.lower()}</span></div>'
