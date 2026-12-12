from common import *
from guides_data import *
path='/learn/hay-prices/'
cr=[('Home','/'),('Guides','/learn/'),('Hay',path)]
answer='''<div class="panel answer"><p class="kick">SHORT ANSWER</p><p>A small two-string bale of hay costs about <b>$5 to $12</b> and a large round bale about <b>$50 to $160</b>, depending on the hay and the bale size.</p><p>Per ton, good grass hay is running about $120–$150 and premium alfalfa about $210–$260 this week in USDA reports. Compare by the ton, because bale weights vary a lot.</p></div>
<div class="author"><span class="av" aria-hidden="true">J</span><p>By <b>[Author name]</b> · Reviewed by <b>[Reviewer name]</b>, [extension forage specialist]<br>Prices updated Fri, Dec 11, 2026 from USDA AMS</p></div>'''
bytype=tbl(None,['BALE','TYPICAL WEIGHT','GRASS HAY','ALFALFA'],[
 ['Small square, 2-string','40–75 lb','$5–$9','$8–$12'],['Small square, 3-string','100–140 lb','$10–$16','$14–$20'],
 ['Round bale, 4×5','800–1,000 lb','$50–$75','$75–$110'],['Round bale, 5×6','1,200–1,500 lb','$75–$110','$110–$160'],
 ['Large square, 3×4×8','1,000–1,400 lb','$70–$105','$115–$175']],'minw',foot='Worked out from this week\'s USDA $/ton averages and typical bale weights · sample')
bystate=tbl(None,['STATE','GOOD GRASS, ROUND','PREMIUM ALFALFA','≈ 1,000 LB ROUND BALE'],[
 ['<a href="/hay-prices/iowa/">Iowa</a>',('136.75','avg'),'228.00','$68'],['<a href="/hay-prices/south-dakota/">South Dakota</a>','112.60','205.00','$56'],['<a href="/hay-prices/nebraska/">Nebraska</a>','118.40','215.50','$59'],['<a href="/hay-prices/texas/">Texas</a>','145.00','265.00','$73'],['<a href="/hay-prices/colorado/">Colorado</a>','168.50','245.00','$84']],'minw',foot='$/ton, latest USDA state hay reports · sample · <a href="/hay-prices/">All states →</a>')
why='''<ol class="check"><li><span><b>Quality.</b>High-protein, leafy hay with a forage test costs more. Dairy buyers pay the most for RFV over 170.</span></li>
<li><span><b>Bale size and weight.</b>Small squares cost the most per ton because they take more work to make and handle.</span></li>
<li><span><b>Season.</b>Prices usually rise from fall into late winter as hay is fed and supply shrinks.</span></li>
<li><span><b>Drought.</b>Dry years cut yields and push buyers to haul hay from farther away.</span></li>
<li><span><b>Delivery.</b>Trucking can add $15–$40 a ton. Ask whether a price is delivered or picked up at the farm.</span></li></ol>'''
conv='''<div class="panel conv" style="padding:18px;max-width:520px"><h3 style="margin:0 0 10px">Price per bale to price per ton</h3><form class="cform" id="conv" action="/tools/hay-price-per-ton/"><div><label for="h-pr">$ PER BALE</label><input id="h-pr" type="number" inputmode="decimal" min="0" step="1" value="70"></div><div><label for="h-wt">BALE WEIGHT, LB</label><input id="h-wt" type="number" inputmode="numeric" min="20" max="2500" step="10" value="1000"></div></form><output id="h-out" for="h-pr h-wt"><b>$140</b> per ton</output></div>'''
hg=[g for g in G if g[0]=='hay' and g[2]!=path]
cards='<ul class="cards">'+''.join(card(*g) for g in hg)+'</ul>'
qs=[('How much is a round bale of hay?','A large round bale of grass hay usually costs $50 to $110 and alfalfa $75 to $160, depending on size, quality and where you buy it.'),
('How much is a small bale of hay?','A small square bale of grass hay costs about $5 to $9 and alfalfa about $8 to $12. Horse-quality hay can cost more.'),
('Why is hay so expensive this year?','Hay prices rise after drought, when fewer acres are cut or when fuel and fertilizer cost more. Check your state page for this week\'s USDA price.'),
('Is it cheaper to buy hay by the ton?','Usually yes. Sellers who price by the ton have weighed their hay, so you know what you are paying for.')]
secs=[('answer','The short answer'),('bytype','Cost by bale type'),('bystate','Cost by state this week'),('why','What makes hay cost more'),('perton','Compare by the ton'),('guides','All hay guides'),('faq','Questions'),('sources','Sources')]
blocks=[blk('answer','The short answer',answer),blk('bytype','Cost by bale type',bytype),blk('bystate','Cost by state this week',bystate,src='Source: USDA AMS state hay reports. Sample figures.'),blk('why','What makes hay cost more',why),blk('perton','Compare by the ton',conv),blk('guides','All hay guides',cards,sub=f'{len(hg)} guides on hay weight, size, yield and feeding.'),blk('faq','Questions',faq(qs)),blk('sources','Sources','<div class="prose"><p>Prices per ton come from USDA AMS hay reports. Per-bale prices multiply those by typical bale weights from extension studies [add citations].</p></div>')]
hero=f'''{crumbs(cr)}
<header class="phero"><div class="wrap">
 <!-- TEMPLATE: blog category page = pillar. Answers the category's head keyword ("how much does a bale of hay cost") and lists every guide in the category. -->
 <p class="kick">GUIDES · HAY</p>
 <h1>How much does a bale of hay <em>cost?</em></h1>
 <p class="lede">What hay costs per bale and per ton, by bale type and by state, and every guide we have on buying and feeding hay.</p>
 <p class="upd"><span>Prices updated <b>Fri, Dec 11, 2026</b></span><span>{len(hg)} hay guides</span><a href="#sources">Sources</a></p>
</div></header>'''
ld=[crumbs_ld(cr),{"@type":"CollectionPage","name":"Hay guides","url":DOM+path,"mainEntity":{"@type":"ItemList","itemListElement":[{"@type":"ListItem","position":i+1,"url":DOM+g[2],"name":g[3]} for i,g in enumerate(hg)]}},faq_ld(qs)]
open('out/blog-category.html','w').write(page('blog-category.html','How Much Does a Bale of Hay Cost? Prices by Bale & State | BarnTicker','A small square bale costs about $5–$12 and a round bale $50–$160. Hay cost by bale type and by state this week, plus all our hay guides.',path,ld,hero+'\n'+doc(secs,blocks)))
print('cat ok')
