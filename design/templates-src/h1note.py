P={'barn.html':'H1 = "{Barn name} market report" · title = "{Barn name} Market Report & Sale Schedule" · noindex until the barn has 4+ USDA reports',
'state-cattle.html':'H1 = "{State} cattle prices this week" · title = "{State} Cattle Prices This Week: Steers, Heifers & Cows"',
'state-hay.html':'H1 = "{State} hay prices this week" · title = "{State} Hay Prices This Week: Alfalfa, Grass & Auction Results"',
'hub-cattle.html':'Same layout for /hay-prices/ (swap classes for hay types) and /livestock-auctions/ (barn list + map of barns)',
'article.html':'H1 = the question keyword · answer box first (featured snippet) · real author and reviewer required'}
for f,c in P.items():
    p='out/'+f; s=open(p).read(); s=s.replace('<h1>',f'<!-- TEMPLATE: {c} -->\n <h1>',1); open(p,'w').write(s)
