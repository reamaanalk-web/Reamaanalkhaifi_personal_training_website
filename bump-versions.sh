#!/bin/sh
# Adds a version stamp to the script links so phones always load the newest files.
# Run after editing i18n.js or motion.js:  sh bump-versions.sh
cd "$(dirname "$0")"
for js in i18n.js motion.js; do
  v=$(sha1sum "$js" | cut -c1-8)
  sed -i -E "s#src=\"$js(\?v=[0-9a-f]+)?\"#src=\"$js?v=$v\"#" index.html about.html
done
grep -ho 'src="[a-z0-9]*\.js?v=[0-9a-f]*"' index.html about.html
