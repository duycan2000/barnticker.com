from common import *
import math
path='/cattle-prices/'
cr=[('Home','/'),('Cattle prices',path)]
tiles={'AK':(0,0),'ME':(0,10),'WI':(1,5),'VT':(1,9),'NH':(1,10),'WA':(2,0),'ID':(2,1),'MT':(2,2),'ND':(2,3),'MN':(2,4),'IL':(2,5),'MI':(2,6),'NY':(2,8),'MA':(2,9),
'OR':(3,0),'NV':(3,1),'WY':(3,2),'SD':(3,3),'IA':(3,4),'IN':(3,5),'OH':(3,6),'PA':(3,7),'NJ':(3,8),'CT':(3,9),'RI':(3,10),
'CA':(4,0),'UT':(4,1),'CO':(4,2),'NE':(4,3),'MO':(4,4),'KY':(4,5),'WV':(4,6),'VA':(4,7),'MD':(4,8),'DE':(4,9),
'AZ':(5,1),'NM':(5,2),'KS':(5,3),'AR':(5,4),'TN':(5,5),'NC':(5,6),'SC':(5,7),'OK':(6,3),'LA':(6,4),'MS':(6,5),'AL':(6,6),'GA':(6,7),'HI':(7,0),'TX':(7,3),'FL':(7,8)}
names={'AL':'Alabama','AR':'Arkansas','CA':'California','CO':'Colorado','FL':'Florida','GA':'Georgia','IA':'Iowa','ID':'Idaho','IL':'Illinois','KS':'Kansas','KY':'Kentucky','LA':'Louisiana','MO':'Missouri','MS':'Mississippi','MT':'Montana','NE':'Nebraska','NM':'New Mexico','ND':'North Dakota','OK':'Oklahoma','OR':'Oregon','SD':'South Dakota','TN':'Tennessee','TX':'Texas','VA':'Virginia','WY':'Wyoming'}
price={'AL':372.4,'AR':385.4,'CA':381.2,'CO':402.6,'FL':360.8,'GA':368.9,'IA':410.5,'ID':398.7,'IL':405.1,'KS':404.35,'KY':389.6,'LA':366.2,'MO':407.8,'MS':364.5,'MT':412.3,'NE':415.9,'NM':395.9,'ND':409.4,'OK':401.1,'OR':393.0,'SD':411.75,'TN':383.7,'TX':392.6,'VA':386.9,'WY':408.2}
lo,hi=min(price.values()),max(price.values())
def col(v):
    t=(v-lo)/(hi-lo); a=(0xF6,0xD9,0xA0); b=(0xFF,0xB0,0x20); c=(0xB8,0x6E,0x00)
    if t<.5: p,q,u=a,b,t*2
    else: p,q,u=b,c,(t-.5)*2
    return '#%02X%02X%02X'%tuple(int(p[i]+(q[i]-p[i])*u) for i in range(3))
tm=''
for st,(r,c) in tiles.items():
    pos=f'grid-row:{r+1};grid-column:{c+1}'
    if st in price:
        tm+=f'<a class="r" href="/cattle-prices/{names[st].lower().replace(" ","-")}/" style="{pos};background:{col(price[st])}" aria-label="{names[st]}: ${price[st]:.2f} per cwt"><b>{st}</b><small>{price[st]:.0f}</small></a>'
    else:
        tm+=f'<span style="{pos};background:var(--sunk);color:var(--mute);border:1px solid var(--line)" title="No USDA auction report">{st}</span>'
