#!/usr/bin/env bash
# Assembles the website in _site/:
#   /            landing page (landing.html)
#   /app/        the Pondo app (index.html, manifest.json, sw.js, icons)
# Usage: tools/build-site.sh [site-url-ending-in-slash]
set -euo pipefail
SITE="${1:-}"
rm -rf _site
mkdir -p _site/app
cp -r assets _site/assets
mkdir -p _site/app/assets && cp assets/logo.svg assets/icon-*.png assets/apple-touch-icon.png _site/app/assets/
cp index.html manifest.json sw.js _site/app/
sed "s#__SITE__#${SITE}#g" landing.html > _site/index.html
touch _site/.nojekyll
echo "Built _site/ ($(du -sh _site | cut -f1))"
