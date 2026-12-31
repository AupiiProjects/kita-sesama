#!/usr/bin/env bash
# Membuat salinan statis siap-publish untuk Qoder Sites (Vercel tidak butuh ini).
# Sengaja TIDAK menyalin api/: bayaran Midtrans hanya jalan di Vercel, jadi mirror ini
# tetap memakai jalur GoPay + WhatsApp.
# Jalankan dari folder proyek: bash sync-dist.sh
set -euo pipefail
rm -rf dist
mkdir -p dist/css dist/js
cp *.html dist/
cp css/*.css dist/css/
cp js/*.js dist/js/
cp robots.txt security.txt sitemap.xml dist/
cp -r assets dist/
echo "dist/ siap (webDirectory: dist)"
