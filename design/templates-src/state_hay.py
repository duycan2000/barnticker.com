from common import *
S='Iowa'; path='/hay-prices/iowa/'
cr=[('Home','/'),('Hay prices','/hay-prices/'),(S,path)]
hay=tbl(None,['TYPE AND GRADE','PACKAGE','PRICE RANGE','AVG $/TON','WEEK'],[
 ['Alfalfa<span>Supreme, RFV over 185</span>','Large square','245.00–280.00',('262.50','avg'),chg(5.0)],
 ['Alfalfa<span>Premium, RFV 170–185</span>','Large square','210.00–245.00',('228.00','avg'),chg(3.5)],
 ['Alfalfa<span>Good, RFV 150–170</span>','Large round','165.00–200.00',('182.25','avg'),('steady','chg')],
 ['Alfalfa<span>Fair, RFV 130–150</span>','Large round','135.00–165.00',('150.40','avg'),chg(-2.5)],
 ['Grass hay<span>Good</span>','Large round','120.00–150.00',('136.75','avg'),chg(2.0)],
 ['Grass hay<span>Good</span>','Small square','4.50–7.00 /bale',('212.00','avg'),('steady','chg')],
 ['Mixed alfalfa-grass<span>Good</span>','Large round','140.00–170.00',('155.20','avg'),chg(1.25)],
 ['Straw<span>Wheat or oat</span>','Large square','70.00–100.00',('86.00','avg'),chg(-1.0)],
 ['Cornstalks<span>Baled</span>','Large round','55.00–80.00',('66.50','avg'),('steady','chg')]],'minw',foot='Dollars per ton, delivered or FOB barn as reported · sample')
auc=tbl(None,['LOAD','LOADS','BALES','PRICE RANGE','AVG $/TON'],[
 ['Alfalfa, large square<span>RFV 160–190</span>','14','420','195.00–275.00',('231.40','avg')],
 ['Alfalfa, large round<span>RFV 130–160</span>','22','610','140.00–190.00',('166.75','avg')],
 ['Grass, large round','18','505','110.00–155.00',('131.20','avg')],
 ['Grass, small square','6','2,400','5.00–7.50 /bale',('228.00','avg')],
 ['Straw, large square','9','270','75.00–105.00',('88.60','avg')]],'minw',foot='69 loads, 4,205 bales · Northwest Iowa Hay Auction, Wed Dec 9 · placeholder name, sample')
