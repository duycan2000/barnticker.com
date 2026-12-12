from common import *
from guides_data import *
# ---------- methodology /about/data/ ----------
path='/about/data/'; cr=[('Home','/'),('About','/about/'),('Our data',path)]
src=tbl(None,['DATA','SOURCE','HOW OFTEN','USED ON'],[
 ['Sale barn results<span>head, weight, price, comments</span>','USDA AMS Market News (MyMarketNews API)','Each sale, usually weekly','Sale barn pages, state and US cattle pages'],
 ['State and US cattle summaries','USDA AMS weekly summaries','Weekly, Fridays','Cattle price pages'],
 ['Hay prices and hay auctions','USDA AMS hay reports','Weekly or every two weeks','Hay pages, hay auction pages'],
 ['Sheep and goat prices','USDA AMS auction reports','Each sale','Sheep and goat pages'],
 ['Cattle, sheep, goat and hay numbers','USDA NASS Quick Stats','Yearly or monthly','Herd and crop sections'],
 ['Pasture condition','USDA NASS Crop Progress','Weekly, Apr–Nov plus winter reports','Pasture sections'],
 ['Drought','US Drought Monitor','Weekly, Thursdays','Drought sections'],
 ['Sale-day weather','National Weather Service API','Several times a day','Sale barn pages']],'txt',right_from=9)
steps='''<ol class="steps"><li><b>Pull</b><span>A script reads each new USDA report the day it comes out, using our own MyMarketNews API key.</span></li><li><b>Check</b><span>Rows with missing weights, odd units or prices far from the last sale are held for a person to look at.</span></li><li><b>Build</b><span>Pages are rebuilt with the new report. Averages are weighted by head or by tons, never by row.</span></li><li><b>Review</b><span>An editor reads the changes on key pages each week and fixes anything that does not match the source.</span></li></ol>'''
gate='''<ol class="check"><li><span><b>A page goes live only with real data.</b>A sale barn page needs at least 4 USDA reports in the last 12 weeks. A state page needs a current USDA state report.</span></li><li><span><b>Old data is labeled.</b>If a report is late by more than one sale cycle, the page shows a "last report" warning with the date.</span></li><li><span><b>Stopped reports.</b>If USDA stops reporting a barn, its page is kept as history and no longer shows "this week".</span></li><li><span><b>No made-up numbers.</b>We never fill a missing sale or estimate a price USDA did not report.</span></li></ol>'''
notshow='''<div class="prose"><p>We do <b>not</b> show futures prices, because the exchange's terms do not allow it without a license. We do <b>not</b> show cash bids from grain companies or prices, schedules or photos from sale barn websites. Barn names and towns follow the USDA report, and each barn page links to the barn's own site.</p></div>'''
usda='''<div class="prose"><p>Most of our numbers are public information from the <b>U.S. Department of Agriculture</b>. This site is not run by, connected with or endorsed by USDA, and we do not use USDA logos. When a figure on our site differs from the USDA report, the USDA report is correct.</p></div>'''
corr='''<div class="prose"><p>If you see a number that does not match the USDA report, <a href="/contact/">tell us</a> with the page and the report date. We check it within two working days and note the correction at the bottom of the page with the date.</p></div>
<dl class="kv mt"><dt>LAST CORRECTION</dt><dd>Dec 3, 2026 · Kansas heifers 600–700 lb, wrong week shown <span class="todo">sample</span></dd></dl>'''
team='''<div class="person"><span class="av" aria-hidden="true">E</span><div><h3>[Editor name]</h3><p>Data editor. Checks every pipeline change and the weekly reports. <a href="/authors/editor-name/">Profile →</a></p><ul class="creds"><li>[background]</li><li>[years in agriculture data]</li></ul></div></div>
<div class="person mt"><span class="av" aria-hidden="true">R</span><div><h3>[Reviewer name]</h3><p>Livestock and forage reviewer. Reviews guides and the way we explain prices.</p><ul class="creds"><li>[extension specialist or ag economist]</li><li>[university]</li></ul></div></div>'''
qs=[('Where do your cattle prices come from?','From USDA AMS Market News reports for each sale barn and the weekly state and national summaries. We link the report on each page.'),('How fast are prices updated?','Usually the evening the USDA report is released. Weekly summaries update on Fridays.'),('Are your prices the same as USDA?','They should be. Where we add things up, such as a weighted average, we explain the math on that page. If something differs, the USDA report is right; please tell us.')]
secs=[('sources','Where the numbers come from'),('process','How a report becomes a page'),('rules','When a page goes live'),('averages','How we work out averages'),('notshown','What we do not show'),('usda','Our link to USDA'),('corrections','Corrections'),('people','Who checks the data'),('faq','Questions')]
avg='''<div class="prose"><p><b>$/cwt</b> means dollars per hundredweight, or 100 lb of live weight. <b>Per head</b> is average weight × average price ÷ 100.</p><p><b>State and US averages</b> are weighted by head sold, so a 3,000-head sale counts more than a 200-head sale. <b>Hay averages</b> are weighted by tons and kept separate by bale type. <b>Seasonal patterns</b> use 10 years of weekly averages, each month divided by that year's average.</p></div>'''
blocks=[blk('sources','Where the numbers come from',src),blk('process','How a report becomes a page',steps),blk('rules','When a page goes live',gate),blk('averages','How we work out averages',avg),blk('notshown','What we do not show',notshow),blk('usda','Our link to USDA',usda),blk('corrections','Corrections',corr),blk('people','Who checks the data',team),blk('faq','Questions',faq(qs))]
hero=f'''{crumbs(cr)}<header class="phero"><div class="wrap"><!-- TEMPLATE: methodology / data sources. Linked from every "How we report" link and every Sources section. -->
 <p class="kick">ABOUT · OUR DATA</p><h1>Where our numbers <em>come from</em></h1><p class="lede">Every price on this site comes from a public report. This page lists the sources, how often they update, how we work out averages and how to report a mistake.</p>
 <p class="upd"><span>Updated <b>Dec 11, 2026</b></span><span>8 public sources</span><a href="#corrections">Report a mistake</a></p></div></header>'''
