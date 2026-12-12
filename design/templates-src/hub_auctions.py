from common import *
from guides_data import *
path='/livestock-auctions/'
cr=[('Home','/'),('Livestock auctions',path)]
B=[('Cedar Bluff Livestock Auction','SD','Cedar Bluff','Mon',3266,401.25,'/livestock-auctions/south-dakota/cedar-bluff/'),('Prairie Junction Sale Barn','SD','Philip','Tue',3905,403.00,'#'),('Missouri Slope Livestock','SD','Mobridge','Wed',2410,398.50,'#'),('Red River Stockyards','OK','Oklahoma City','Mon–Tue',8420,402.30,'#'),('Big Sky Livestock Market','NE','Bassett','Fri',2980,414.20,'#'),('Loess Hills Livestock','IA','Denison','Thu',2210,409.80,'#'),('Shady Grove Sale Barn','IA','Kalona','Wed',1640,405.10,'#'),('Ozark Regional Stockyards','MO','Springfield','Mon',3510,407.25,'#'),('Llano Estacado Auction','NM','Clovis','Thu',2760,395.40,'#'),('Concho Valley Producers','TX','San Angelo','Tue',1890,389.60,'#'),('Keystone Livestock Exchange','PA','New Holland','Mon, Thu',1320,384.10,'#'),('Prairie State Sale Barn','IL','Fairview','Tue',1470,403.90,'#')]
cnt={'SD':6,'IA':7,'NE':3,'IL':2,'TX':1,'NM':1,'MO':2,'AR':1,'PA':3,'IN':1,'OK':3,'KS':4,'KY':4,'TN':3,'VA':2,'MT':2,'WY':1,'CO':2,'AL':2,'MS':1}
cal='''<ul class="slist">
<li><b>Mon Dec 14</b><span><strong>5 sales</strong><a href="/livestock-auctions/south-dakota/cedar-bluff/">Cedar Bluff</a> weaned calf special (1,800 consigned), Oklahoma City, Springfield MO, New Holland PA, Torrington WY.</span></li>
<li><b>Tue Dec 15</b><span><strong>4 sales</strong>Philip SD, San Angelo TX, Fairview IL, Oklahoma City (day 2).</span></li>
<li><b>Wed Dec 16</b><span><strong>3 sales</strong>Mobridge SD, Kalona IA, Searcy AR.</span></li>
<li><b>Thu Dec 17</b><span><strong>4 sales</strong>Denison IA, Clovis NM, New Holland PA, West Point NE bred cow sale.</span></li>
<li><b>Fri Dec 18</b><span><strong>3 sales</strong>Bassett NE, Hub City SD, Fort Pierre SD.</span></li></ul>'''
rows=[[f'<a href="{u}">{n}</a><span>{t}, {s}</span>',d,f'{h:,}',(f'{p:.2f}','avg')] for n,s,t,d,h,p,u in B]
dirt=tbl(None,['SALE BARN','SALE DAY','LAST HEAD','STEERS 5–6 $/CWT'],rows,'minw',foot='12 of 51 USDA-reported barns shown · barn names are placeholders · sample')
filt='<div class="filt" role="group" aria-label="Filter sale barns by state" data-for="blist" data-unit="barns">'+''.join(f'<button type="button" data-cat="{k}" aria-pressed="{"true" if k=="all" else "false"}">{n}</button>' for k,n in [('all','All')]+[(s,STN[s]) for s in ['IA','NE','OK','SD','TX']])+'<span class="note" id="blist-n" aria-live="polite" style="align-self:center;margin-left:6px">12 barns</span></div>'
blist='<ul class="cards" id="blist">'+''.join(f'<li data-cat="{s}"><a class="card" href="{u}"><p class="kick">{STN[s].upper()} · {d.upper()}</p><h3>{n}</h3><p>{t}, {s} · last sale {h:,} head</p><p class="meta"><span>Steers 5–6 <b>${p:.2f}</b></span></p></a></li>' for n,s,t,d,h,p,u in B)+'</ul>'
big=sorted(B,key=lambda x:-x[4])[:8]
runs=f'''<div class="panel" style="padding:18px"><h3 style="margin:0;font-size:16px">Head sold at the last sale, biggest 8 barns</h3>{cols([b[2] if len(b[2])<=9 else b[2].split()[0] for b in big],[b[4] for b in big],hi=0)}</div>'''
how='''<ol class="steps"><li><b>Consign</b><span>Call the barn before sale day with your head count and class so your cattle get a place in the sale order.</span></li><li><b>Haul and check in</b><span>Cattle are unloaded, sorted, weighed and, in brand states, inspected.</span></li><li><b>Sell in the ring</b><span>Lots sell by the hundredweight to the highest bidder, in person or online.</span></li><li><b>Get paid</b><span>The barn takes out commission, yardage and the $1 beef checkoff and pays you, often the same day.</span></li></ol>
<div class="prose mt"><p>A USDA market reporter attends many sales and publishes the results that evening. Those reports are what this site shows.</p></div>'''
gd='<ul class="cards">'+''.join(card(*x) for x in G if x[0] in ('barns','cattle'))+'</ul>'
qs=[('What is a livestock auction?','A livestock auction, or sale barn, is a market where cattle, sheep, goats and hogs are sold to the highest bidder, usually once or twice a week.'),
('How do I find livestock auctions near me?','Use the map or the state filter on this page. Each barn page shows its sale day, town and the latest USDA report.'),
('What sells at a sale barn?','Most barns sell feeder calves, yearlings, cull cows and bulls. Some also hold special sales for bred cows, sheep and goats, or hogs.'),
('Are sale barn results public?','Yes for barns with a USDA market reporter. USDA publishes their results as public reports, usually the evening of the sale.')]
secs=[('week','Sales this week'),('map','Sale barns by state'),('barns','Find a sale barn'),('compare','Compare barn prices'),('runs','Biggest runs'),('how','How a sale barn works'),('guides','Guides'),('faq','Questions'),('sources','Sources and method')]
blocks=[blk('week','Sales this week',cal,sub='Regular and special sales from Mon Dec 14 to Fri Dec 18.',src='Sale days are worked out from the dates of past USDA reports for each barn. Specials come from USDA report notes. Call before you haul.'),
 blk('map','Sale barns by state',tilemap(cnt,'/livestock-auctions/','Number of USDA-reported sale barns by state',fmt=lambda v:str(v),unit=' barns',none='No reported barn'),sub='Number of barns with a USDA market report. Select a state.'),
 blk('barns','Find a sale barn',filt+blist),
 blk('compare','Compare barn prices',dirt,sub='Latest sale at each barn, medium and large 1 steers 500–600 lb.'),
 blk('runs','Biggest runs',runs),blk('how','How a sale barn works',how),blk('guides','Guides',gd),blk('faq','Questions',faq(qs)),
 blk('sources','Sources and method','<div class="prose"><p>We list a sale barn only when USDA AMS publishes a market report for it. Names and towns follow the USDA report, and each barn page links to the barn\'s own website. We do not copy prices, schedules or photos from barn websites.</p><p>Written and checked by <b>[Editor name]</b>.</p></div>')]
