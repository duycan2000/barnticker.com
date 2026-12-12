# Guide catalog: MVP 10 articles first, then planned ones (sample)
G=[
 ('hay','Hay','/learn/hay-prices/how-much-does-a-round-bale-of-hay-weigh/','How much does a round bale of hay weigh?','500 to 1,500 lb for dry hay. Weights by size, baleage vs dry hay, and a calculator.','6 min','Dec 11, 2026'),
 ('hay','Hay','/learn/hay-prices/','How much does a bale of hay cost?','Small squares, round bales and big squares, with this week\'s prices by state.','7 min','Dec 11, 2026'),
 ('hay','Hay','/learn/hay-prices/difference-between-hay-and-straw/','Hay vs straw: what is the difference?','Hay is feed, straw is bedding. How to tell them apart and what each costs.','4 min','Dec 9, 2026'),
 ('hay','Hay','/learn/hay-prices/how-many-bales-of-hay-per-acre/','How many bales of hay per acre?','Yield by hay type and cutting, turned into bales for each bale size.','5 min','Dec 8, 2026'),
 ('hay','Hay','/learn/hay-prices/alfalfa-vs-timothy-hay/','Alfalfa vs timothy hay','Protein, fiber, price and which animals do best on each.','6 min','Dec 8, 2026'),
 ('hay','Hay','/learn/hay-prices/how-many-flakes-in-a-bale-of-hay/','How many flakes are in a bale of hay?','Usually 10 to 20 in a small square. How to feed by weight, not by flake.','3 min','Dec 6, 2026'),
 ('hay','Hay','/learn/hay-prices/how-big-is-a-bale-of-hay/','How big is a bale of hay?','Sizes of small squares, big squares and round bales, in feet and inches.','4 min','Dec 6, 2026'),
 ('cattle','Cattle','/learn/cattle-prices/how-many-calves-can-a-cow-have/','How many calves can a cow have?','One a year for most cows, and about 8 to 10 in a working life.','5 min','Dec 5, 2026'),
 ('cattle','Cattle','/learn/cattle-prices/when-to-wean-calves/','When to wean calves','The usual age and weight, and what weaning does to the sale price.','6 min','Dec 4, 2026'),
 ('barns','Sale barns','/learn/cattle-prices/what-is-a-cull-cow/','What is a cull cow?','Why cows are culled, how they are graded and what they bring at the sale barn.','5 min','Dec 3, 2026'),
 ('barns','Sale barns','/learn/livestock-auctions/how-to-read-a-market-report/','How to read a cattle market report','Head, weight break, $/cwt and the reporter\'s comments, line by line.','8 min','Planned'),
 ('goats','Sheep & goats','/learn/sheep-goat-prices/goat-grades/','Goat grades and what they mean','Selection 1, 2 and 3 and how each is priced at the sale.','5 min','Planned'),
]
CATS=[('all','All'),('hay','Hay'),('cattle','Cattle'),('barns','Sale barns'),('goats','Sheep & goats')]
def card(c,cl,u,t,d,m,dt):
    when='<b>Coming soon</b>' if dt=='Planned' else f'Updated {dt}'
    return f'<li data-cat="{c}"><a class="card" href="{u}"><p class="kick">{cl.upper()}</p><h3>{t}</h3><p>{d}</p><p class="meta"><span>{m} read</span><span>{when}</span></p></a></li>'
