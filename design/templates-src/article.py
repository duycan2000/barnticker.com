from common import *
path='/learn/hay-prices/how-much-does-a-round-bale-of-hay-weigh/'
cr=[('Home','/'),('Learn','/learn/'),('Hay prices','/learn/hay-prices/'),('Round bale weight',path)]
def bale(w,d,title,rng):
    r=min(48,d*8); x=150
    return f'''<figure class="panel bale"><h3>{title}</h3><svg viewBox="0 0 300 120" role="img" aria-label="{title}: about {rng} lb"><ellipse class="o" cx="{90}" cy="60" rx="{r*0.45:.0f}" ry="{r:.0f}"/><rect class="o" x="90" y="{60-r:.0f}" width="{w*28}" height="{2*r:.0f}" style="stroke-width:0"/><line x1="90" y1="{60-r:.0f}" x2="{90+w*28}" y2="{60-r:.0f}" stroke="var(--straw)" stroke-width="2"/><line x1="90" y1="{60+r:.0f}" x2="{90+w*28}" y2="{60+r:.0f}" stroke="var(--straw)" stroke-width="2"/><ellipse class="o" cx="{90+w*28}" cy="60" rx="{r*0.45:.0f}" ry="{r:.0f}"/><text x="{90+w*14}" y="116" text-anchor="middle">{w} ft wide · {d} ft tall</text></svg><p class="note" style="margin:0"><b style="color:var(--ink);font-family:var(--mono)">{rng} lb</b> · dry grass or alfalfa</p></figure>'''
