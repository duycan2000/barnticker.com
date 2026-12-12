from common import *
from guides_data import *
path='/sheep-goat-prices/'
cr=[('Home','/'),('Sheep and goat prices',path)]
goat=tbl(None,['CLASS','WEIGHT','HEAD','AVG $/CWT','≈ $/HEAD','WEEK'],[
 ['Kids, Selection 1','40–60 lb','1,240',('512.40','avg'),'$256',chg(12.5)],['Kids, Selection 1','60–80 lb','1,860',('468.75','avg'),'$328',chg(8.0)],['Kids, Selection 2','40–60 lb','980',('438.20','avg'),'$219',chg(6.25)],['Kids, Selection 1','80–100 lb','720',('421.30','avg'),'$379',chg(3.5)],['Does/nannies, Selection 1–2','100–150 lb','610',('268.90','avg'),'$336',chg(-2.0)],['Bucks/billies, Selection 1','100–150 lb','230',('312.50','avg'),'$391',chg(1.0)],['Wethers, Selection 1','80–120 lb','190',('398.00','avg'),'$398',chg(4.0)]],'minw',foot='Weighted average of reported sales · head prices are avg weight × avg price · sample')
sheep=tbl(None,['CLASS','WEIGHT','HEAD','AVG $/CWT','≈ $/HEAD','WEEK'],[
 ['Slaughter lambs, Choice and Prime 2–3','90–110 lb','3,420',('268.40','avg'),'$268',chg(-3.2)],['Slaughter lambs, Choice and Prime 2–3','110–130 lb','2,180',('241.75','avg'),'$290',chg(-1.5)],['Hair lambs, Choice 1–2','60–80 lb','1,560',('312.00','avg'),'$218',chg(5.0)],['Feeder lambs, Medium and Large 1–2','60–80 lb','1,140',('318.60','avg'),'$223',chg(2.25)],['Slaughter ewes, Good 2–3','140–180 lb','980',('108.50','avg'),'$174',chg(-4.0)]],'minw',foot='Weighted average of reported sales · sample')
