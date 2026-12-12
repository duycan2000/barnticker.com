from common import *
T=[
('','','Hubs','','','','',''),
('01','hub-cattle.html','Cattle prices hub','/cattle-prices/','“feeder cattle prices”, “cattle prices today”','13 sections: national prices, 52-week trend, US price map, prices by state, market notes, cull cows, US herd, seasonal pattern, calculator, state links, guides, FAQ, sources.','AMS national feeder summary, state summaries, NASS','1 page'),
('02','hub-hay.html','Hay prices hub','/hay-prices/ · /hay-prices/alfalfa/','“hay prices”, “alfalfa hay prices”','12 sections: prices by grade, grass and alfalfa map, by state, trend, hay auctions, grades, stocks, drought, two calculators, guides, FAQ, sources. The alfalfa page uses the same template with alfalfa rows only.','AMS hay reports, NASS, Drought Monitor','2 pages'),
('03','hub-auctions.html','Livestock auctions hub','/livestock-auctions/','“livestock auctions”','9 sections: sales this week, map of barns, barn list with state filter, price compare, biggest runs, how a sale barn works, guides, FAQ, sources.','AMS auction reports, barn table','1 page'),
('04','hub-goat.html','Sheep and goat hub','/sheep-goat-prices/','“goat prices”, “sheep prices”','9 sections: goat and sheep prices, trend, holiday demand, grades, auctions, herd numbers, guides, FAQ, sources.','AMS goat and sheep reports, NASS','1 page'),
('','','Data pages','','','','',''),
('05','state-cattle.html','State cattle prices','/cattle-prices/{state}/','“cattle market report oklahoma”, “ky cattle prices”','13 sections: prices by weight, price slide and $/head, market notes, 52-week trend, cull cows, sale barns, neighbor states, herd numbers, pasture and drought, seasonal pattern, calculator, FAQ, sources.','AMS state weekly summary, NASS, Drought Monitor','11 pages'),
('06','state-hay.html','State hay prices','/hay-prices/{state}/','“iowa hay prices”','12 sections: prices by grade and bale, hay auctions, market notes, trend, grades, crop and stocks, neighbor states, calculators, pasture and drought, where to buy, FAQ, sources.','AMS state hay report, NASS','6 pages'),
('07','barn.html','Sale barn page','/livestock-auctions/{state}/{town}/','“ft pierre livestock auction”, “kalona sale barn market report”','12 sections: latest report by class, reporter comments, trend, head count, sale days from USDA report dates, weather, nearby barns, calculator, where it is, before you sell, FAQ, sources. Name and town as in the USDA report; no data from the barn website.','AMS auction report, NWS','25 pages'),
('08','hay-auction.html','Hay auction page','/hay-auctions/{town-st}/','“rock valley hay auction”','9 sections: results, market notes, trend, price by hay test, loads sold, sale days, nearby auctions, FAQ, sources.','AMS hay auction report','3 pages'),
('','','Blog','','','','',''),
('09','blog.html','Blog home','/learn/','brand and internal links','Featured guide, all guides with topic filter, start-here path, this week\'s numbers, how we write guides.','Guide list, AMS headline numbers','1 page'),
('10','blog-category.html','Blog category (pillar)','/learn/hay-prices/ · /learn/cattle-prices/','“how much does a bale of hay cost”','8 sections: short answer, cost by bale type, by state, what raises the price, per-ton converter, all guides in the topic, FAQ, sources. Ranks for its own keyword and lists the topic\'s guides.','AMS hay or cattle averages','2 pages'),
('11','article.html','Guide article','/learn/{topic}/{slug}/','“how much does a round bale of hay weigh”','11 sections: short answer and author, figures by size, chart, square bales, what changes it, calculator, how to weigh, price link, related guides, FAQ, sources.','Extension sources, AMS current price','8 pages'),
('','','Trust pages','','','','',''),
('12','about.html','About','/about/','brand','Why the site exists, what we cover, who we are, how we stay independent.','Editorial','1 page'),
('13','about-data.html','Our data and methods','/about/data/','“BarnTicker data sources”','9 sections: sources and update times, pipeline, when a page goes live, how averages work, what we do not show, link to USDA, corrections, who checks, FAQ.','Editorial, kept in sync with the pipeline','1 page'),
('14','author.html','Author profile','/authors/{name}/','author name','Bio and credentials, role on the site, guides written. Person schema.','Editorial','1 per author'),
('15','contact.html','Contact','/contact/','–','Form with topic and page, what we can and cannot help with.','Form handler needed','1 page'),
('16','privacy.html','Privacy policy','/privacy/','–','Structure only, sections marked for legal review.','Editorial','1 page')]
li=''.join((f'<li class="grp"><h2>{t}</h2></li>' if not n else f'<li><span class="n">{n}</span><div><h3><a href="{f}">{t}</a></h3><p>{d}</p></div><div><p><code>{u}</code></p><p>Keywords: {k}</p><p>Data: {a}</p></div><span class="c">{c}</span></li>') for n,f,t,u,k,d,a,c in T)
body=f'''<header class="phero"><div class="wrap">
 <p class="kick">TEMPLATES · MVP PLAN A · CATTLE AND HAY</p>
 <h1>Inner page <em>templates</em></h1>
 <p class="lede">Sixteen page types: the 60 MVP data pages and guides, plus the blog and trust pages Google looks for.  Every page shares the homepage look, a sticky table of contents, a source note under each section and FAQ and breadcrumb schema.</p>
 <p class="upd"><span>All numbers are sample data</span><span>Barn names are placeholders</span><a href="/">Homepage</a></p>
</div></header>
<section class="wrap" style="padding-bottom:64px"><ul class="tlist">{li}</ul>
<div class="prose mt"><p>Each template marks the API field behind every section in an HTML comment, so the build script knows what to fill. Sections with no data for a page are dropped, not left empty.</p></div></section>'''
open('out/index.html','w').write(page('index.html','Inner page templates | BarnTicker','Template index for BarnTicker inner pages.','/templates/',[{"@type":"WebPage","name":"Inner page templates"}],body).replace('<meta name="description"','<meta name="robots" content="noindex">\n<meta name="description"'))
print('ok')
