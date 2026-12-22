# Tokens

Write `{{name}}` in any text field. Values come from D1 at render time (sample values from the snapshot shown). A missing token stops the page from rendering, so only use tokens listed here.

Prefixes: rv = Rock Valley Hay Auction (IA), dk = Dakota Hay Auction (Corsica SD), ps = Pipestone Hay & Straw Auction (MN). Round = simple average of large round bale rows, $/ton. Bale880/1100/1584 = that average × bale lb / 2000 (one bale).

- site = BarnTicker
- barns = 25
- cattleStates = 11
- hayStates = 6
- hayAuctions = 3
- sources = 54
- reports = 694
- lastReport = Dec 11, 2026
- firstReport = Sep 7, 2026
- rvDate = Dec 3, 2026
- rvTons = 1,908
- rvName = Rock Valley Hay Auction
- rvAlfRound = $230
- rvAlfRoundLo = $110
- rvAlfRoundHi = $286
- rvAlfRoundRaw = 230
- rvGrassRound = $174
- rvGrassRoundLo = $103
- rvGrassRoundHi = $265
- rvGrassRoundRaw = 174
- dkDate = Dec 7, 2026
- dkTons = 919
- dkName = Dakota Hay Auction
- dkAlfRound = $184
- dkAlfRoundLo = $145
- dkAlfRoundHi = $232
- dkAlfRoundRaw = 184
- dkGrassRound = $180
- dkGrassRoundLo = $154
- dkGrassRoundHi = $207
- dkGrassRoundRaw = 180
- psDate = Dec 1, 2026
- psTons = 322
- psName = Pipestone Hay & Straw Auction
- psAlfRound = $118
- psAlfRoundLo = $60
- psAlfRoundHi = $206
- psAlfRoundRaw = 118
- psGrassRound = $98
- psGrassRoundLo = $44
- psGrassRoundHi = $171
- psGrassRoundRaw = 98
- rvAlfBale880 = $101
- rvAlfBale1100 = $127
- rvAlfBale1584 = $182
- rvGrassBale880 = $77
- rvGrassBale1100 = $96
- rvGrassBale1584 = $138
- dkAlfBale880 = $81
- dkAlfBale1100 = $101
- dkAlfBale1584 = $146
- dkGrassBale880 = $79
- dkGrassBale1100 = $99
- dkGrassBale1584 = $143
- psAlfBale880 = $52
- psAlfBale1100 = $65
- psAlfBale1584 = $93
- psGrassBale880 = $43
- psGrassBale1100 = $54
- psGrassBale1584 = $78

Grain (USDA AMS state grain bid reports, state average cash bid, $ per bushel): ia = Iowa, il = Illinois, ks = Kansas.
- iaGrainDate, ilGrainDate, ksGrainDate = Dec 21, 2026
- iaCorn = $4.18, iaSoy = $12.27, ilCorn = $4.26, ilSoy = $12.79, ksWheat = $5.31 (hard red winter)
- Value of one acre = price × bushels: iaCornAcre120|150|180|200|220|250, iaSoyAcre40|50|60|70, same for il, ksWheatAcre9|40|50|60|80
