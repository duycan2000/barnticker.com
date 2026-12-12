from common import *
S='Oklahoma'; path='/cattle-prices/oklahoma/'
cr=[('Home','/'),('Cattle prices','/cattle-prices/'),(S,path)]
import math
W52=[f'{m}' for m in ['Dec','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']]
labels=weeks(52)
base=series(52,401.10,0.82,6,5.5); base[-2]=398.30
ly=series(52,361.40,0.70,4,4,2)
steers=[('300–400 lb',412,372,465.40,'456.20',chg(5.10)),('400–500 lb',1280,458,438.75,'432.10',chg(4.40)),('500–600 lb',2865,552,401.10,'398.30',chg(2.80)),('600–700 lb',3410,647,368.25,'367.90',chg(0.35)),('700–800 lb',2980,748,344.60,'346.10',chg(-1.50)),('800–900 lb',1520,846,322.85,'323.40',chg(-0.55)),('900–1000 lb',410,938,305.20,'304.00',chg(1.20))]
heif=[('300–400 lb',380,368,418.90,'414.00',chg(4.90)),('400–500 lb',1105,455,402.30,'398.80',chg(3.50)),('500–600 lb',2410,551,366.40,'362.25',chg(4.15)),('600–700 lb',2780,646,340.15,'338.90',chg(1.25)),('700–800 lb',1690,742,320.60,'321.10',chg(-0.50)),('800–900 lb',540,838,302.75,'301.90',chg(0.85))]
def rows(d):
    return [[r[0],f'{r[1]:,}',f'{r[2]:,}',(f'{r[3]:.2f}','avg'),f'${r[3]*r[2]/100:,.0f}',r[5]] for r in d]
H=['WEIGHT','HEAD','AVG WT','AVG $/CWT','$/HEAD','WEEK']
tabs='<div class="tabs" role="tablist" aria-label="Cattle class"><button type="button" role="tab" id="t-st" aria-controls="p-st" aria-selected="true" tabindex="0">Feeder steers</button><button type="button" role="tab" id="t-hf" aria-controls="p-hf" aria-selected="false" tabindex="-1">Feeder heifers</button></div>'
tp=f'<div role="tabpanel" id="p-st" aria-labelledby="t-st">{tbl(None,H,rows(steers),"minw",foot="Weighted average of all Oklahoma auctions reported this week · medium and large 1 · sample")}</div><div role="tabpanel" id="p-hf" aria-labelledby="t-hf" hidden>{tbl(None,H,rows(heif),"minw",foot="Weighted average of all Oklahoma auctions reported this week · medium and large 1 · sample")}</div>'
wts=['3','4','5','6','7','8','9']
slide=cols([f'{w}–{int(w)+1}' for w in wts],[r[3] for r in steers],fmt=lambda v:f'${v:.0f}',hi=2)
slide_html=f'''<div class="pair"><div class="panel" style="padding:18px"><h3 style="margin:0;font-size:16px">Steer price by weight, $/cwt</h3><p class="note" style="margin-top:4px">Hundredweight (cwt) brackets · lighter calves bring more per pound</p>{slide}</div>
<div class="prose"><p>Each extra 100 lb on a steer brought between <b>$18 and $38 less per cwt</b> this week, but more dollars per head. At the average price, a 550 lb steer brought <b>$2,206</b> and a 750 lb steer <b>$2,585</b>.</p><p>So the last 200 lb of gain was worth about <b>$379</b>, or $1.90 per pound. Compare that with your cost of gain before you decide to keep calves longer.</p></div></div>'''
narr='''<blockquote class="narr"><p>Compared to last week, steers and heifers under 600 lb sold 2.00 to 5.00 higher. Yearlings over 700 lb were steady to 2.00 lower. Demand was good for weaned, preconditioned calves.</p><p>Slaughter cows were 1.00 to 3.00 lower on a larger offering as producers culled ahead of winter. Wheat pasture demand helped light calves in the west.</p><footer>USDA AMS Oklahoma weekly cattle auction summary, week ending Dec 11 · sample text</footer></blockquote>
<div class="mix" aria-hidden="true"><span class="a" style="width:46%">Steers 46%</span><span class="b" style="width:36%">Heifers 36%</span><span class="c" style="width:15%">Cows 15%</span><span class="d" style="width:3%"></span></div>
<ul class="mixl"><li><i style="background:var(--tag)"></i>Feeder steers 12,877</li><li><i style="background:var(--straw)"></i>Feeder heifers 8,905</li><li><i style="background:var(--line2)"></i>Slaughter cows 3,790</li><li><i style="background:var(--sunk)"></i>Bulls 610 · total 26,182 head</li></ul>'''
trend=line_chart('ch1','Steers 500–600 lb, Oklahoma weekly average',labels,[('This year',base),('Year ago',ly)],310,410,note='The dashed area is this year. Move across the chart for each week. Sample data.',xlabels=['Dec 2025','Apr 2026','Aug 2026','Dec 2026'])
cows=tbl(None,['GRADE','HEAD','AVG WT','AVG $/CWT','$/HEAD','WEEK'],[
 ['Cows, breaker 75–80%','1,040','1,486',('154.80','avg'),'$2,300',chg(-2.10)],['Cows, boner 80–85%','1,620','1,318',('158.25','avg'),'$2,086',chg(-1.75)],['Cows, lean 85–90%','1,130','1,102',('139.60','avg'),'$1,538',chg(-3.20)],['Bulls, yield grade 1','610','1,895',('192.40','avg'),'$3,646',chg(0.40)]],'minw',foot='Average dressing · sample')
