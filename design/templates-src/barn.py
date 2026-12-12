from common import *
B='Cedar Bluff Livestock Auction'; T='Cedar Bluff'; S='South Dakota'
path='/livestock-auctions/south-dakota/cedar-bluff/'
cr=[('Home','/'),('Livestock auctions','/livestock-auctions/'),(S,'/livestock-auctions/south-dakota/'),(T,path)]
W=['Sep 21','Sep 28','Oct 5','Oct 12','Oct 19','Oct 26','Nov 2','Nov 9','Nov 16','Nov 23','Nov 30','Dec 7']
st=[368.5,372,370.25,377.5,381,379.75,386.5,390,388.25,394.5,398.5,401.25]
hf=[338,341.5,340,345.75,349,348.5,354,357.25,356,361.5,365.75,368.9]
rc=[2150,2480,2890,3420,4210,4680,4390,3960,3510,2240,2905,3266]
ry=[2300,2610,3050,3700,4520,4800,4410,4100,3720,2600,3150,3580]
steers=[('300–400 lb',24,'345–395',372,'440.00–478.00',461.85),('400–500 lb',96,'405–495',455,'418.00–452.50',436.10),('500–600 lb',248,'505–595',556,'388.00–415.00',401.25),('600–700 lb',412,'605–695',648,'362.00–382.75',371.40),('700–800 lb',386,'702–798',751,'338.50–356.00',347.00),('800–900 lb',208,'805–890',842,'318.00–331.50',325.15)]
heifers=[('400–500 lb',88,'410–495',462,'392.00–420.00',405.60),('500–600 lb',236,'502–598',553,'358.00–382.50',368.90),('600–700 lb',344,'605–698',651,'336.00–352.00',343.25),('700–800 lb',268,'705–790',744,'318.50–332.00',322.75),('800–900 lb',118,'802–880',835,'299.00–311.00',304.80)]
cows=[('Breaker 75–80% lean<span>average dressing</span>',142,'1,350–1,780','1,512','148.00–162.00',155.20),('Boner 80–85% lean<span>average dressing</span>',286,'1,180–1,520','1,322','152.00–166.50',159.10),('Lean 85–90% lean<span>average dressing</span>',196,'960–1,340','1,148','128.00–148.00',140.35),('Lean 85–90% lean<span>low dressing</span>',64,'940–1,260','1,072','112.00–128.00',120.50)]
bulls=[('Yield grade 1<span>average dressing</span>',98,'1,620–2,240','1,905','178.00–204.00',190.25),('Yield grade 1<span>high dressing</span>',52,'1,700–2,150','1,938','198.00–215.00',206.40)]
def rep(rows,first='WEIGHT'):
    return tbl(None,[first,'HEAD','WT RANGE','AVG WT','PRICE RANGE','AVG $/CWT'],[[r[0],r[1],r[2],f'{r[3]}' if isinstance(r[3],str) else f'{r[3]:,}',r[4],(f'{r[5]:.2f}','avg')] for r in rows],'minw')
