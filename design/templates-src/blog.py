from common import *
from guides_data import *
path='/learn/'
cr=[('Home','/'),('Guides',path)]
filt='<div class="filt" role="group" aria-label="Filter guides by topic" data-for="glist">'+''.join(f'<button type="button" data-cat="{k}" aria-pressed="{"true" if k=="all" else "false"}">{n}</button>' for k,n in CATS)+f'<span class="note" id="glist-n" aria-live="polite" style="align-self:center;margin-left:6px">{len(G)} guides</span></div>'
cards='<ul class="cards" id="glist">'+''.join(card(*g) for g in G)+'</ul>'
start='''<ol class="steps">
<li><b>Selling calves</b><span>Read <a href="/learn/cattle-prices/when-to-wean-calves/">when to wean</a>, then check <a href="/cattle-prices/">this week's prices</a> by weight.</span></li>
<li><b>Buying hay for winter</b><span>Learn <a href="/learn/hay-prices/how-much-does-a-round-bale-of-hay-weigh/">what a bale weighs</a>, then compare <a href="/hay-prices/">prices per ton</a>.</span></li>
<li><b>Culling cows</b><span>See <a href="/learn/cattle-prices/what-is-a-cull-cow/">how cull cows are graded</a> and what they brought at <a href="/livestock-auctions/">sale barns</a>.</span></li>
<li><b>Reading a sale report</b><span>Our <a href="/learn/livestock-auctions/how-to-read-a-market-report/">market report guide</a> explains every column.</span></li></ol>'''
data='''<ul class="rel"><li><a href="/cattle-prices/">Feeder cattle prices this week<small>$397.40</small></a></li><li><a href="/hay-prices/">Hay prices by state<small>9 states</small></a></li><li><a href="/livestock-auctions/">Sale barn reports<small>25 barns</small></a></li><li><a href="/sheep-goat-prices/">Sheep and goat prices<small>weekly</small></a></li></ul>'''
how='''<div class="pair"><div class="prose"><p>Every guide answers one question first, in two sentences, then explains it. Numbers come from USDA reports or university extension work, and we link each source.</p><p>A forage or livestock specialist reviews each guide before it goes live, and we check them again when the season or the data changes.</p><p><a href="/about/data/">How we handle data</a> · <a href="/about/">Who we are</a></p></div>
<div class="panel" style="padding:20px"><div class="author" style="margin:0"><span class="av" aria-hidden="true">R</span><p>Reviewed by <b>[Reviewer name]</b><br>[Extension forage or livestock specialist, credential]</p></div><p class="note" style="margin-top:14px">Placeholder. A real reviewer is needed before launch.</p></div></div>'''
body=f'''{crumbs(cr)}
<header class="phero"><div class="wrap">
 <!-- TEMPLATE: blog index. Lists every guide; cards come from the article table. Filter works without a page reload. -->
 <p class="kick">GUIDES · CATTLE, HAY, SALE BARNS</p>
 <h1>Plain answers for <em>cattle and hay</em></h1>
 <p class="lede">Short guides for people who buy and sell cattle and hay: bale weights, what things cost, how sale barns work and how to read a market report.</p>
 <p class="upd"><span><b>{len(G)}</b> guides</span><span>Reviewed by specialists</span><a href="/about/data/">How we write them</a></p>
</div></header>
<div class="wrap">
<section class="sect" aria-labelledby="ft-h" style="border-top:0;padding-top:8px">
 <div class="feat"><div><p class="kick">MOST READ</p><h2 id="ft-h"><a href="/learn/hay-prices/how-much-does-a-round-bale-of-hay-weigh/">How much does a round bale of hay weigh?</a></h2><p>A 4×5 bale of dry hay weighs about 800–1,000 lb. See every size, baleage, and a calculator for your own bales.</p></div>
 <p class="num">800–1,000<small>LB, 4×5 ROUND BALE OF DRY HAY</small></p></div>
</section>
<section class="sect" aria-labelledby="all-h"><h2 id="all-h">All guides</h2><p class="sub">Pick a topic to narrow the list.</p>{filt}{cards}</section>
<section class="sect" aria-labelledby="st-h"><h2 id="st-h">Start with what you need to do</h2><p class="sub">Guides and data pages that go together.</p>{start}</section>
<section class="sect" aria-labelledby="dt-h"><h2 id="dt-h">This week's numbers</h2><p class="sub">The guides link to these data pages, updated from USDA reports.</p>{data}</section>
<section class="sect" aria-labelledby="hw-h" style="padding-bottom:64px"><h2 id="hw-h">How we write guides</h2>{how}</section>
</div>'''
ld=[crumbs_ld(cr),{"@type":"CollectionPage","name":"Guides","url":DOM+path,"mainEntity":{"@type":"ItemList","itemListElement":[{"@type":"ListItem","position":i+1,"url":DOM+g[2],"name":g[3]} for i,g in enumerate([x for x in G if x[6]!='Planned'])]}}]
open('out/blog.html','w').write(page('blog.html','Cattle and Hay Guides: Prices, Bale Weights & Sale Barns | BarnTicker','Plain guides on hay bale weights and costs, calving and weaning, cull cows and reading a cattle market report. Reviewed by specialists.',path,ld,body))
print('blog ok')