hero=f'''{crumbs(cr)}
<header class="phero"><div class="wrap">
 <!-- TEMPLATE: livestock auctions hub (directory). Also the pattern for /livestock-auctions/{{state}}/ if those pages are added later: same sections filtered to one state. -->
 <p class="kick">LIVESTOCK AUCTIONS · UNITED STATES</p>
 <h1>Livestock auctions <em>and sale barns</em></h1>
 <p class="lede">Every US sale barn with a USDA market report: when they sell, what cattle brought at the last sale and how barns compare.</p>
 <p class="upd"><span>Updated <b>Fri, Dec 11, 2026</b></span><span>51 barns in 20 states</span><a href="#sources">How we report</a></p>
 {facts([('BARNS REPORTED','51','in 20 states',False),('SALES NEXT WEEK','19','Mon Dec 14 to Fri Dec 18',True),('HEAD LAST WEEK','186,000','at reported barns',False),('TOP STEERS 5–6','$414.20','Bassett, NE',False)])}
</div></header>'''
ld=[crumbs_ld(cr),{"@type":"CollectionPage","name":"Livestock auctions and sale barns","url":DOM+path,"mainEntity":{"@type":"ItemList","itemListElement":[{"@type":"ListItem","position":i+1,"name":b[0]} for i,b in enumerate(B)]}},faq_ld(qs)]
open('out/hub-auctions.html','w').write(page('hub-auctions.html','Livestock Auctions: Sale Barn Schedules & Market Reports | BarnTicker','Find US livestock auctions with USDA market reports: this week\'s sales, sale barns by state, latest prices and how barns compare.',path,ld,hero+'\n'+doc(secs,blocks)))
print('ok')