ld=[crumbs_ld(cr),{"@type":"AboutPage","name":"Our data","url":DOM+path},faq_ld(qs)]
open('out/about-data.html','w').write(page('about-data.html','Our Data: Sources, Methods & Corrections | BarnTicker','Where BarnTicker numbers come from: USDA AMS and NASS reports, the Drought Monitor and NWS, how we average them and how we correct mistakes.',path,ld,hero+'\n'+doc(secs,blocks)))
# ---------- about /about/ ----------
path='/about/'; cr=[('Home','/'),('About',path)]
cover='''<dl class="glance g4"><div><dt>Sale barns</dt><dd>51<small>USDA-reported</small></dd></div><div><dt>States</dt><dd>20<small>cattle and hay</small></dd></div><div><dt>Reports read</dt><dd>~400<small>each week</small></dd></div><div><dt>Guides</dt><dd>12<small>reviewed</small></dd></div></dl>'''
why='''<div class="prose"><p>USDA publishes hundreds of livestock and hay reports a week, but they are hard to read and hard to compare. Ranchers and hay buyers told us they open five reports to answer one question: <b>what are my calves worth this week, and where would they bring the most?</b></p><p>We put those reports in one place, in plain tables and charts, with the history and comparisons the reports leave out.</p></div>'''
who='''<div class="person"><span class="av" aria-hidden="true">D</span><div><h3>[Founder name]</h3><p>Founder. Builds the site and the data pipeline. <a href="/authors/founder-name/">Profile →</a></p><ul class="creds"><li>[background]</li><li>[location]</li></ul></div></div>
<div class="person mt"><span class="av" aria-hidden="true">E</span><div><h3>[Editor name]</h3><p>Data editor and guide author.</p></div></div>
<div class="person mt"><span class="av" aria-hidden="true">R</span><div><h3>[Reviewer name]</h3><p>Independent livestock and forage reviewer.</p></div></div>'''
money='''<div class="prose"><p>The site is free to use. We plan to earn money from <b>[ads / sponsorships — choose before launch]</b>. Advertisers never see our data before it goes live and cannot change what we publish. Sponsored content, if any, is always labeled.</p></div>'''
contact='''<ul class="rel"><li><a href="/contact/">Contact us<small>questions, corrections</small></a></li><li><a href="/about/data/">Our data and methods<small>sources</small></a></li><li><a href="/privacy/">Privacy policy</a></li><li><a href="/learn/">Guides</a></li></ul>'''
secs=[('why','Why this site exists'),('cover','What we cover'),('who','Who we are'),('independent','How we stay independent'),('more','More about us')]
blocks=[blk('why','Why this site exists',why),blk('cover','What we cover',cover+'<div class="prose mt"><p>Cattle and hay prices first. Grain and farmland data are planned once we can source them from public reports.</p></div>'),blk('who','Who we are',who),blk('independent','How we stay independent',money),blk('more','More about us',contact)]
hero=f'''{crumbs(cr)}<header class="phero"><div class="wrap"><!-- TEMPLATE: about page. Fill real names, photos and links before launch (E-E-A-T). -->
 <p class="kick">ABOUT</p><h1>Farm market data, <em>in plain numbers</em></h1><p class="lede">BarnTicker turns public USDA reports into pages that ranchers, hay buyers and sale barn regulars can read in a minute.</p>
 <p class="upd"><span>Independent site</span><span>Not affiliated with USDA</span><a href="/about/data/">Our data</a></p></div></header>'''