mapb=f'''<div class="tmap" role="group" aria-label="Steer prices by state, 500–600 lb">{tm}</div>
<div class="tscale"><span>${lo:.0f}</span><i></i><span>${hi:.0f}/cwt</span><span style="margin-left:12px">Grey: no USDA auction report</span></div>
<div class="prose mt"><p>Northern Plains states paid the most this week, led by <b>Nebraska at $415.90</b>. Gulf states paid the least, with <b>Florida at $360.80</b>, a $55 spread. Freight to feedlots in the Plains explains most of the gap.</p></div>'''
rows=sorted(price.items(),key=lambda x:-x[1])
bystate=tbl(None,['STATE','STEERS 5–6','STEERS 7–8','HEAD THIS WEEK','WEEK'],[[f'<a href="/cattle-prices/{names[s].lower().replace(" ","-")}/">{names[s]}</a>',(f'{v:.2f}','avg'),f'{v*0.86:.2f}',f'{int(3000+(v-350)*300):,}',chg(round((v-395)/6,2))] for s,v in rows[:12]],'minw',foot=f'12 of {len(price)} reporting states, highest price first · sample · <a href="#states">All states ↓</a>')
steers=[('300–400 lb',8410,371,452.30,chg(4.80)),('400–500 lb',24620,457,429.85,chg(3.90)),('500–600 lb',51380,553,397.40,chg(2.65)),('600–700 lb',68920,648,365.10,chg(0.80)),('700–800 lb',61240,749,342.25,chg(-0.90)),('800–900 lb',38710,846,321.60,chg(-0.40)),('900–1000 lb',12050,940,303.15,chg(0.75))]
heif=[('300–400 lb',7120,366,412.40,chg(4.10)),('400–500 lb',20980,455,396.10,chg(3.30)),('500–600 lb',44310,551,362.70,chg(3.60)),('600–700 lb',52870,646,336.80,chg(1.05)),('700–800 lb',34160,743,317.90,chg(-0.65)),('800–900 lb',12940,837,300.45,chg(0.30))]
def rr(d): return [[r[0],f'{r[1]:,}',f'{r[2]:,}',(f'{r[3]:.2f}','avg'),f'${r[3]*r[2]/100:,.0f}',r[4]] for r in d]
H=['WEIGHT','HEAD','AVG WT','AVG $/CWT','$/HEAD','WEEK']
nat=f'''<div class="tabs" role="tablist" aria-label="Cattle class"><button type="button" role="tab" id="t-st" aria-controls="p-st" aria-selected="true" tabindex="0">Feeder steers</button><button type="button" role="tab" id="t-hf" aria-controls="p-hf" aria-selected="false" tabindex="-1">Feeder heifers</button></div>
<div role="tabpanel" id="p-st" aria-labelledby="t-st">{tbl(None,H,rr(steers),"minw",foot="National weighted average, all reported auctions · medium and large 1 · sample")}</div>
<div role="tabpanel" id="p-hf" aria-labelledby="t-hf" hidden>{tbl(None,H,rr(heif),"minw",foot="National weighted average, all reported auctions · medium and large 1 · sample")}</div>'''
lab=weeks(52)
s=series(52,397.40,0.80,6,6); s[-2]=394.75
h=series(52,362.70,0.74,5,6,1); h[-2]=359.10
y=series(52,361.30,0.66,3,4,2)
trend=line_chart('ch1','National average, 500–600 lb, $/cwt',lab,[('Steers',s),('Heifers',h),('Steers, year ago',y)],300,410,note='Move across the chart to read each week. Sample data.',xlabels=['Dec 2025','Apr 2026','Aug 2026','Dec 2026'])
narr='''<blockquote class="narr"><p>Auction receipts totaled 412,600 head, up from 381,000 last week and down from 455,300 a year ago. Calves under 600 lb sold 2.00 to 5.00 higher on strong demand for weaned, preconditioned cattle. Yearlings were mostly steady.</p><p>Slaughter cows were 1.00 to 3.00 lower as seasonal culling continued.</p><footer>USDA AMS National Feeder and Stocker Cattle Summary, week ending Dec 11 · sample text</footer></blockquote>
<div class="pair3 mt"><dl class="kv"><dt>HEAD THIS WEEK</dt><dd>412,600</dd></dl><dl class="kv"><dt>WEEK AGO</dt><dd>381,000</dd></dl><dl class="kv"><dt>YEAR AGO</dt><dd>455,300</dd></dl></div>'''
cows=tbl(None,['GRADE','AVG WT','AVG $/CWT','$/HEAD','WEEK'],[['Cows, breaker 75–80%','1,492',('153.90','avg'),'$2,296',chg(-1.85)],['Cows, boner 80–85%','1,325',('157.40','avg'),'$2,086',chg(-2.10)],['Cows, lean 85–90%','1,110',('138.75','avg'),'$1,540',chg(-2.60)],['Bulls, yield grade 1','1,910',('190.80','avg'),'$3,644',chg(0.25)]],'minw',foot='National weighted average, average dressing · sample')
glance='''<dl class="glance"><div><dt>All cattle and calves, Jan 1</dt><dd>86.2M<small>▼ 1% · smallest since 1951</small></dd></div><div><dt>Beef cows</dt><dd>27.6M<small>▼ 2% on 2025</small></dd></div><div><dt>Heifers kept for beef cows</dt><dd>4.4M<small>▲ 1% · herd may be starting to grow</small></dd></div></dl>
<div class="prose mt"><p>The US herd has shrunk for seven years, so fewer calves come to market. That is the main reason feeder prices are near record highs.</p></div>'''
mo=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
season=f'''<div class="panel" style="padding:18px"><h3 style="margin:0;font-size:16px">Steers 500–600 lb, month vs the yearly average (100)</h3><p class="note" style="margin-top:4px">US, 2016–2025 average</p>{cols(mo,[102,104,106,104,101,99,99,99,97,95,96,98],fmt=str,hi=2,maxv=110)}</div>'''
stl=''.join(f'<li><a href="/cattle-prices/{n.lower().replace(" ","-")}/">{n} cattle prices<small>${price[k]:.0f}</small></a></li>' for k,n in sorted(names.items(),key=lambda x:x[1]))
guides='''<ul class="rel"><li><a href="/learn/cattle-prices/how-to-read-a-cattle-market-report/">How to read a cattle market report</a></li><li><a href="/learn/cattle-prices/what-is-cwt/">What $/cwt means and how to work out $/head</a></li><li><a href="/learn/cattle-prices/feeder-cattle-grades/">Feeder cattle frame and muscle grades</a></li><li><a href="/learn/cattle-prices/price-slide/">The price slide: why light calves bring more per pound</a></li><li><a href="/learn/cattle-prices/best-time-to-sell-calves/">The best time of year to sell calves</a></li><li><a href="/learn/cattle-prices/cull-cow-prices/">Cull cow grades and prices</a></li></ul>'''
qs=[('What are cattle prices right now?','For the week ending Dec 11, 2026, medium and large 1 feeder steers weighing 500–600 lb averaged $397.40 per cwt across US auctions, and heifers of the same weight averaged $362.70.'),
('What does $/cwt mean?','Cwt is a hundredweight, 100 lb. A price of $397.40/cwt on a 550 lb steer means $3.974 a pound, or about $2,186 per head.'),
('Which state pays the most for feeder cattle?','This week Nebraska paid the most, $415.90/cwt for 500–600 lb steers. Northern Plains states usually pay more because they are close to feedlots.'),
('Why are cattle prices so high?','The US cattle herd is the smallest since 1951, so fewer feeder cattle are for sale while beef demand stays strong.'),
('How often are these prices updated?','National and state weekly prices update every Friday. Individual sale barn reports update the night of each sale.')]
secs=[('national','National prices by weight'),('trend','52-week trend'),('map','Prices across the US'),('bystate','Prices by state'),('says','What moved the market'),('cows','Cull cows and bulls'),('herd','US cattle herd'),('season','Best months to sell'),('value','What your cattle would bring'),('states','Cattle prices in every state'),('guides','Guides'),('faq','Questions'),('sources','Sources and method')]
blocks=[
 blk('national','National prices by weight',nat,sub='Week ending Fri, Dec 11, 2026 · 412,600 head at reported US auctions.',src='Source: USDA AMS National Feeder and Stocker Cattle Summary. Sample figures.'),
 blk('trend','52-week trend',trend),
 blk('map','Prices across the US',mapb,sub='Steers 500–600 lb, weekly state average. Select a state for its page.'),
 blk('bystate','Prices by state',bystate),
 blk('says','What moved the market',narr),
 blk('cows','Cull cows and bulls',cows),
 blk('herd','US cattle herd',glance,src='Source: USDA NASS Cattle report, Jan 1, 2026. Sample.'),
 blk('season','Best months to sell',season),
 blk('value','What your cattle would bring',calc_block([('Steers 500–600 lb','397.40',550),('Steers 700–800 lb','342.25',750),('Heifers 500–600 lb','362.70',550),('Cows, boner','157.40',1325)])),
 blk('states','Cattle prices in every state',f'<ul class="rel">{stl}</ul>'),
 blk('guides','Guides',guides),
 blk('faq','Questions',faq(qs)),
 blk('sources','Sources and method','<div class="prose"><p>National and state averages are volume-weighted from USDA AMS auction reports. We do not show futures or private cash bids.</p><p>Herd figures come from USDA NASS. Written and checked by <b>[Editor name]</b>.</p></div>')]
