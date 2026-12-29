(function(){
 const root=document.documentElement,$=id=>document.getElementById(id),$$=(s,c)=>Array.from((c||document).querySelectorAll(s));
 /* theme */
 const tc=$('tc'),segs=$$('.seg button');
 const set=s=>{root.setAttribute('data-scheme',s);segs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.s===s)));if(tc)tc.setAttribute('content',s==='light'?'#F2EDE0':'#121310');};
 let saved=null;try{saved=localStorage.getItem('adh-theme')}catch(e){}
 set(saved==='dark'?'dark':'light');segs.forEach(b=>b.addEventListener('click',()=>{set(b.dataset.s);try{localStorage.setItem('adh-theme',b.dataset.s)}catch(e){}}));
 /* mobile menu */
 const mm=$('mmenu');
 if(mm){mm.addEventListener('toggle',()=>{root.classList.toggle('menu-open',mm.open);mm.querySelector('summary').setAttribute('aria-label',mm.open?'Close menu':'Open menu');});
  $$('.mpanel a',mm).forEach(a=>a.addEventListener('click',()=>mm.removeAttribute('open')));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mm.open){mm.removeAttribute('open');mm.querySelector('summary').focus();}});
  matchMedia('(min-width:1021px)').addEventListener('change',e=>{if(e.matches)mm.removeAttribute('open')});}
 /* table of contents: active section, progress, mobile dropdown */
 const toc=document.querySelector('.toc');
 if(toc){
  const links=$$('ol a',toc),secs=links.map(a=>document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean),
   btn=toc.querySelector('.tocbtn'),lab=btn&&btn.querySelector('span'),bar=toc.querySelector('.bar i'),content=document.querySelector('.content');
  const close=()=>{toc.classList.remove('open');if(btn)btn.setAttribute('aria-expanded','false')};
  if(btn)btn.addEventListener('click',()=>{const o=!toc.classList.contains('open');toc.classList.toggle('open',o);btn.setAttribute('aria-expanded',String(o));if(o)follow()});
  /* a tapped link stays active until the reader scrolls: short sections at the page end cannot reach the top */
  let pin=-1;
  links.forEach((a,i)=>a.addEventListener('click',()=>{pin=i;close();upd()}));
  ['wheel','touchmove','pointerdown','keydown'].forEach(t=>addEventListener(t,()=>{pin=-1},{passive:true}));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&toc.classList.contains('open')){close();btn.focus()}});
  document.addEventListener('click',e=>{if(!toc.contains(e.target))close()});
  /* keep the active link in view when the list is taller than its box (sidebar on desktop, open dropdown on phones) */
  const list=toc.querySelector('ol');let last=-1;
  const follow=()=>{const a=links[last],box=btn&&btn.offsetParent?list:toc;if(!a||box.scrollHeight<=box.clientHeight+1)return;
   const r=a.getBoundingClientRect(),b=box.getBoundingClientRect();if(r.top<b.top+40||r.bottom>b.bottom-40)box.scrollTop+=r.top-b.top-(b.height-r.height)/2;};
  let ticking=false;
  const upd=()=>{ticking=false;const y=innerHeight*.3;let cur=0;secs.forEach((s,i)=>{if(s.getBoundingClientRect().top<=y)cur=i});if(innerHeight+scrollY>=root.scrollHeight-2)cur=secs.length-1;if(pin>=0)cur=pin;
   links.forEach((a,i)=>{a.classList.toggle('on',i===cur);if(i===cur)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
   if(cur!==last){last=cur;follow()}
   if(lab)lab.textContent=links[cur].textContent;
   if(bar&&content){const r=content.getBoundingClientRect(),p=Math.min(1,Math.max(0,(innerHeight*.3-r.top)/r.height));bar.style.width=(p*100).toFixed(1)+'%';}};
  addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(upd)}},{passive:true});addEventListener('resize',upd);upd();
 }
 /* tabs */
 $$('[role=tablist]').forEach(tl=>{const tabs=$$('[role=tab]',tl);
  const pick=t=>{tabs.forEach(x=>{const on=x===t;x.setAttribute('aria-selected',String(on));x.tabIndex=on?0:-1;const p=$(x.getAttribute('aria-controls'));if(p)p.hidden=!on});};
  tabs.forEach((t,i)=>{t.addEventListener('click',()=>pick(t));t.addEventListener('keydown',e=>{let j=null;if(e.key==='ArrowRight')j=(i+1)%tabs.length;if(e.key==='ArrowLeft')j=(i-1+tabs.length)%tabs.length;if(j!==null){tabs[j].focus();pick(tabs[j]);e.preventDefault()}})});});
 /* line charts: readout on hover / arrow keys */
 $$('figure.lc[data-chart]').forEach(f=>{const d=JSON.parse(f.dataset.chart),svg=f.querySelector('svg'),dot=f.querySelector('.dotx'),vl=f.querySelector('.vline'),rd=f.querySelector('.read'),n=d.l.length;
  const H=parseFloat(getComputedStyle(svg).height)||220;
  const show=i=>{const fs=d.s.find(s=>s.v[i]!=null);const x=i/(n-1)*100,v=fs?fs.v[i]:d.min,y=(1-(v-d.min)/(d.max-d.min))*svg.getBoundingClientRect().height;dot.style.left=x+'%';dot.style.top=y+'px';vl.style.left=x+'%';vl.style.display='block';
   rd.innerHTML=d.l[i]+': '+d.s.map((s,k)=>(k?'<span>':'<b>')+s.n+' '+(s.v[i]==null?'–':d.p+s.v[i].toLocaleString('en-US',{minimumFractionDigits:d.dec,maximumFractionDigits:d.dec}))+(k?'</span>':'</b>')).join(' · ');};
  const idx=e=>{const r=svg.getBoundingClientRect();return Math.max(0,Math.min(n-1,Math.round((e.clientX-r.left)/r.width*(n-1))))};
  let cur=n-1;svg.setAttribute('tabindex','0');
  svg.addEventListener('pointermove',e=>{cur=idx(e);show(cur)});svg.addEventListener('pointerdown',e=>{cur=idx(e);show(cur)});
  svg.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){cur=Math.max(0,cur-1);show(cur);e.preventDefault()}if(e.key==='ArrowRight'){cur=Math.min(n-1,cur+1);show(cur);e.preventDefault()}});
  svg.addEventListener('pointerleave',()=>{show(n-1);vl.style.display='none'});
  const ro=()=>{show(cur)};addEventListener('resize',ro);requestAnimationFrame(()=>{show(n-1);vl.style.display='none'});});
 /* helpers */
 const num=(id,d)=>{const el=$(id);if(!el)return d;const v=parseFloat(el.value);return isFinite(v)&&v>=0?v:d};
 const usd=n=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
 const int=n=>Math.round(n).toLocaleString('en-US');
 const noSubmit=f=>f&&f.addEventListener('submit',e=>e.preventDefault());
 /* cattle value calculator */
 const cf=$('calc');
 if(cf){const cc=$('c-class');
  const calc=()=>{const h=Math.round(num('c-head',0)),w=num('c-wt',0),pr=num('c-pr',0),sh=Math.min(num('c-sh',0),10),cm=Math.min(num('c-cm',0),10);
   const pw=w*(1-sh/100),ph=pw*pr/100,g=ph*h,c=g*cm/100,k=$('o-ck')?h:0,net=g-c-k;
   $('o-pw').textContent=int(pw)+' lb';$('o-ph').textContent=usd(ph);$('o-gross').textContent=usd(g);$('o-cm').textContent='−'+usd(c);if($('o-ck'))$('o-ck').textContent='−'+usd(k);$('o-net').textContent=usd(net);
   const sl=$('o-slide');if(sl){const more=(pw+100)*Math.max(pr-10,0)/100-ph;sl.hidden=w>1000;sl.innerHTML='Heavier is not always better. Add 100 lb at a typical $10/cwt price slide and each head brings about <b>$'+int(more)+'</b> more, not $'+int(pr)+'.';}};
  if(cc)cc.addEventListener('change',()=>{const [p,w]=cc.value.split('|');$('c-pr').value=p;$('c-wt').value=w;calc();});
  cf.addEventListener('input',calc);noSubmit(cf);calc();}
 /* hay: per bale to per ton */
 const cv=$('conv');
 if(cv){const hc=()=>{const p=num('h-pr',0),w=num('h-wt',0);$('h-out').innerHTML='<b>'+(w>0?'$'+int(p/w*2000):'–')+'</b> per ton';};cv.addEventListener('input',hc);noSubmit(cv);hc();}
 /* hay: how much for the winter */
 const nd=$('need');
 if(nd){const f=()=>{const c=num('n-cows',0),d=num('n-days',0),lb=num('n-lb',0),w=num('n-bw',0),waste=Math.min(num('n-waste',0),50),pt=num('n-price',0);
   const tons=c*d*lb/(1-waste/100)/2000,bales=w>0?Math.ceil(tons*2000/w):0;
   $('n-tons').textContent=tons.toLocaleString('en-US',{maximumFractionDigits:1})+' tons';$('n-bales').textContent=int(bales)+' bales';$('n-cost').textContent='$'+int(tons*pt);};
  nd.addEventListener('input',f);noSubmit(nd);f();}
 /* round bale weight estimate */
 const bw=$('bw');
 if(bw){const f=()=>{const dia=num('b-dia',0),wid=num('b-wid',0),den=num('b-den',0),vol=Math.PI*Math.pow(dia/2,2)*wid;
   $('b-vol').textContent=int(vol)+' cu ft';$('b-out').textContent=int(vol*den)+' lb';};bw.addEventListener('input',f);noSubmit(bw);f();}
 /* corn yield from ear counts */
 const yc=$('ycalc');
 if(yc){const f=()=>{const sp=num('y-sp',30),e=num('y-ears',0),k=num('y-rows',0)*num('y-kern',0),z=num('y-size',85),y=e*k/z,L=522.72/sp;
   let ft=Math.floor(L),inch=Math.round((L-ft)*12);if(inch===12){ft++;inch=0}
   $('y-len').textContent=ft+' ft '+inch+' in';$('y-kpe').textContent=int(k);$('y-lo').textContent=int(e*k/95)+' bu';$('y-hi').textContent=int(e*k/75)+' bu';
   $('y-val').textContent='$'+int(y*num('y-price',0));$('y-out').textContent=int(y)+' bu';};yc.addEventListener('input',f);noSubmit(yc);f();}
 /* soybean yield from pod counts */
 const sy=$('sycalc');
 if(sy){const f=()=>{const n=num('s-pods',0)*num('s-seeds',0);$('s-lo').textContent=(n/21).toFixed(1)+' bu';$('s-hi').textContent=(n/15).toFixed(1)+' bu';$('s-out').textContent=(n/num('s-size',18)).toFixed(1)+' bu';};
  sy.addEventListener('input',f);noSubmit(sy);f();}
 /* growing degree days (temperatures may be below zero, so not num()) */
 const gd=$('gdcalc');
 if(gd){const f=()=>{const [b,u]=$('g-crop').value.split('|').map(Number),t=id=>parseFloat($(id).value),clip=v=>Math.min(Math.max(v,b),u),hi=t('g-hi'),lo=t('g-lo'),ok=isFinite(hi)&&isFinite(lo)&&hi>=lo;
   const h=clip(hi),l=clip(lo),g=ok?(h+l)/2-b:0,one=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
   $('g-uh').textContent=ok?one(h)+'°F':'–';$('g-ul').textContent=ok?one(l)+'°F':'–';$('g-day').textContent=ok?one(g):'–';
   $('g-need').textContent=g>0?int(Math.ceil(num('g-goal',0)/g)):'–';$('g-out').textContent=ok?one(g*Math.round(num('g-days',0))):'–';};
  gd.addEventListener('input',f);noSubmit(gd);f();}
 /* rainfall to gallons */
 const rn=$('rncalc');
 if(rn){const f=()=>{const cf=num('r-in',0)/12*num('r-area',0)*Number($('r-unit').value);$('r-cf').textContent=int(cf);$('r-ton').textContent=(cf*62.43/2000).toLocaleString('en-US',{maximumFractionDigits:1});$('r-gal').textContent=int(cf*7.48052);};
  rn.addEventListener('input',f);noSubmit(rn);f();}
 /* soil moisture from wet and dry weight */
 const sm=$('smcalc');
 if(sm){const f=()=>{const w=num('m-wet',0),d=num('m-dry',0),[bd,fc,wp]=$('m-tex').value.split('|').map(Number),ok=d>0&&w>=d,g=ok?(w-d)/d:0,v=g*bd;
   $('m-vol').textContent=ok?(v*100).toFixed(1)+'%':'–';$('m-in').textContent=ok?(v*12).toFixed(1)+' in':'–';$('m-av').textContent=ok?int(Math.min(Math.max((v-wp)/(fc-wp),0),1)*100)+'%':'–';$('m-out').textContent=ok?(g*100).toFixed(1)+'%':'–';};
  sm.addEventListener('input',f);noSubmit(sm);f();}
 /* crop insurance: revenue protection payment */
 const ci=$('cicalc');
 if(ci){const f=()=>{const hp=num('c-hp',0),b=num('c-aph',0)*Number($('c-lev').value),g=b*Math.max(num('c-pp',0),hp),r=num('c-y',0)*hp;
   $('c-g').textContent='$'+g.toFixed(2);$('c-r').textContent='$'+r.toFixed(2);$('c-t').textContent=hp>0?(g/hp).toFixed(1)+' bu':'–';$('c-out').textContent='$'+Math.max(g-r,0).toFixed(2);};
  ci.addEventListener('input',f);noSubmit(ci);f();}
 /* two auctions compared after shrink, fees and trucking */
 const au=$('aucalc');
 if(au){const f=()=>{const cw=num('a-wt',0)/100,hd=num('a-hd',0),keep=i=>1-Math.min(num('a-s'+i,0),100)/100,cost=i=>num('a-f'+i,0)+num('a-t'+i,0)/hd,net=i=>cw*keep(i)*num('a-p'+i,0)-cost(i),ok=hd>0&&cw>0,m=n=>(n<0?'-$':'$')+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
   const a=ok?net(1):0,b=ok?net(2):0,d=a-b;$('a-n1').textContent=ok?m(a):'–';$('a-n2').textContent=ok?m(b):'–';$('a-be').textContent=ok&&keep(2)>0?m((a+cost(2))/(cw*keep(2)))+'/cwt':'–';
   $('a-out').textContent=!ok?'–':Math.abs(d)<.005?'Same':(d>0?'A':'B')+' by '+m(Math.abs(d));};
  au.addEventListener('input',f);noSubmit(au);f();}
 /* seeding rate: seeds, pounds and bushels per acre */
 const sd=$('sdcalc');
 if(sd){const pick=()=>$('d-crop').value.split('|'),f=()=>{const live=num('d-em',0)/100*num('d-ge',0)/100,[,,,,,bu,small]=pick(),lb=num('d-lb',0),pr=num('d-pr',0),ok=live>0,s=ok?num('d-st',0)/live:0;
   $('d-lbs').textContent=ok&&lb>0?(s/lb).toLocaleString('en-US',{maximumFractionDigits:1})+' lb':'–';$('d-bu').textContent=ok&&lb>0?(s/lb/Number(bu)).toFixed(2)+' bu':'–';
   $('d-ft').textContent=!ok?'–':small?(s/43560).toFixed(0)+' per sq ft':(s/17424).toFixed(1)+' per ft of 30 in. row';$('d-cost').textContent=ok&&pr>0?'$'+(s/1000*pr).toFixed(2):'–';$('d-out').textContent=ok?int(s):'–';};
  $('d-crop').addEventListener('change',()=>{const v=pick();['d-st','d-lb','d-em','d-ge','d-pr'].forEach((id,i)=>{$(id).value=v[i];});f();});
  sd.addEventListener('input',f);noSubmit(sd);f();}
 /* cost and profit on an acre of corn */
 const cc=$('cccalc');
 if(cc){const f=()=>{const t=['k-fe','k-se','k-pe','k-ot','k-la'].reduce((n,id)=>n+num(id,0),0),y=num('k-yi',0),p=num('k-pr',0),d=Math.round(y*p-t);
   $('k-tc').textContent='$'+int(t);$('k-re').textContent='$'+int(y*p);$('k-bp').textContent=y>0?'$'+(t/y).toFixed(2)+'/bu':'–';$('k-by').textContent=p>0?int(t/p)+' bu':'–';$('k-out').textContent=(d<0?'-$':'$')+int(Math.abs(d));};
  cc.addEventListener('input',f);noSubmit(cc);f();}
 /* soil temperature by ZIP code */
 const sz=$('soilzip');
 if(sz){const st=JSON.parse($('soilst').textContent),box=$('z-out'),z=$('z-zip'),say=(a,b)=>{box.replaceChildren();a.forEach((r,i)=>{const t=document.createElement('dt'),d=document.createElement('dd');t.textContent=r[0];d.textContent=r[1];if(b&&!i){t.className='tot';d.className='tot';}box.append(t,d);});},cache={},r=Math.PI/180;
  const go=()=>{const v=z.value.trim();if(!/^\d{5}$/.test(v))return;const k=v[0];(cache[k]=cache[k]||fetch('/data/zip/'+k+'.json').then(x=>x.json())).then(m=>{if(z.value.trim()!==v)return;const p=m[v];if(!p)return say([['We do not have that ZIP code. Try one next to it','–']]);
   say(st.map(s=>{const h=Math.sin((s[2]-p[0])*r/2)**2+Math.cos(p[0]*r)*Math.cos(s[2]*r)*Math.sin((s[3]-p[1])*r/2)**2;return[s,7918*Math.asin(Math.sqrt(h))];}).sort((a,b)=>a[1]-b[1]).slice(0,3).map(([s,q])=>[s[0]+', '+s[1]+' ('+Math.round(q)+' mi)',s[4]+'°F']),1);}).catch(()=>{delete cache[k];say([['Could not load the ZIP list. Please try again','–']]);});};
  z.addEventListener('input',go);sz.addEventListener('submit',e=>{e.preventDefault();go();});go();}
 /* demo forms */
 $$('form[data-demo]').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();const m=f.querySelector('.msg');if(m)m.textContent='Template only: nothing was sent.';}));
})();
/* guide filters */
(function(){document.querySelectorAll('.filt').forEach(function(f){var list=document.getElementById(f.getAttribute('data-for'));if(!list)return;var bs=Array.from(f.querySelectorAll('button'));
 bs.forEach(function(b){b.addEventListener('click',function(){bs.forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});var c=b.getAttribute('data-cat'),n=0;
  Array.from(list.children).forEach(function(li){var ok=c==='all'||li.getAttribute('data-cat')===c;li.hidden=!ok;if(ok)n++});var o=document.getElementById(f.getAttribute('data-for')+'-n');var u=f.getAttribute('data-unit')||'guides';if(o)o.textContent=n+' '+(n===1?u.replace(/s$/,''):u);});});});})();