panels=[('steers','Feeder steers',rep(steers),'Medium and large 1'),('heifers','Feeder heifers',rep(heifers),'Medium and large 1'),('cows','Slaughter cows',rep(cows,'GRADE'),'By lean grade and dressing'),('bulls','Slaughter bulls',rep(bulls,'GRADE'),'By yield grade and dressing')]
tabs='<div class="tabs" role="tablist" aria-label="Cattle class">'+''.join(f'<button type="button" role="tab" id="t-{k}" aria-controls="p-{k}" aria-selected="{"true" if i==0 else "false"}" tabindex="{0 if i==0 else -1}">{n}</button>' for i,(k,n,_,_) in enumerate(panels))+'</div>'
tabp=''.join(f'<div role="tabpanel" id="p-{k}" aria-labelledby="t-{k}"{" hidden" if i else ""}><p class="note" style="margin:0 0 8px">{d} · price per hundredweight</p>{t}</div>' for i,(k,n,t,d) in enumerate(panels))
secs=[('report','Latest market report'),('says','What the report says'),('trend','Price trend'),('receipts','Head count by sale'),('schedule','Sale days'),('weather','Sale-day weather'),('nearby','Nearby sale barns'),('value','What your cattle would bring'),('location','Where it is'),('selling','Before you sell'),('faq','Questions'),('sources','Sources and method')]
qs=[(f'When is the {B} sale?','USDA has reported a sale here on Monday in each of the last 12 weeks, so the next sale is likely Monday, Dec 14. Start times, special sales and holiday breaks are set by the barn, so check its own website before you haul.'),
(f'Where can I see today\'s {T} sale results?','The USDA reporter posts the market report the evening of the sale. This page updates when that report is released, usually by 8 PM Central on sale day.'),
(f'How many cattle sell at {B} each week?','In the last 12 sales the barn sold between 2,150 and 4,680 head, with the biggest runs in late October. The Dec 7 sale had 3,266 head.'),
('What did 500–600 lb steers bring at the last sale?','At the Dec 7 sale, medium and large 1 steers weighing 500–600 lb averaged $401.25 per hundredweight, $2.75 more than the week before.'),
('Can I watch or bid online?','Check the barn\'s own website for its video or online bidding service. The link is under Where it is on this page.')]
facts_html=facts([('LAST SALE','Dec 7','Monday · 3,266 head',False),('STEERS 5–6 CWT','$401.25','▲ 2.75 on the week',True),('VS YEAR AGO','−9%','head sold, 3,580 a year ago',False),('NEXT SALE','Dec 14','Mon · expected from USDA reports',False)])
hero=f'''{crumbs(cr)}
<header class="phero"><div class="wrap">
 <p class="kick">SALE BARN · {T.upper()}, {S.upper()} · USDA-REPORTED</p>
 <h1>{B} <em>market report</em></h1>
 <p class="lede">Prices from every sale at {B}, broken down by class and weight, plus sale days, head counts and how this barn compares with others nearby.</p>
 <p class="upd"><span>Updated <b>Dec 7, 2026, 7:42 PM CT</b></span><span>From the USDA AMS sale report</span><a href="#sources">How we report</a></p>
 {facts_html}
</div></header>'''
mix='''<div class="mix" aria-hidden="true"><span class="a" style="width:42%">Steers 42%</span><span class="b" style="width:32%">Heifers 32%</span><span class="c" style="width:21%">Cows 21%</span><span class="d" style="width:5%">5%</span></div>
<ul class="mixl"><li><i style="background:var(--tag)"></i>Feeder steers 1,374</li><li><i style="background:var(--straw)"></i>Feeder heifers 1,054</li><li><i style="background:var(--line2)"></i>Slaughter cows 688</li><li><i style="background:var(--sunk)"></i>Slaughter bulls 150</li></ul>'''
narr=f'''<blockquote class="narr"><p>Compared to last week, feeder steers 500–700 lb sold 3.00 to 6.00 higher and heavier weights steady to 2.00 higher. Feeder heifers were 4.00 to 7.00 higher. Slaughter cows sold 2.00 to 4.00 lower and bulls were steady.</p><p>Demand was good for weaned calves with shots and moderate for fleshy cattle. Near 72% of the feeder supply weighed over 600 lb.</p><footer>USDA AMS reporter's comments, Dec 7 sale · sample text</footer></blockquote>
<h3>What sold</h3>{mix}'''
trend=line_chart('ch1',f'Medium and large 1, 500–600 lb, last 12 sales',W,[('Steers',st),('Heifers',hf)],330,410,note='Move across the chart to read each sale. Sample data.')
rcp=f'''<div class="panel days"><h3 style="margin:0;font-size:16px">Head sold per sale</h3><p class="note" style="margin-top:4px">Bars: this season · dashed line: same week a year ago</p>{cols(W,rc,ref=ry)}</div>
<div class="prose mt"><p>The fall run peaked on <b>Oct 26 with 4,680 head</b>. Runs this season are running about 6% behind last year, which matches the smaller calf crop across the state.</p></div>'''
cal_days=''.join(f'<span class="h">{d}</span>' for d in 'SMTWTFS')+'<span class="x"></span><span class="x"></span>'
for d in range(1,32):
    c={7:'s',14:'sp',21:'sp',28:'sp'}.get(d,'')
    if d==12: c+=' today'
    lab={7:'Dec 7, USDA-reported sale',14:'Dec 14, expected',21:'Dec 21, expected',28:'Dec 28, expected',12:'Dec 12, today'}.get(d)
    cal_days+=f'<span class="{c.strip()}"'+(f' title="{lab}"' if lab else '')+f'>{d}</span>'
