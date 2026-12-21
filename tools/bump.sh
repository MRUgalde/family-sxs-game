#!/bin/sh
# Stamp a new version on every file the page loads, so phones can't keep an old copy.
# Run from the repo root before each commit:  sh tools/bump.sh
V=$(date -u +%Y%m%d-%H%M)
sed -i -E "s#(src=\"js/game\.js)(\?v=[^\"]*)?\"#\1?v=$V\"#; s#(href=\"style\.css)(\?v=[^\"]*)?\"#\1?v=$V\"#" index.html
for f in js/*.js; do sed -i -E "s#(from '\./[a-z]+\.js)(\?v=[^']*)?'#\1?v=$V'#g" "$f"; done
sed -i -E "s#^export const VERSION = '[^']*';#export const VERSION = '$V';#" js/config.js
echo "$V"
[ -d ios/Aurrera/Web ] && python3 tools/ios-sync.py >/dev/null && echo "ios web copy synced"
