from common import *
path='/hay-auctions/rock-valley-ia/'
N='Northwest Iowa Hay Auction'
cr=[('Home','/'),('Hay prices','/hay-prices/'),('Hay auctions','/hay-auctions/'),(N,path)]
res=tbl(None,['DESCRIPTION','LOADS','BALES','TEST (RFV/CP)','PRICE RANGE','AVG $/TON'],[
 ['Alfalfa, large square<span>Supreme</span>','4','120','190–205 RFV','255.00–275.00',('264.10','avg')],['Alfalfa, large square<span>Premium</span>','10','300','170–184 RFV','215.00–250.00',('231.40','avg')],['Alfalfa, large round<span>Good</span>','14','390','150–165 RFV','160.00–190.00',('174.60','avg')],['Alfalfa, large round<span>Fair</span>','8','220','130–148 RFV','140.00–160.00',('151.20','avg')],['Grass, large round<span>Good</span>','18','505','9–12% CP','110.00–155.00',('131.20','avg')],['Grass, small square<span>Good</span>','6','2,400','10–11% CP','5.00–7.50 /bale',('228.00','avg')],['Straw, large square','9','270','—','75.00–105.00',('88.60','avg')]],'minw',foot='Wed Dec 9, 2026 · 69 loads · placeholder name, sample figures')
lab=['Oct 14','Oct 21','Oct 28','Nov 4','Nov 11','Nov 18','Nov 25','Dec 2','Dec 9']
p=[214.5,218.0,216.75,221.3,224.0,222.6,226.9,228.6,231.4]; g=[119.4,121.0,122.75,124.1,126.3,125.8,128.0,129.4,131.2]
trend=line_chart('ch1','Premium alfalfa and good grass, avg $/ton by sale',lab,[('Premium alfalfa, large square',p),('Good grass, large round',g)],100,250,note='Last 9 sales. Sample data.')
loads=f'''<div class="panel" style="padding:18px"><h3 style="margin:0;font-size:16px">Loads sold per sale</h3>{cols(lab,[48,52,61,66,72,70,55,64,69],hi=8)}</div>'''
narr='''<blockquote class="narr"><p>Supply was moderate with good demand for tested dairy-quality alfalfa. Rain-damaged and untested hay sold slow and lower. Grass hay sold steady to firm with cow-calf buyers active ahead of colder weather.</p><footer>USDA AMS hay auction report, Dec 9 · sample text</footer></blockquote>'''
bytest=f'''<div class="pair"><div class="panel" style="padding:18px"><h3 style="margin:0;font-size:16px">Alfalfa price by RFV test, $/ton</h3>{cols(['130–149','150–169','170–184','185+'],[151.2,174.6,231.4,264.1],fmt=lambda v:f'${v:.0f}',hi=3)}</div>
<div class="prose"><p>Hay with a forage test of <b>RFV 170 or more brought $57 a ton more</b> than hay testing 150–169. Untested loads sold at the bottom of each range.</p><p>Bring a lab test from a certified forage lab if you are selling. <a href="/learn/hay-prices/hay-quality-grades/">What RFV means →</a></p></div></div>'''
sched='''<ul class="slist"><li><b>Every Wed</b><span><strong>Regular hay sale</strong>Sale day worked out from USDA report dates over the last 12 months. Weekly from October to April, every other week in summer.</span></li><li><b>Next sale</b><span><strong>Wed Dec 16</strong>Last sale before the holiday break. Sales start again Jan 6, 2027.</span></li></ul>'''
near=tbl(None,['HAY AUCTION','DISTANCE','LAST SALE','PREMIUM ALFALFA','GOOD GRASS'],[['<a href="/hay-auctions/dakota-corsica-sd/">Dakota Hay Auction</a><span>South Dakota</span>','140 mi','Dec 9',('208.75','avg'),'109.40'],['<a href="/hay-auctions/pipestone-mn/">Pipestone Hay and Straw Auction</a><span>Minnesota</span>','95 mi','Dec 8',('224.10','avg'),'126.50']],'minw',foot='$/ton · sample')
qs=[(f'When is the {N}?','Hay sales are held on Wednesdays, weekly from fall through spring, going by USDA report dates. Check the auction\'s own website before you haul.'),
(f'What did hay bring at the last {N}?','At the Dec 9 sale, premium alfalfa in large squares averaged $231.40 a ton and good grass hay in large rounds $131.20 a ton.'),
('Do I need a hay test to sell?','It is not required, but tested hay sold for more at this auction. Loads with RFV 170 or more averaged $57 a ton more than RFV 150–169.')]
secs=[('results','Latest hay auction results'),('notes','Market notes'),('trend','Price trend'),('test','Price by hay test'),('loads','Loads sold'),('schedule','Sale days'),('nearby','Nearby hay auctions'),('faq','Questions'),('sources','Sources and method')]
blocks=[blk('results','Latest hay auction results',res,sub='Wednesday, Dec 9, 2026 · 69 loads.',src='Source: USDA AMS hay auction report. Sample figures.'),blk('notes','Market notes',narr),blk('trend','Price trend',trend),blk('test','Price by hay test',bytest),blk('loads','Loads sold',loads),blk('schedule','Sale days',sched),blk('nearby','Nearby hay auctions',near),blk('faq','Questions',faq(qs)),
 blk('sources','Sources and method','<div class="prose"><p>Results come from the USDA AMS report for this auction. Name and town follow the USDA report. We link to the auction\'s own website and do not copy its schedule or photos.</p><p class="note">Official site: <a href="#">[auction website]</a></p></div>')]
hero=f'''{crumbs(cr)}
<header class="phero"><div class="wrap">
 <!-- TEMPLATE: hay auction page /hay-auctions/{{name}}-{{state}}/. H1 = "{{Auction name}} results". Primary keyword is the auction name (e.g. "rock valley hay auction"). -->
 <p class="kick">HAY AUCTION · IOWA · USDA-REPORTED</p>
 <h1>{N} <em>results</em></h1>
 <p class="lede">Load-by-load hay prices from every reported sale, by type, bale and forage test, with the price trend and nearby hay auctions.</p>
 <p class="upd"><span>Updated <b>Wed, Dec 9, 2026</b></span><span>From the USDA AMS hay auction report</span><a href="#sources">How we report</a></p>
 {facts([('LAST SALE','Dec 9','69 loads',False),('PREMIUM ALFALFA','$231.40','per ton · ▲ 2.80',True),('GOOD GRASS, ROUND','$131.20','per ton · ▲ 1.80',False),('NEXT SALE','Dec 16','Wednesday',False)])}
</div></header>'''
ld=[crumbs_ld(cr),{"@type":"Dataset","name":f"{N} results","url":DOM+path,"description":"Hay auction results by load from USDA AMS reports.","isBasedOn":"https://mymarketnews.ams.usda.gov/","creator":{"@type":"Organization","name":"BarnTicker"},"dateModified":"2026-12-09"},faq_ld(qs)]
open('out/hay-auction.html','w').write(page('hay-auction.html',f'{N} Results & Hay Prices | BarnTicker',f'Latest {N} results: alfalfa and grass hay prices per ton by bale and forage test, price trend, sale days and nearby hay auctions.',path,ld,hero+'\n'+doc(secs,blocks)))
print('ok')