auc_html=f'''<div class="tabs" role="tablist" aria-label="Hay auction"><button type="button" role="tab" id="t-nw" aria-controls="p-nw" aria-selected="true" tabindex="0">Northwest Iowa, Wed</button><button type="button" role="tab" id="t-ea" aria-controls="p-ea" aria-selected="false" tabindex="-1">Eastern Iowa, Sat</button></div>
<div role="tabpanel" id="p-nw" aria-labelledby="t-nw">{auc}</div>
<div role="tabpanel" id="p-ea" aria-labelledby="t-ea" hidden>{tbl(None,['LOAD','LOADS','BALES','PRICE RANGE','AVG $/TON'],[['Alfalfa, large square<span>RFV 150–180</span>','9','270','185.00–250.00',('214.60','avg')],['Grass, large round','15','380','105.00–145.00',('126.90','avg')],['Grass, small square','11','4,100','4.00–6.50 /bale',('196.00','avg')],['Straw, small square','5','2,000','3.50–5.00 /bale',('158.00','avg')]],'minw',foot='40 loads · Eastern Iowa Hay Auction, Sat Dec 5 · placeholder name, sample')}</div>'''
notes='''<blockquote class="narr"><p>Hay trade was active with good demand for high-test alfalfa from dairies. Lower quality and rain-damaged hay met light demand and sold steady to weak. Supply of good grass hay is moderate as cow-calf buyers stock up for winter.</p><footer>USDA AMS Iowa Hay Report, Dec 11, 2026 · sample text</footer></blockquote>
<dl class="kv mt"><dt>DEMAND</dt><dd>Good for dairy-quality alfalfa, light for low tests</dd><dt>SUPPLY</dt><dd>Moderate</dd><dt>TRADE</dt><dd>Active, prices steady to firm</dd></dl>'''
import math
lab=weeks(26)
pr=series(26,228.0,0.9,4,3); pr[-2]=224.5
gr=series(26,136.75,0.62,2.5,4); gr[-2]=134.75
trend=line_chart('ch1','Iowa hay, average $/ton, last 26 weeks',lab,[('Premium alfalfa, large square',pr),('Good grass, large round',gr)],100,260,dec=2,note='Prices rise into winter as hay is fed. Sample data.',xlabels=['Jun 2026','Aug','Oct','Dec 2026'])
grades='''<div class="pair"><div>'''+tbl('Alfalfa and alfalfa-grass',['GRADE','RFV','ADF %','NDF %','CP %'],[['<b>Supreme</b>','over 185','under 27','under 34','over 22'],['<b>Premium</b>','170–185','27–29','34–36','20–22'],['<b>Good</b>','150–170','29–32','36–40','18–20'],['<b>Fair</b>','130–150','32–35','40–44','16–18'],['<b>Utility</b>','under 130','over 35','over 44','under 16']])+'''</div><div>'''+tbl('Grass hay',['GRADE','CRUDE PROTEIN %'],[['<b>Premium</b>','over 13'],['<b>Good</b>','9–13'],['<b>Fair</b>','5–9'],['<b>Utility</b>','under 5']])+'''<div class="prose mt"><p><b>RFV</b> (relative feed value) rolls fiber into one number: higher means cows eat more and get more energy. <b>CP</b> is crude protein. Dairies want Premium and up; beef cows do fine on Good.</p></div></div></div>'''
glance='''<dl class="glance">
<div><dt>Alfalfa hay, 2026</dt><dd>2.31M tons<small>▲ 6% on 2025 · 3.4 tons per acre</small></dd></div>
<div><dt>Other hay, 2026</dt><dd>1.02M tons<small>▼ 4% · 2.1 tons per acre</small></dd></div>
<div><dt>Hay stocks, Dec 1</dt><dd>2.64M tons<small>▲ 3% on a year ago</small></dd></div>
<div><dt>Alfalfa acres cut</dt><dd>680K<small>▲ 2%</small></dd></div>
<div><dt>Price received, Nov</dt><dd>$196<small>per ton, all hay · ▼ $12 on a year</small></dd></div>
<div><dt>US rank</dt><dd>6th<small>alfalfa production</small></dd></div></dl>'''
nb=tbl(None,['STATE','PREMIUM ALFALFA','GOOD ALFALFA','GOOD GRASS','WEEK'],[['<b>Iowa</b>',('228.00','avg'),'182.25','136.75',chg(3.5)],['<a href="#">Nebraska</a>','215.50','168.00','118.40',chg(1.5)],['<a href="#">Minnesota</a>','236.75','189.50','142.10',chg(4.0)],['<a href="#">South Dakota</a>','205.00','162.25','112.60',('steady','chg')],['<a href="#">Missouri</a>','—','176.80','128.30',chg(-1.25)],['<a href="#">Wisconsin</a>','242.10','194.00','148.75',chg(2.5)]],'minw',foot='$/ton, large bales · — means not reported this week · sample')
calc='''<div class="pair"><div class="panel conv" style="padding:18px"><h3 style="margin:0 0 10px">Price per bale to price per ton</h3>
<form class="cform" id="conv" action="/tools/hay-price-per-ton/"><div><label for="h-pr">$ PER BALE</label><input id="h-pr" name="price" type="number" inputmode="decimal" min="0" step="1" value="70"></div><div><label for="h-wt">BALE WEIGHT, LB</label><input id="h-wt" name="weight" type="number" inputmode="numeric" min="20" max="2500" step="10" value="1000"></div></form>
<output id="h-out" for="h-pr h-wt"><b>$140</b> per ton</output><p class="note" style="margin-top:8px">Compare sellers by the ton, not by the bale.</p></div>
<div class="panel" style="padding:18px"><h3 style="margin:0 0 10px">How much hay for the winter</h3>
<form class="cform" id="need" action="/tools/hay-needed/"><div><label for="n-cows">COWS</label><input id="n-cows" type="number" inputmode="numeric" min="1" value="40"></div><div><label for="n-days">DAYS OF FEEDING</label><input id="n-days" type="number" inputmode="numeric" min="1" max="365" value="150"></div><div><label for="n-lb">LB PER COW PER DAY</label><input id="n-lb" type="number" inputmode="decimal" min="5" max="60" value="30"></div><div><label for="n-bw">BALE WEIGHT, LB</label><input id="n-bw" type="number" inputmode="numeric" min="20" max="2500" step="10" value="1000"></div><div><label for="n-waste">WASTE, %</label><input id="n-waste" type="number" inputmode="numeric" min="0" max="50" value="15"></div><div><label for="n-price">$ PER TON</label><input id="n-price" type="number" inputmode="decimal" min="0" value="137"></div></form>
<dl class="kv mt" aria-live="polite"><dt>HAY NEEDED</dt><dd id="n-tons">–</dd><dt>BALES</dt><dd id="n-bales">–</dd><dt>COST</dt><dd id="n-cost">–</dd></dl><p class="note" style="margin-top:8px">A cow eats about 2.5–3% of her body weight in hay a day. Feeding on the ground can waste 20% or more.</p></div></div>'''
cond='''<h3>Pasture and range condition, week ending Dec 6</h3>
<div class="cond" role="img" aria-label="Very poor 4%, poor 12%, fair 35%, good 41%, excellent 8%"><span class="vp" style="width:4%"></span><span class="p" style="width:12%">12%</span><span class="f" style="width:35%">Fair 35%</span><span class="g" style="width:41%">Good 41%</span><span class="e" style="width:8%">8</span></div>
<div class="pair mt"><dl class="kv"><dt>DROUGHT</dt><dd>14% of the state in D1 or worse</dd><dt>WORST AREA</dt><dd>Northwest, D1</dd><dt>TOPSOIL</dt><dd>62% adequate or surplus</dd></dl>
<div class="prose"><p>Most of Iowa went into winter with fair to good pasture, so hay demand from cow-calf buyers is normal. Dry spots in the northwest have more buyers for grass hay.</p></div></div>'''
buy='''<ul class="slist"><li><b>Wed</b><span><strong>Northwest Iowa Hay Auction</strong>Weekly, 12:30 PM. About 70 loads. USDA-reported. <a href="#" style="color:var(--hot)">Results page →</a></span></li>
<li><b>Sat</b><span><strong>Eastern Iowa Hay Auction</strong>Every other Saturday, 10 AM. Small squares and straw. USDA-reported.</span></li>
<li><b>Any day</b><span><strong>Direct from growers</strong>Ask for a forage test and the bale weight. Most growers deliver within 50 miles for a fee.</span></li>
<li><b>Online</b><span><strong>State hay directory</strong>Iowa\'s state agriculture department keeps a list of sellers. Check it before you drive.</span></li></ul>'''.replace("\\'","'")
qs=[('How much is hay in Iowa right now?','For the week ending Dec 11, 2026, premium alfalfa in large squares averaged $228 a ton and good grass hay in large rounds averaged $136.75 a ton in Iowa.'),
('How much is a round bale of hay in Iowa?','At $136.75 a ton, a 1,000 lb round bale of good grass hay works out to about $68. Bale weights vary, so ask the seller what theirs weigh.'),
('Where is the hay auction in Iowa?','Iowa has weekly hay auctions in the northwest and east of the state that report to USDA. The where to buy section lists their sale days.'),
('What RFV do I need for beef cows?','Most beef cows do well on Good hay, RFV 150 or less for alfalfa or 9–13% protein for grass. Dairy cows and young stock need Premium or better.'),
('Is hay cheaper than last year?','All-hay prices received in Iowa were $196 a ton in November, $12 lower than a year earlier, after a larger alfalfa crop.')]
secs=[('prices','Iowa hay prices this week'),('auctions','Hay auction results'),('notes','Market notes'),('trend','Price trend'),('grades','Hay quality grades'),('production','Iowa hay crop and stocks'),('neighbors','Iowa vs nearby states'),('tools','Hay calculators'),('pasture','Pasture and drought'),('buy','Where to buy hay in Iowa'),('faq','Questions'),('sources','Sources and method')]
blocks=[
 blk('prices','Iowa hay prices this week',hay,sub='Week ending Fri, Dec 11, 2026. Large bales in dollars per ton.',src='Source: USDA AMS Iowa Hay Report. Sample figures.'),
 blk('auctions','Hay auction results',auc_html,sub='Load-by-load results from USDA-reported hay auctions in Iowa.'),
 blk('notes','Market notes',notes),
 blk('trend','Price trend',trend),
 blk('grades','Hay quality grades',grades,src='USDA hay market news quality guidelines for alfalfa and grass hay.'),
 blk('production','Iowa hay crop and stocks',glance,src='Source: USDA NASS Crop Production Annual, Dec 1 Hay Stocks and Agricultural Prices, via Quick Stats. Sample figures.'),
 blk('neighbors','Iowa vs nearby states',nb),
 blk('tools','Hay calculators',calc,sub='Turn a bale price into a ton price, and plan how much hay your herd needs.'),
 blk('pasture','Pasture and drought',cond,src='Sources: USDA NASS Crop Progress and the US Drought Monitor, Dec 8, 2026. Sample.'),
 blk('buy','Where to buy hay in Iowa',buy,src='Auction days checked with each auction on Dec 10, 2026. Placeholder names.'),
 blk('faq','Questions',faq(qs)),
 blk('sources','Sources and method','<div class="prose"><p>Weekly prices come from the USDA AMS Iowa Hay Report and are shown as reported, by type, grade and bale package. Auction results come from USDA reports for each auction.</p><p>Production, stocks and prices received come from USDA NASS. We never average across bale types, because a small square and a large round are not the same product.</p><p>Written and checked by <b>[Editor name]</b>.</p></div>')]
