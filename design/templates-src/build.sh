#!/bin/sh
set -e
cd "$(dirname "$0")"
for f in barn state_cattle state_hay hub hub_hay hub_auctions hub_goat hay_auction blog blog_cat article trust index_p; do python3 $f.py; done
python3 annotate.py
python3 h1note.py
mkdir -p out/css out/js && cp css/*.css out/css/ && cp js/site.js out/js/