hero=f'''{crumbs(cr)}
<header class="phero"><div class="wrap">
 <p class="kick">CATTLE PRICES · UNITED STATES · WEEKLY</p>
 <h1>Feeder cattle prices <em>this week</em></h1>
 <p class="lede">What feeder steers, heifers and cull cows brought at US livestock auctions this week, by weight and by state, from USDA market reports.</p>
 <p class="upd"><span>Updated <b>Fri, Dec 11, 2026</b></span><span>25 states · 412,600 head</span><a href="#sources">How we report</a></p>
 {facts([('STEERS 5–6 CWT','$397.40','▲ 2.65 on the week',True),('HEIFERS 5–6 CWT','$362.70','▲ 3.60',False),('BONER COWS','$157.40','▼ 2.10',False),('VS YEAR AGO','+10%','steers 5–6 cwt',False)])}
</div></header>'''
ld=[crumbs_ld(cr),{"@type":"Dataset","name":"US weekly feeder cattle auction prices","description":"National and state weekly average feeder and slaughter cattle prices from USDA-reported auctions.","url":DOM+path,"spatialCoverage":{"@type":"Place","name":"United States"},"isBasedOn":"https://mymarketnews.ams.usda.gov/","creator":{"@type":"Organization","name":"BarnTicker"},"dateModified":"2026-12-11"},faq_ld(qs)]
open('out/hub-cattle.html','w').write(page('hub-cattle.html','Feeder Cattle Prices This Week: Steers, Heifers & Cows by State | BarnTicker','US cattle prices this week by weight and by state, with a 52-week trend, price map, cull cows, herd size and the best months to sell. From USDA market reports.',path,ld,hero+'\n'+doc(secs,blocks)))
print('ok')