hero=f'''{crumbs(cr)}
<header class="phero"><div class="wrap">
 <p class="kick">HAY PRICES · {S.upper()} · WEEKLY</p>
 <h1>{S} hay prices <em>this week</em></h1>
 <p class="lede">Alfalfa, grass hay and straw prices in {S} by grade and bale, with hay auction results, quality grades, the state crop and tools to price a bale.</p>
 <p class="upd"><span>Updated <b>Fri, Dec 11, 2026</b></span><span>From USDA AMS and NASS</span><a href="#sources">How we report</a></p>
 {facts([('PREMIUM ALFALFA','$228','per ton · ▲ 3.50',True),('GOOD GRASS, ROUND','$136.75','per ton · ▲ 2.00',False),('HAY AUCTION LOADS','69','Wed Dec 9',False),('STOCKS DEC 1','2.64M','tons · ▲ 3%',False)])}
</div></header>'''
ld=[crumbs_ld(cr),{"@type":"Dataset","name":f"{S} weekly hay prices","description":f"Weekly hay prices in {S} by type, quality grade and bale package.","url":DOM+path,"spatialCoverage":{"@type":"Place","name":f"{S}, United States"},"isBasedOn":"https://mymarketnews.ams.usda.gov/","creator":{"@type":"Organization","name":"BarnTicker"},"dateModified":"2026-12-11"},faq_ld(qs)]
open('out/state-hay.html','w').write(page('state-hay.html',f'{S} Hay Prices This Week: Alfalfa, Grass & Auction Results | BarnTicker',f'{S} hay prices per ton by grade and bale, hay auction results, quality grades, crop and stocks, plus bale-to-ton and winter hay calculators. From USDA.',path,ld,hero+'\n'+doc(secs,blocks)))
print('ok')
