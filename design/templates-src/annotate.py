import re,sys
AMS='USDA AMS MyMarketNews API (marsapi.ams.usda.gov/services/v1.2/reports/{slug_id})'
NASS='USDA NASS Quick Stats API (quickstats.nass.usda.gov/api/api_GET)'
M={
'barn.html':{
 'report':AMS+' · fields: class, frame/muscle grade, weight_break_low/high, avg_weight_min/max, avg_weight, price_low/high, avg_price, head_count, report_date',
 'says':AMS+' · fields: report_narrative (copy as is) · supply mix = sum(head_count) by class',
 'trend':AMS+' · last 12 report_date rows, avg_price for 500–600 lb steers and heifers, M&L 1',
 'receipts':AMS+' · receipts, receipts_week_ago, receipts_year_ago per report',
 'schedule':AMS+' · report_date of the last 12 reports -> weekday pattern; next expected = last date + 7 days. Never copy the barn website schedule (Doc MVP rule)',
 'weather':'NWS api.weather.gov/points/{lat},{lon} -> forecast · periods for haul day, sale day, day after',
 'nearby':AMS+' · latest report for barns within 200 mi (geo distance from our barn table)',
 'value':'Client-side only · defaults = this barn latest avg_price/avg_weight',
 'location':'Barn table: name + town exactly as in the AMS report, office from report, official site URL (link only), town lat/lon',
 'selling':'Editorial, per state (brand rules); generic, no barn-specific deadlines or fees',
 'faq':'Templated answers filled from report fields above · FAQPage JSON-LD',
 'sources':'Static + report_date / published_date'},
'state-cattle.html':{
 'prices':AMS+' · state weekly cattle auction summary (e.g. Oklahoma Weekly) · class, weight break, head_count, avg_weight, avg_price; WEEK = vs prior report',
 'weight':'Derived: avg_price by weight break; $/head = avg_weight*avg_price/100',
 'says':AMS+' · report_narrative + head_count by class',
 'trend':AMS+' · 52 weekly reports + same week last year',
 'cows':AMS+' · slaughter cows/bulls rows: grade, dressing, avg_weight, avg_price',
 'barns':AMS+' · auction reports where state = {state}; latest receipts and 500–600 lb steer avg_price',
 'neighbors':AMS+' · weekly summaries of neighbor states (static neighbor list)',
 'herd':NASS+' · commodity_desc=CATTLE, statisticcat_desc=INVENTORY, reference_period_desc=FIRST OF JAN; beef cows; CALF CROP; 10 years for sparkline',
 'pasture':NASS+' · PASTURELAND condition, weekly (VP/P/F/G/E %) + US Drought Monitor API (usdmdataservices.unl.edu) state % D1–D4',
 'season':'Derived: 10 yrs of weekly avg_price, monthly mean / yearly mean *100 (precomputed)',
 'value':'Client-side only',
 'faq':'Templated answers + FAQPage JSON-LD',
 'sources':'Static'},
'state-hay.html':{
 'prices':AMS+' · state hay report: commodity, quality (Supreme..Utility), package (large square/round, small square), price_min/max, avg_price, unit',
 'auctions':AMS+' · hay auction reports in the state: loads, bales, description, price range, avg',
 'notes':AMS+' · report_narrative; demand/supply/trade fields',
 'trend':AMS+' · 26 weekly reports, avg_price for 2 most traded lines',
 'grades':'Static: USDA AMS hay quality guidelines (RFV/ADF/NDF/CP)',
 'production':NASS+' · HAY & HAY, ALFALFA: PRODUCTION, AREA HARVESTED, YIELD; STOCKS ON FARM Dec 1; PRICE RECEIVED monthly',
 'neighbors':AMS+' · neighbor state hay reports',
 'tools':'Client-side only · default $/ton = current good grass round avg',
 'pasture':NASS+' pasture condition + US Drought Monitor API',
 'buy':'Manual: hay auctions + state ag department directory link',
 'faq':'Templated answers + FAQPage JSON-LD','sources':'Static'},
'hub-cattle.html':{
 'national':AMS+' · National Feeder & Stocker Cattle Summary',
 'trend':AMS+' · 52 weeks national summary + year ago',
 'map':'Derived from state weekly summaries · 500–600 lb steer avg_price per state',
 'bystate':'Same as map, sorted desc',
 'says':AMS+' · national narrative + receipts this week / week ago / year ago',
 'cows':AMS+' · national slaughter cow/bull rows',
 'herd':NASS+' · US Jan 1 cattle inventory, beef cows, beef replacement heifers',
 'season':'Derived, precomputed','value':'Client-side only','states':'Internal links to every state page that exists',
 'guides':'Internal links to /learn/cattle-prices/ articles','faq':'FAQPage JSON-LD','sources':'Static'},
'hub-hay.html':{
 'national':AMS+' · state hay reports rolled up: avg_price by quality and package, weighted by tons',
 'map':'Derived · good grass round and supreme alfalfa large square avg per state',
 'bystate':'Same as map, sorted',
 'trend':AMS+' · 52 weeks + year ago, national weighted avg',
 'auctions':AMS+' · hay auction reports: latest date, loads, avg',
 'grades':'Static: USDA AMS hay quality guidelines',
 'supply':NASS+' · HAY STOCKS ON FARM Dec 1/May 1, PRODUCTION, PRICE RECEIVED',
 'drought':'US Drought Monitor API · % of hay area in drought by state',
 'tools':'Client-side only · defaults = current national avg',
 'guides':'Internal links to /learn/hay-prices/','faq':'FAQPage JSON-LD','sources':'Static'},
'hub-auctions.html':{
 'week':AMS+' · all auction reports in the last 7 days: barn, state, date, receipts',
 'map':'Barn table · count of barns with 4+ reports in 12 weeks per state',
 'barns':'Barn table + latest AMS report per barn (filter by state client-side)',
 'compare':AMS+' · latest 500–600 lb steer avg_price per barn',
 'runs':AMS+' · top receipts last 7 days',
 'how':'Editorial','guides':'Internal links','faq':'FAQPage JSON-LD','sources':'Static'},
'hub-goat.html':{
 'prices':AMS+' · goat and sheep auction reports (e.g. San Angelo): class, selection, weight, avg_price',
 'trend':AMS+' · 52 weeks + year ago',
 'holidays':'Editorial calendar, dates confirmed each year',
 'grades':'Static: USDA selection grades','auctions':AMS+' · latest goat/sheep auction reports',
 'herd':NASS+' · SHEEP and GOATS inventory Jan 1','guides':'Internal links','faq':'FAQPage JSON-LD','sources':'Static'},
'hay-auction.html':{
 'results':AMS+' · hay auction report rows: description, test (RFV/CP), bales/loads, price range, avg $/ton',
 'notes':AMS+' · report_narrative','trend':AMS+' · last 9 reports',
 'test':'Derived from report rows: avg $/ton by RFV band','loads':AMS+' · loads per sale',
 'schedule':AMS+' · weekday pattern from report dates; never copy the auction website',
 'nearby':AMS+' · other hay auctions within 250 mi','faq':'FAQPage JSON-LD','sources':'Static'},
'blog-category.html':{
 'answer':'Editorial short answer · numbers pulled from AMS at build time',
 'bytype':AMS+' · national avg by package','bystate':AMS+' · per state small/large bale avg',
 'perton':'Client-side only','guides':'Internal links to all guides in this category','faq':'FAQPage JSON-LD','sources':'Static'},
'about-data.html':{
 'sources':'Static list of sources; keep in sync with pipeline config','rules':'Must match the real index gate in the build'},
'article.html':{
 'answer':'Editorial · author + reviewer must be real people with credentials (E-E-A-T)',
 'price':AMS+' · current hay avg_price pulled at build time so the example stays current',
 'faq':'FAQPage JSON-LD'}}
for fn,m in M.items():
    p='out/'+fn; s=open(p).read()
    for k,v in m.items():
        tag=f'<section class="blk" id="{k}"'
        assert tag in s,(fn,k)
        s=s.replace(tag,f'<!-- DATA [{k}]: {v} -->\n'+tag,1)
    open(p,'w').write(s)
print('annotated')