barns=tbl(None,['SALE BARN','TOWN','SALE DAY','LAST HEAD','STEERS 5–6'],[
 ['<a href="#">Red River Stockyards</a>','Oklahoma City','Mon–Tue','8,420',('402.30','avg')],['<a href="#">Cimarron Livestock</a>','Woodward','Thu','3,610',('399.10','avg')],['<a href="#">Washita Valley Auction</a>','Apache','Thu','2,240',('396.80','avg')],['<a href="#">Green Country Sale Barn</a>','Tulsa','Wed','1,980',('403.75','avg')],['<a href="#">Arbuckle Livestock</a>','Ada','Tue','1,605',('398.40','avg')],['<a href="#">Panhandle Cattle Exchange</a>','Guymon','Fri','1,120',('405.60','avg')]],'minw',foot='6 of 14 USDA-reported barns shown · barn names are placeholders · <a href="/livestock-auctions/oklahoma/">All Oklahoma sale barns →</a>')
nb=tbl(None,['STATE','STEERS 5–6','STEERS 7–8','HEIFERS 5–6','WEEK'],[
 ['<b>Oklahoma</b>',('401.10','avg'),'344.60','366.40',chg(2.80)],['<a href="#">Kansas</a>','404.35','347.90','369.10',chg(3.10)],['<a href="#">Texas</a>','392.60','339.20','358.75',chg(1.90)],['<a href="#">Missouri</a>','407.80','349.30','372.20',chg(4.25)],['<a href="#">Arkansas</a>','385.40','331.60','352.10',chg(2.05)],['<a href="#">New Mexico</a>','395.90','341.00','360.30',chg(-0.60)]],'minw',foot='$/cwt, medium and large 1, weekly state averages · sample')
def spark(v):
    lo,hi=min(v),max(v); return '<svg class="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+' '.join(f'{i/(len(v)-1)*100:.1f},{28-(x-lo)/(hi-lo)*26:.1f}' for i,x in enumerate(v))+'"/></svg>'