figs='<div class="figrow">'+bale(4,4,'4×4 round bale','500–700')+bale(4,5,'4×5 round bale','800–1,000')+bale(5,5,'5×5 round bale','1,000–1,200')+bale(5,6,'5×6 round bale','1,200–1,500')+'</div>'
rt=tbl(None,['SIZE (WIDTH × DIAMETER)','VOLUME','DRY HAY','HAYLAGE / BALEAGE'],[['4×4 ft','50 cu ft','500–700 lb','1,000–1,300 lb'],['4×5 ft','79 cu ft','800–1,000 lb','1,500–1,900 lb'],['5×5 ft','98 cu ft','1,000–1,200 lb','1,800–2,300 lb'],['5×6 ft','141 cu ft','1,200–1,500 lb','2,200–2,800 lb']],'minw',foot='Typical ranges from university extension bale-weight studies. Weigh your own bales to be sure.')
sq=tbl(None,['BALE','SIZE','WEIGHT'],[['Small square, 2-string','14 × 18 × 36–40 in','40–75 lb'],['Small square, 3-string','16 × 22 × 44 in','100–140 lb'],['Large square','3 × 3 × 8 ft','800–1,000 lb'],['Large square','3 × 4 × 8 ft','1,000–1,400 lb']],'minw')
changes='''<ol class="check">
<li><span><b>Moisture.</b>Dry hay is baled at 15–20% moisture. Baleage at 40–60% can weigh twice as much for the same size, but much of that weight is water.</span></li>
<li><span><b>Bale density.</b>Newer balers pack tighter. Two 5×6 bales can differ by 300 lb or more depending on the baler and operator.</span></li>
<li><span><b>Forage type.</b>Alfalfa and fine grass pack denser than coarse, stemmy grass or straw.</span></li>
<li><span><b>Storage.</b>Bales stored outside lose weight and feed value from the outer layer, often 5–15% over a winter.</span></li></ol>'''
est=f'''<div class="pair"><div class="prose"><p>Weight is volume times density. Volume of a round bale is <b>π × radius² × width</b>. Most dry hay bales pack at <b>9 to 12 lb per cubic foot</b>.</p><p>A 4×5 bale (radius 2.5 ft, width 4 ft) holds about 79 cubic feet. At 11 lb per cubic foot that is about 864 lb.</p></div>
<div class="panel" style="padding:18px"><h3 style="margin:0 0 10px">Estimate your bale</h3><form class="cform" id="bw" action="/tools/round-bale-weight/"><div><label for="b-dia">DIAMETER, FT</label><input id="b-dia" type="number" inputmode="decimal" min="2" max="7" step="0.5" value="5"></div><div><label for="b-wid">WIDTH, FT</label><input id="b-wid" type="number" inputmode="decimal" min="3" max="6" step="0.5" value="4"></div><div class="full"><label for="b-den">DENSITY, LB PER CU FT</label><input id="b-den" type="number" inputmode="decimal" min="5" max="20" step="0.5" value="11"><p class="hint">Use 9 for loose grass, 12 for tight alfalfa.</p></div></form>
<dl class="kv mt" aria-live="polite"><dt>VOLUME</dt><dd id="b-vol">–</dd><dt>ESTIMATED WEIGHT</dt><dd id="b-out">–</dd></dl></div></div>'''
price='''<div class="pair"><div class="prose"><p>Hay is often priced per bale but is worth comparing per ton. At $70 a bale, a 1,000 lb bale costs <b>$140 a ton</b> while an 800 lb bale costs <b>$175 a ton</b>.</p><p>This week good grass hay in large rounds averaged <b>$136.75 a ton in Iowa</b>. See <a href="/hay-prices/">hay prices by state</a>.</p></div>
<div class="panel conv" style="padding:18px"><h3 style="margin:0 0 10px">Price per bale to price per ton</h3><form class="cform" id="conv" action="/tools/hay-price-per-ton/"><div><label for="h-pr">$ PER BALE</label><input id="h-pr" type="number" inputmode="decimal" min="0" step="1" value="70"></div><div><label for="h-wt">BALE WEIGHT, LB</label><input id="h-wt" type="number" inputmode="numeric" min="20" max="2500" step="10" value="1000"></div></form><output id="h-out" for="h-pr h-wt"><b>$140</b> per ton</output></div></div>'''
weigh='''<ul class="slist"><li><b>Best</b><span><strong>Scale or load cells</strong>Weigh a loaded trailer, subtract the empty weight, divide by bale count. Many co-ops and grain elevators let you use their scale.</span></li>
<li><b>Good</b><span><strong>Tractor loader scale</strong>Accurate to about 2–3% if calibrated.</span></li>
<li><b>OK</b><span><strong>Estimate from size</strong>Use the calculator above. Expect to be off by 10–15%.</span></li></ul>'''
rel='''<ul class="rel"><li><a href="/learn/hay-prices/how-many-bales-of-hay-per-acre/">How many bales of hay per acre</a></li><li><a href="/learn/hay-prices/how-much-hay-does-a-cow-eat/">How much hay a cow eats per day</a></li><li><a href="/learn/hay-prices/hay-quality-grades/">Hay quality grades and RFV</a></li><li><a href="/learn/hay-prices/how-much-does-a-square-bale-weigh/">How much a square bale weighs</a></li><li><a href="/hay-prices/">Hay prices by state</a></li><li><a href="/hay-prices/alfalfa/">Alfalfa hay prices</a></li></ul>'''
qs=[('How much does a 4×5 round bale of hay weigh?','A 4×5 round bale of dry hay usually weighs 800 to 1,000 lb. Baleage of the same size can weigh 1,500 lb or more because of the extra water.'),
('How much does a 5×6 round bale weigh?','A 5×6 round bale of dry hay usually weighs 1,200 to 1,500 lb, depending on how tightly it was baled and the type of hay.'),
('How many round bales are in a ton?','It takes about two 4×5 bales, or a little under two 5×5 bales, to make a ton of dry hay. Divide 2,000 by your bale weight for an exact number.'),
('Can a pickup carry a round bale?','A half-ton pickup is usually rated for 1,000–1,500 lb of payload, so one 4×5 bale is often fine. Check your truck\'s payload rating before you load.'),
('Does a round bale lose weight in storage?','Yes. Bales stored outside uncovered can lose 5–15% of their weight and feed value over a winter, mostly from the outer few inches.')]
answer='''<div class="panel answer"><p class="kick">SHORT ANSWER</p><p>A round bale of dry hay weighs <b>500 to 1,500 lb</b>. The common 4×5 bale is about <b>800–1,000 lb</b> and a 5×6 bale about <b>1,200–1,500 lb</b>.</p><p>Wet baleage weighs up to twice as much. Size, moisture and how tight it was baled make the biggest difference.</p></div>
<div class="author"><span class="av" aria-hidden="true">J</span><p>By <b>[Author name]</b>, [credential] · Reviewed by <b>[Reviewer name]</b>, [extension forage specialist]<br>Updated Dec 11, 2026 · 6 min read</p></div>'''
secs=[('answer','The short answer'),('sizes','Round bale weight by size'),('table','Weight chart: dry hay vs baleage'),('square','Square bale weights'),('changes','What changes the weight'),('estimate','Work out your bale\'s weight'),('weigh','Ways to weigh bales'),('price','What it means for price'),('related','Related guides'),('faq','Questions'),('sources','Sources')]
blocks=[
 blk('answer','The short answer',answer),
 blk('sizes','Round bale weight by size',figs),
 blk('table','Weight chart: dry hay vs baleage',rt),
 blk('square','Square bale weights',sq),
 blk('changes','What changes the weight',changes),
 blk('estimate','Work out your bale\'s weight',est),
 blk('weigh','Ways to weigh bales',weigh),
 blk('price','What it means for price',price,src='Price from the USDA AMS Iowa Hay Report, week ending Dec 11, 2026. Sample.'),
 blk('related','Related guides',rel),
 blk('faq','Questions',faq(qs)),
 blk('sources','Sources','<div class="prose"><p>Bale weight ranges come from university extension forage publications and on-farm bale weighing studies [add citations with links]. Hay prices come from USDA AMS hay reports.</p><p>Found a bale weight that does not fit? <a href="/contact/">Tell us</a>.</p></div>')]
hero=f'''{crumbs(cr)}
<header class="phero"><div class="wrap">
 <p class="kick">GUIDE · HAY</p>
 <h1>How much does a round bale of hay <em>weigh?</em></h1>
 <p class="lede">Round bale weights by size, for dry hay and baleage, with a calculator to estimate your own bales and what bale weight means for the price you pay.</p>
 <p class="upd"><span>Updated <b>Dec 11, 2026</b></span><span>Reviewed by a forage specialist</span><a href="#sources">Sources</a></p>
</div></header>'''
ld=[crumbs_ld(cr),{"@type":"Article","headline":"How much does a round bale of hay weigh?","datePublished":"2026-12-01","dateModified":"2026-12-11","author":{"@type":"Person","name":"[Author name]"},"publisher":{"@type":"Organization","name":"BarnTicker"},"mainEntityOfPage":DOM+path},faq_ld(qs)]
open('out/article.html','w').write(page('article.html','How Much Does a Round Bale of Hay Weigh? (Chart by Size) | BarnTicker','A round bale of dry hay weighs 500–1,500 lb. Weight chart by size for 4×4, 4×5, 5×5 and 5×6 bales, baleage vs dry hay, square bales, and a calculator.',path,ld,hero+'\n'+doc(secs,blocks)))
print('ok')