sched=f'''<div class="pair"><div class="panel" style="padding:18px"><h3 style="margin:0">December 2026</h3><div class="month" role="img" aria-label="December 2026: USDA-reported sale Dec 7, sales expected Dec 14, 21 and 28">{cal_days}</div>
<ul class="keyl"><li><i></i>USDA-reported sale</li><li><i class="sp"></i>Expected, from past reports</li></ul></div>
<ul class="slist"><li><b>Monday</b><span><strong>12 of the last 12 sales</strong>Every USDA report for this barn since Sep 21 is from a Monday sale.</span></li>
<li><b>Last report</b><span><strong>Mon, Dec 7 · 3,266 head</strong>Released 7:42 PM CT the same evening.</span></li>
<li><b>Next</b><span><strong>Mon, Dec 14 (expected)</strong>Holiday weeks often skip a sale. Check the barn's own site for start times and special sales.</span></li>
<li><b>Reports</b><span><strong>Weekly, all year</strong>Fewer head sell from January to July, so some weeks show a short report.</span></li></ul></div>'''
wx='''<div class="wx"><div><h3>SUN DEC 13 · HAUL DAY</h3><p class="t">38°<small> / 19°</small></p><p>Partly sunny. NW wind 10–15 mph. 20% chance of light snow after dark.</p></div>
<div class="sale"><h3>MON DEC 14 · SALE DAY</h3><p class="t">31°<small> / 14°</small></p><p>Mostly cloudy and cold. N wind 10–20 mph, wind chill near 5° at morning check-in.</p></div>
<div><h3>TUE DEC 15</h3><p class="t">40°<small> / 22°</small></p><p>Sunny and lighter wind. Better for hauling home.</p></div></div>
<div class="prose mt"><p>Bed trailers well and plan for a slower unload in the cold. Forecast for the barn's location, refreshed every few hours.</p></div>'''
near=tbl(None,['SALE BARN','DISTANCE','SALE DAY','LAST HEAD','STEERS 5–6','WEEK'],[
 ['<a href="#">Missouri Slope Livestock</a><span>Mobridge, SD</span>','95 mi','Wed','2,410',('398.50','avg'),chg(4.25)],
 ['<a href="#">Prairie Junction Sale Barn</a><span>Philip, SD</span>','88 mi','Tue','3,905',('403.00','avg'),chg(3.5)],
 ['<a href="#">James Valley Livestock</a><span>Mitchell, SD</span>','150 mi','Thu','2,880',('396.75','avg'),chg(2.0)],
 ['<a href="#">Black Hills Stockyards</a><span>Belle Fourche, SD</span>','190 mi','Fri','1,760',('405.50','avg'),chg(-1.25)]],'minw',foot='Barn names are placeholders · latest USDA report for each barn · sample')