glance=f'''<dl class="glance">
<div><dt>All cattle and calves, Jan 1</dt><dd>4.55M<small>▼ 2% on 2025 · 10-yr low</small></dd>{spark([5.3,5.2,5.1,5.3,5.0,4.9,4.8,4.85,4.7,4.65,4.55])}</div>
<div><dt>Beef cows, Jan 1</dt><dd>1.86M<small>▼ 3% · rank 3rd in US</small></dd>{spark([2.1,2.08,2.05,2.12,2.03,2.0,1.98,1.97,1.93,1.92,1.86])}</div>
<div><dt>2025 calf crop</dt><dd>1.72M<small>▼ 1% · 92 calves per 100 cows</small></dd>{spark([1.9,1.88,1.85,1.9,1.84,1.82,1.8,1.79,1.75,1.74,1.72])}</div>
</dl><p class="note mt">Sparklines show 2016 to 2026. A smaller herd means fewer calves to sell, which has kept prices high.</p>'''
cond='''<h3>Pasture and range condition, week ending Dec 6</h3>
<div class="cond" role="img" aria-label="Very poor 9%, poor 21%, fair 38%, good 27%, excellent 5%"><span class="vp" style="width:9%">9</span><span class="p" style="width:21%">21%</span><span class="f" style="width:38%">Fair 38%</span><span class="g" style="width:27%">Good 27%</span><span class="e" style="width:5%"></span></div>
<ul class="keyl"><li>Very poor to excellent, % of pasture</li><li>Good and excellent: 32%, down from 41% a year ago</li></ul>
<div class="pair mt"><dl class="kv"><dt>DROUGHT</dt><dd>38% of the state in D1 or worse</dd><dt>WORST AREA</dt><dd>Panhandle and southwest, D2 to D3</dd><dt>WHEAT PASTURE</dt><dd>Fair, grazing started late</dd></dl>
<div class="prose"><p>Dry pasture pushes more cows and light calves to market, which usually weighs on cow prices first. If you need to buy feed, see <a href="/hay-prices/oklahoma/">Oklahoma hay prices</a>.</p></div></div>'''
mo=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
seas=[103,105,107,104,101,99,98,98,97,94,95,99]
season=f'''<div class="panel" style="padding:18px"><h3 style="margin:0;font-size:16px">Steers 500–600 lb, price by month vs the yearly average (100)</h3><p class="note" style="margin-top:4px">Oklahoma, 2016–2025 average</p>{cols(mo,seas,fmt=lambda v:str(v),hi=2,maxv=110)}</div>
<div class="prose mt"><p>Light calves in Oklahoma have brought the most in <b>February and March</b>, about 7% over the yearly average, when wheat pasture buyers are active. They have brought the least in <b>October</b>, when the fall run is largest.</p></div>'''
qs=[('What are cattle prices in Oklahoma this week?','For the week ending Dec 11, 2026, medium and large 1 steers weighing 500–600 lb averaged $401.10 per cwt across Oklahoma auctions, and 700–800 lb steers averaged $344.60.'),
('Where is the biggest cattle auction in Oklahoma?','Oklahoma City has the largest stockyards in the state and one of the largest in the US, often selling 8,000 head or more in a week. The sale barns section lists all USDA-reported barns.'),
('Are Oklahoma cattle prices higher than Kansas or Texas?','This week Oklahoma steers 500–600 lb averaged $401.10, about $3 under Kansas and $8 over Texas. The gap changes week to week with supply and wheat pasture demand.'),
('When is the best time to sell calves in Oklahoma?','Over the last ten years, light calves brought the most in February and March and the least in October. Your own costs and grass decide what is best for you.'),
('How often is this page updated?','Weekly prices update every Friday when USDA releases the Oklahoma weekly summary. Barn results update the night of each sale.')]
secs=[('prices','Prices by weight'),('weight','Price by weight and per head'),('says','What moved the market'),('trend','52-week trend'),('cows','Cull cows and bulls'),('barns','Oklahoma sale barns'),('neighbors','Oklahoma vs nearby states'),('herd','Oklahoma herd at a glance'),('pasture','Pasture and drought'),('season','Best months to sell'),('value','What your cattle would bring'),('faq','Questions'),('sources','Sources and method')]
blocks=[
 blk('prices','Prices by weight',tabs+tp,sub='Week ending Friday, Dec 11, 2026 · 26,182 head at 14 auctions. $/cwt = dollars per 100 lb live weight.',src='Source: USDA AMS Oklahoma Weekly Cattle Auction Summary. Sample figures.'),
 blk('weight','Price by weight and per head',slide_html),
 blk('says','What moved the market',narr),
 blk('trend','52-week trend',trend,sub='Steers 500–600 lb, this year against the same week a year ago.'),
 blk('cows','Cull cows and bulls',cows,sub='Slaughter classes, weekly state average.'),
 blk('barns','Oklahoma sale barns',barns,sub='Barns with a USDA market reporter. Each links to its own report page.'),
 blk('neighbors','Oklahoma vs nearby states',nb),
 blk('herd','Oklahoma herd at a glance',glance,src='Source: USDA NASS Cattle report, Jan 1, 2026, via Quick Stats. Sample figures.'),
 blk('pasture','Pasture and drought',cond,src='Sources: USDA NASS Crop Progress (weekly) and the US Drought Monitor, Dec 8, 2026. Sample.'),
 blk('season','Best months to sell',season,src='Built from 10 years of USDA AMS weekly averages. Each month is divided by that year\'s average.'),
 blk('value','What your cattle would bring',calc_block([('Steers 500–600 lb','401.10',550),('Steers 700–800 lb','344.60',750),('Heifers 500–600 lb','366.40',550),('Heifers 600–700 lb','340.15',645),('Cows, boner','158.25',1320)]),sub='Uses this week\'s Oklahoma averages. Your barn may differ.'),
 blk('faq','Questions',faq(qs)),
 blk('sources','Sources and method','<div class="prose"><p>Weekly prices are the volume-weighted average of all Oklahoma auctions in the USDA AMS weekly summary. Per-head values are average weight times average price.</p><p>Herd numbers come from USDA NASS. Pasture condition and drought come from NASS Crop Progress and the US Drought Monitor.</p><p>Written and checked by <b>[Editor name]</b>. <a href="/methodology/">How we handle the data</a>.</p></div>')]