tabs=f'''<div class="tabs" role="tablist" aria-label="Species"><button type="button" role="tab" id="t-gt" aria-controls="p-gt" aria-selected="true" tabindex="0">Goats</button><button type="button" role="tab" id="t-sh" aria-controls="p-sh" aria-selected="false" tabindex="-1">Sheep and lambs</button></div>
<div role="tabpanel" id="p-gt" aria-labelledby="t-gt">{goat}</div><div role="tabpanel" id="p-sh" aria-labelledby="t-sh" hidden>{sheep}</div>'''
lab=weeks(52)
k=series(52,512.4,0.25,18,3.2); k[-2]=499.9
l=series(52,268.4,0.1,9,5,1); l[-2]=271.6
trend=line_chart('ch1','Goat kids Sel. 1 40–60 lb and lambs 90–110 lb, $/cwt',lab,[('Goat kids',k),('Slaughter lambs',l)],200,560,note='Goat prices jump before religious holidays. Sample data.',xlabels=['Dec 2025','Apr 2026','Aug 2026','Dec 2026'])
hol='''<ul class="slist"><li><b>Dec 25</b><span><strong>Christmas</strong>Demand for kids and hair lambs picks up in the two weeks before. Prices this week reflect it.</span></li>
<li><b>Feb–Mar 2027</b><span><strong>Ramadan and Eid al-Fitr</strong>Strong demand for kids and lambs, often the highest prices of spring.</span></li>
<li><b>Mar–May 2027</b><span><strong>Easter, Western and Orthodox</strong>Light kids and milk-fed lambs bring premiums. Orthodox Easter may fall later than Western Easter.</span></li>
<li><b>May 2027</b><span><strong>Eid al-Adha</strong>Buyers want older, heavier lambs and goats that meet the holiday's age rules.</span></li></ul>
<p class="note mt">Holiday dates depend on the calendar of each faith; check exact dates each year. [Editor: confirm 2027 dates before launch.]</p>'''
grades='''<div class="pair"><div>'''+tbl('Meat goat grades',['GRADE','WHAT BUYERS SEE'],[['<b>Selection 1</b>','Thick, well-muscled, best price'],['<b>Selection 2</b>','Average muscle, most common'],['<b>Selection 3</b>','Thin, light muscle, lowest price']])+'''</div><div class="prose"><p>USDA reporters grade goats by muscling, not fat. A Selection 1 kid can bring <b>$70–$80 per cwt more</b> than a Selection 2 kid of the same weight this week.</p><p>Lambs are graded by quality (Choice, Prime) and yield grade 1–5. <a href="/learn/sheep-goat-prices/goat-grades/">Goat grades explained →</a></p></div></div>'''
barns=tbl(None,['AUCTION','STATE','SALE DAY','LAST HEAD','KIDS SEL. 1 40–60'],[['<a href="#">Keystone Livestock Exchange</a>','Pennsylvania','Mon','2,840',('521.00','avg')],['<a href="#">Concho Valley Producers</a>','Texas','Tue','4,150',('488.50','avg')],['<a href="#">Shady Grove Sale Barn</a>','Iowa','Wed (monthly)','1,120',('505.75','avg')],['<a href="#">Middleburg Livestock</a>','Pennsylvania','Tue','960',('534.25','avg')]],'minw',foot='Auctions with USDA sheep and goat reports · placeholder names · sample')
herd='''<dl class="glance"><div><dt>Meat goats, Jan 1</dt><dd>1.95M<small>▼ 2% · Texas has 1 in 3</small></dd></div><div><dt>Sheep and lambs, Jan 1</dt><dd>5.0M<small>▼ 2% on 2025</small></dd></div><div><dt>Lamb crop, 2025</dt><dd>3.0M<small>▼ 3%</small></dd></div></dl>'''
gd='<ul class="cards">'+''.join(card(*x) for x in G if x[0] in ('goats','barns'))+'</ul>'
qs=[('How much is a goat worth right now?','This week a 50 lb Selection 1 meat goat kid averaged about $512 per cwt, or roughly $256 a head, at USDA-reported auctions.'),
('Why do goat prices go up before holidays?','Goat and lamb are traditional at Christmas, Easter and the Eid holidays, so buyers pay more in the weeks before them.'),
('What does Selection 1 mean for goats?','Selection 1 is the best-muscled grade USDA reporters use for meat goats. It brings the highest price per pound.'),
('Where are the biggest goat auctions?','Large weekly goat sales are reported in Pennsylvania and Texas. The auctions section lists those with USDA reports.')]
secs=[('prices','Prices by class and weight'),('trend','52-week trend'),('holidays','Holidays that move prices'),('grades','Goat and lamb grades'),('auctions','Sheep and goat auctions'),('herd','US sheep and goat numbers'),('guides','Guides'),('faq','Questions'),('sources','Sources and method')]
blocks=[blk('prices','Prices by class and weight',tabs,sub='Week ending Fri, Dec 11, 2026, across USDA-reported sheep and goat auctions.',src='Source: USDA AMS sheep and goat auction reports. Sample figures.'),blk('trend','52-week trend',trend),blk('holidays','Holidays that move prices',hol),blk('grades','Goat and lamb grades',grades),blk('auctions','Sheep and goat auctions',barns),blk('herd','US sheep and goat numbers',herd,src='Source: USDA NASS Sheep and Goats report, Jan 1, 2026. Sample.'),blk('guides','Guides',gd),blk('faq','Questions',faq(qs)),blk('sources','Sources and method','<div class="prose"><p>Prices come from USDA AMS auction reports that include sheep or goats. Per-head values are average weight times average price.</p></div>')]
hero=f'''{crumbs(cr)}
<header class="phero"><div class="wrap">
 <!-- TEMPLATE: sheep and goat hub. Primary keyword "goat prices". -->
 <p class="kick">SHEEP AND GOAT PRICES · UNITED STATES · WEEKLY</p>
 <h1>Goat and sheep prices <em>this week</em></h1>
 <p class="lede">What meat goats, lambs and ewes brought at US auctions, by grade and weight, with the holiday calendar that drives demand.</p>
 <p class="upd"><span>Updated <b>Fri, Dec 11, 2026</b></span><span>From USDA AMS and NASS</span><a href="#sources">How we report</a></p>
 {facts([('KIDS SEL. 1, 40–60','$512.40','per cwt · ▲ 12.50',True),('≈ PER KID','$256','50 lb kid',False),('LAMBS 90–110','$268.40','per cwt · ▼ 3.20',False),('NEXT BIG DEMAND','Dec 25','Christmas',False)])}
</div></header>'''
ld=[crumbs_ld(cr),{"@type":"Dataset","name":"US weekly sheep and goat auction prices","url":DOM+path,"description":"Weekly goat and sheep auction prices by grade and weight.","isBasedOn":"https://mymarketnews.ams.usda.gov/","creator":{"@type":"Organization","name":"BarnTicker"},"dateModified":"2026-12-11"},faq_ld(qs)]
open('out/hub-goat.html','w').write(page('hub-goat.html','Goat Prices This Week: Meat Goat & Lamb Auction Prices | BarnTicker','Goat and sheep prices at US auctions by grade and weight, the 52-week trend, the holiday calendar that moves prices, and USDA herd numbers.',path,ld,hero+'\n'+doc(secs,blocks)))
print('ok')
