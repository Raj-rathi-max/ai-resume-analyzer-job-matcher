#!/usr/bin/env bash
set -euo pipefail
node test.cjs
mkdir -p dist/vendor
cp index.html dist/index.html
npm install --prefix /tmp/careerlens-pdfjs --ignore-scripts --omit=optional --no-audit --no-fund pdfjs-dist@4.10.38
PDF=/tmp/careerlens-pdfjs/node_modules/pdfjs-dist
cp "$PDF/build/pdf.mjs" "$PDF/build/pdf.worker.mjs" dist/vendor/
cp -R "$PDF/standard_fonts" "$PDF/cmaps" dist/vendor/
cp "$PDF/LICENSE" dist/vendor/PDFJS-LICENSE.txt
node -e 'const fs=require("fs"),cp=require("child_process");fs.writeFileSync("dist/release.json",JSON.stringify({app:"CareerLens",commit:process.env.RENDER_GIT_COMMIT||cp.execSync("git rev-parse HEAD",{encoding:"utf8"}).trim(),mode:"static-browser",health:"ok"}));'