ld=[crumbs_ld(cr),{"@type":"AboutPage","name":"About BarnTicker","url":DOM+path,"publisher":{"@type":"Organization","name":"BarnTicker","url":DOM+"/"}}]
open('out/about.html','w').write(page('about.html','About BarnTicker | Who We Are','BarnTicker turns public USDA livestock and hay reports into plain tables and charts. Who we are, what we cover and how we stay independent.',path,ld,hero+'\n'+doc(secs,blocks)))
# ---------- author /authors/{name}/ ----------
path='/authors/editor-name/'; cr=[('Home','/'),('About','/about/'),('[Editor name]',path)]
wrote='<ul class="cards">'+''.join(card(*x) for x in G[:6])+'</ul>'
body=f'''{crumbs(cr)}
<header class="phero"><div class="wrap"><!-- TEMPLATE: author profile. One per real author/reviewer. Linked from every byline. Fill real photo, credentials and links. -->
 <p class="kick">AUTHOR · DATA EDITOR</p><h1>[Editor name]</h1><p class="lede">[One line: who they are and why they know cattle and hay markets.]</p></div></header>
<div class="wrap">
<section class="sect" aria-labelledby="bio-h" style="border-top:0;padding-top:8px"><h2 id="bio-h" class="sr-only">Background</h2>
 <div class="person"><span class="av" aria-hidden="true">E</span><div><h3>Background</h3><p>[2–3 sentences: farm or ranch background, education, years working with market data, what they do on this site.]</p>
 <ul class="creds"><li>[Degree, university]</li><li>[Years in livestock or hay]</li><li>[Location]</li></ul>
 <p class="note mt">Find them on <a href="#">[LinkedIn]</a> · <a href="#">[other profile]</a></p></div></div></section>
<section class="sect" aria-labelledby="does-h"><h2 id="does-h">What they do here</h2><div class="prose"><p>Writes the hay and cattle guides and checks the weekly price pages against the USDA reports. Every guide they write is reviewed by <b>[Reviewer name]</b> before it goes live.</p></div></section>
<section class="sect" aria-labelledby="wr-h" style="padding-bottom:64px"><h2 id="wr-h">Guides by [Editor name]</h2><p class="sub">6 guides written or reviewed.</p>{wrote}</section>
</div>'''
ld=[crumbs_ld(cr),{"@type":"ProfilePage","url":DOM+path,"mainEntity":{"@type":"Person","name":"[Editor name]","jobTitle":"Data editor","worksFor":{"@type":"Organization","name":"BarnTicker"},"sameAs":["[profile URL]"]}}]
open('out/author.html','w').write(page('author.html','[Editor name], Data Editor | BarnTicker','[Editor name] writes the cattle and hay guides and checks the weekly price pages on BarnTicker.',path,ld,body))
# ---------- contact ----------
path='/contact/'; cr=[('Home','/'),('Contact',path)]
body=f'''{crumbs(cr)}
<header class="phero"><div class="wrap"><!-- TEMPLATE: contact. The form needs a real handler before launch (no backend in the template). -->
 <p class="kick">CONTACT</p><h1>Get in <em>touch</em></h1><p class="lede">Found a number that looks wrong, or want a sale barn added? Write to us and a person will answer, usually within two working days.</p></div></header>
<div class="wrap"><section class="sect" style="border-top:0;padding-top:8px" aria-labelledby="f-h"><div class="pair">
 <div><h2 id="f-h" style="margin:0 0 14px;font-family:var(--disp);font-size:30px">Send a message</h2>
 <form class="cform" data-demo action="/contact/send/" method="post">
  <div><label for="ct-name">YOUR NAME</label><input id="ct-name" name="name" autocomplete="name" required></div>
  <div><label for="ct-mail">EMAIL</label><input id="ct-mail" name="email" type="email" autocomplete="email" required></div>
  <div class="full"><label for="ct-topic">ABOUT</label><select id="ct-topic" name="topic"><option>A number looks wrong</option><option>Add or update a sale barn</option><option>Question about the data</option><option>Something else</option></select></div>
  <div class="full"><label for="ct-page">PAGE (OPTIONAL)</label><input id="ct-page" name="page" placeholder="Paste the page address"></div>
  <div class="full"><label for="ct-msg">MESSAGE</label><textarea id="ct-msg" name="message" required></textarea></div>
  <div class="full"><button class="btn" type="submit">Send message</button><p class="msg" aria-live="polite"></p></div>
 </form></div>
 <div><h2 style="margin:0 0 14px;font-family:var(--disp);font-size:30px">Before you write</h2>
 <ul class="slist"><li><b>Prices</b><span><strong>We are not a sale barn</strong>We cannot buy or sell cattle or hay. For consignments, call the barn listed on its page.</span></li><li><b>USDA</b><span><strong>We are not USDA</strong>For questions about a USDA report, contact USDA Market News.</span></li><li><b>Fixes</b><span><strong>Corrections</strong>Tell us the page and the report date. See <a href="/about/data/#corrections">how we correct</a>.</span></li></ul>
 <dl class="kv mt"><dt>EMAIL</dt><dd>[hello@barnticker.com]</dd><dt>REPLY TIME</dt><dd>Within 2 working days</dd></dl></div>
</div></section></div>'''
ld=[crumbs_ld(cr),{"@type":"ContactPage","name":"Contact","url":DOM+path}]
open('out/contact.html','w').write(page('contact.html','Contact BarnTicker','Contact BarnTicker about a data correction, adding a sale barn or a question about our numbers.',path,ld,body))
# ---------- privacy ----------
path='/privacy/'; cr=[('Home','/'),('Privacy policy',path)]
L=lambda *ps:'<div class="prose legal">'+''.join(ps)+'</div>'
secs=[('summary','The short version'),('collect','What we collect'),('cookies','Cookies and analytics'),('ads','Advertising'),('use','How we use it'),('share','Who we share it with'),('rights','Your choices and rights'),('children','Children'),('changes','Changes to this policy'),('contact-us','Contact')]
blocks=[blk('summary','The short version',L('<p>You can use this site without an account. We collect what your browser sends, what you type into our contact form and basic visit statistics. We do not sell your personal information.</p>')),
 blk('collect','What we collect',L('<ul><li>Messages you send through the contact form: name, email and your message.</li><li>Basic visit data: pages viewed, device type, approximate location from your IP address.</li><li>Numbers you type into calculators stay in your browser and are not sent to us.</li></ul>')),
 blk('cookies','Cookies and analytics',L('<p>We use <span class="todo">[analytics tool]</span> to count visits. Your light or dark theme choice is saved in your browser\'s local storage, not in a cookie.</p>')),
 blk('ads','Advertising',L('<p><span class="todo">[Describe ad partners and their cookies here, or state that the site shows no ads.]</span></p>')),
 blk('use','How we use it',L('<ul><li>To answer your message.</li><li>To see which pages are useful and fix problems.</li><li>To keep the site secure.</li></ul>')),
 blk('share','Who we share it with',L('<p>Service providers that host the site and run analytics, only as needed to provide the service. We share information if the law requires it.</p>')),
 blk('rights','Your choices and rights',L('<p>You can ask us to see or delete information you sent us. Depending on your state, such as California, you may have more rights. <span class="todo">[Add state-specific wording after legal review.]</span></p>')),
 blk('children','Children',L('<p>This site is not meant for children under 13, and we do not knowingly collect their information.</p>')),
 blk('changes','Changes to this policy',L('<p>We will post any change on this page with a new date at the top.</p>')),
 blk('contact-us','Contact',L('<p>Questions about privacy: <a href="/contact/">contact us</a>.</p>'))]
hero=f'''{crumbs(cr)}<header class="phero"><div class="wrap"><!-- TEMPLATE: privacy policy. Structure only. Have the final wording checked by a lawyer before launch. -->
 <p class="kick">LEGAL</p><h1>Privacy <em>policy</em></h1><p class="lede">What we collect when you use BarnTicker, and what we do with it.</p>
 <p class="upd"><span>Effective <b>[date]</b></span><span class="todo">Template, needs legal review</span></p></div></header>'''
ld=[crumbs_ld(cr),{"@type":"WebPage","name":"Privacy policy","url":DOM+path}]
open('out/privacy.html','w').write(page('privacy.html','Privacy Policy | BarnTicker','How BarnTicker collects and uses information.',path,ld,hero+'\n'+doc(secs,blocks)))
print('trust ok')
