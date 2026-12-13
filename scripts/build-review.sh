#!/bin/sh
# Verify and publish the exact source checked out by Vercel, never a moving branch.
set -eu
npm ci --no-audit --no-fund
npm run build
test -s dist/index.html
test -s scripts/check-hero-layout.mjs
npm install --no-save --package-lock=false --no-audit --no-fund playwright-core@1.56.1 @sparticuz/chromium@141.0.0
node scripts/check-hero-layout.mjs
sha=${VERCEL_GIT_COMMIT_SHA:-$(git rev-parse HEAD)}
test "${#sha}" -eq 40
printf '%s\n' "$sha" > dist/review-commit.txt
echo "REVIEW_RELEASE_GATE_PASS $sha"