loc='''<div class="pair"><div><dl class="kv"><dt>TOWN</dt><dd>Cedar Bluff, South Dakota</dd><dt>REPORTED BY</dt><dd>USDA AMS, Sioux Falls office</dd><dt>BARN WEBSITE</dt><dd><a href="#" rel="nofollow">Official site →</a></dd></dl>
<div class="prose mt"><p>We show the barn's name and town as they appear in the USDA report. For start times, consignment deadlines, directions and online bidding, use the barn's own website.</p></div></div>
<div class="panel" style="padding:18px"><h3 style="margin:0 0 10px;font-size:16px">Where it is</h3><svg viewBox="0 0 300 170" role="img" aria-label="Rough location of Cedar Bluff in central South Dakota" style="width:100%;height:auto"><path d="M20 20 H280 V150 H20 Z" fill="var(--sunk)" stroke="var(--line2)"/><path d="M150 20 C140 60 165 90 150 150" fill="none" stroke="var(--mute)" stroke-dasharray="4 4"/><circle cx="138" cy="86" r="7" fill="var(--tag)"/><text x="148" y="80" fill="var(--ink)" font-family="Chivo Mono,monospace" font-size="12">Cedar Bluff</text><text x="30" y="142" fill="var(--mute)" font-family="Chivo Mono,monospace" font-size="11">SOUTH DAKOTA</text><text x="160" y="142" fill="var(--mute)" font-family="Chivo Mono,monospace" font-size="10">Missouri River</text></svg><p class="note" style="margin-top:8px">Town location only. <a href="#" style="color:var(--hot)">Open Cedar Bluff in maps →</a></p></div></div>'''
selling='''<ol class="check">
<li><span><b>Consign ahead.</b>Most barns want head count, class and weights a few days before the sale. Ask the barn for its deadline.</span></li>
<li><span><b>Arrive early.</b>Late loads usually sell at the end, when many buyers have filled their orders.</span></li>
<li><span><b>Bring vaccination records.</b>Across USDA-reported South Dakota barns this fall, weaned calves with shots sold $8–$15/cwt over calves sold off the cow. Sample.</span></li>
<li><span><b>Check brand rules.</b>South Dakota requires a brand inspection before cattle change owners west of the Missouri River.</span></li>
<li><span><b>Know what comes off the check.</b>Commission, yardage, insurance and the $1/head beef checkoff. Ask the barn for its current rates.</span></li></ol>'''
blocks=[
 blk('report','Latest market report',tabs+tabp,sub='Monday, Dec 7, 2026 · 3,266 head. Prices in dollars per hundredweight (cwt) of live weight.',src='Source: USDA AMS Market News, Cedar Bluff Livestock Auction report, Dec 7, 2026. Sample figures.'),
 blk('says','What the report says',narr,src='The reporter\'s comments are copied from the USDA report. Head counts by class are added up from the report rows.'),
 blk('trend','Price trend',trend,sub='Weighted average for the most traded weight, sale by sale.'),
 blk('receipts','Head count by sale',rcp),
 blk('schedule','Sale days',sched,sub='Worked out from the dates of USDA reports for this barn.',src='Source: dates of USDA AMS reports for this barn, last 12 weeks. Sale days can change; the barn\'s own site has the final word.'),
 blk('weather','Sale-day weather',wx,src='Source: National Weather Service forecast for the barn\'s location, Dec 12, 2026, 6 PM. Sample.'),
 blk('nearby','Nearby sale barns',near,sub='Other USDA-reported barns within 200 miles, by distance from Cedar Bluff.'),
 blk('value','What your cattle would bring',calc_block([('Steers 500–600 lb','401.25',550),('Steers 700–800 lb','347.00',750),('Heifers 500–600 lb','368.90',550),('Heifers 700–800 lb','322.75',745),('Cows, boner','159.10',1320),('Bulls, YG 1','190.25',1900)]),sub='Starts from this barn\'s Dec 7 averages. Change any number to fit your cattle.'),
 blk('location','Where it is',loc,src='Name and town from the USDA AMS report. Placeholder barn.'),
 blk('selling','Before you sell',selling,sub='What to sort out before sale day at any South Dakota sale barn.'),
 blk('faq','Questions',faq(qs)),
 blk('sources','Sources and method','<div class="prose"><p>Prices, head counts and the reporter\'s comments come from the USDA AMS Market News report for this barn. We publish each report the night it is released and never fill in a missing sale.</p><p>Weather comes from the National Weather Service. Sale days are worked out from the dates of USDA reports. We do not copy prices, schedules or photos from the barn\'s own website; we link to it instead.</p><p>Written and checked by <b>[Editor name]</b>. Found a mistake? <a href="/contact/">Tell us</a>.</p></div>')]
body=hero+'\n'+doc(secs,blocks)
ld=[crumbs_ld(cr),{"@type":"LocalBusiness","@id":DOM+path+"#barn","name":B,"address":{"@type":"PostalAddress","addressLocality":T,"addressRegion":"SD","addressCountry":"US"},"sameAs":["[barn official site]"],"url":DOM+path},
 {"@type":"Event","name":"Weaned calf special sale","startDate":"2026-12-14T10:00-06:00","eventStatus":"https://schema.org/EventScheduled","eventAttendanceMode":"https://schema.org/MixedEventAttendanceMode","location":{"@id":DOM+path+"#barn"},"organizer":{"@id":DOM+path+"#barn"}},
 faq_ld(qs)]
open('out/barn.html','w').write(page('barn.html',f'{B} Market Report & Cattle Prices | BarnTicker',f'Latest {B} ({T}, SD) market report: steer, heifer, cow and bull prices by weight, head counts, sale days and nearby barns. From USDA AMS.',path,ld,body))
print('barn ok')