hero=f'''{crumbs(cr)}
<header class="phero"><div class="wrap">
 <p class="kick">CATTLE PRICES · {S.upper()} · WEEKLY</p>
 <h1>{S} cattle prices <em>this week</em></h1>
 <p class="lede">Feeder steer, heifer and cull cow prices from every USDA-reported auction in {S}, by weight, with the trend, nearby states and the best months to sell.</p>
 <p class="upd"><span>Updated <b>Fri, Dec 11, 2026</b></span><span>From USDA AMS and NASS</span><a href="#sources">How we report</a></p>
 {facts([('STEERS 5–6 CWT','$401.10','▲ 2.80 on the week',True),('STEERS 7–8 CWT','$344.60','▼ 1.50 on the week',False),('HEAD THIS WEEK','26,182','14 auctions',False),('VS YEAR AGO','+11%','steers 5–6 cwt',False)])}
</div></header>'''
ld=[crumbs_ld(cr),{"@type":"Dataset","name":f"{S} weekly cattle auction prices","description":f"Weekly average feeder and slaughter cattle prices by weight for {S} livestock auctions.","url":DOM+path,"temporalCoverage":"2016-01-01/..","spatialCoverage":{"@type":"Place","name":f"{S}, United States"},"isBasedOn":"https://mymarketnews.ams.usda.gov/","creator":{"@type":"Organization","name":"BarnTicker"},"dateModified":"2026-12-11"},faq_ld(qs)]
open('out/state-cattle.html','w').write(page('state-cattle.html',f'{S} Cattle Prices This Week: Steers, Heifers & Cows | BarnTicker',f'{S} cattle market report: feeder steer and heifer prices by weight, cull cows, sale barns, 52-week trend and seasonal pattern. Updated weekly from USDA.',path,ld,hero+'\n'+doc(secs,blocks)))
print('ok')
