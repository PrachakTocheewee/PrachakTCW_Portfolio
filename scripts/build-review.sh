#!/bin/sh
# Always build from the current approved 2D branch; fail closed before publishing.
set -eu
root=$PWD
repo=https://github.com/PrachakTocheewee/PrachakTCW_Portfolio.git
branch=release/approved-2d-latest-20261208
sha=$(git ls-remote --exit-code "$repo" "refs/heads/$branch" | cut -f1)
test "${#sha}" -eq 40
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
curl -fsSL --retry 2 "https://codeload.github.com/PrachakTocheewee/PrachakTCW_Portfolio/tar.gz/$sha" | tar -xz --strip-components=1 -C "$dir"
cd "$dir"
npm ci --no-audit --no-fund
npm run build
test -s dist/index.html
test -s scripts/check-hero-layout.mjs
npm install --no-save --package-lock=false --no-audit --no-fund playwright-core@1.56.1 @sparticuz/chromium@141.0.0
node scripts/check-hero-layout.mjs
latest=$(git ls-remote --exit-code "$repo" "refs/heads/$branch" | cut -f1)
test "$sha" = "$latest"
printf '%s\n' "$sha" > dist/review-commit.txt
cd "$root"
mkdir -p dist
cp -a "$dir/dist/." dist/
echo "REVIEW_RELEASE_GATE_PASS $sha"
