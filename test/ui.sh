#!/bin/bash
# Runs the browser walk-through. Needs Docker; start nothing first.
cd "$(dirname "$0")/.."; mkdir -p test/shots; export PORT=5190 PROVIDER_PORT=5191 FEEDS=http://localhost:5191/epg/   # leaves npm run dev alone
node build.mjs || exit 1
node test/provider.mjs >/dev/null 2>&1 & a=$!; node dev.mjs >/dev/null 2>&1 & b=$!; trap 'kill $a $b 2>/dev/null' EXIT; sleep 1
docker run --rm --network host -e PORT -e PROVIDER_PORT -e GITHUB_ACTIONS -e ONLY -v "$PWD":/r -v nans-telly-playwright:/m -w /r mcr.microsoft.com/playwright:v1.66.1-noble sh -c 'cd /m && [ -d node_modules/playwright ] || npm i --silent --prefix /m playwright@1.66.1 >/dev/null; cd /r; export NODE_PATH=/m/node_modules; r=0; [ "${ONLY:-ui}" != ui ] || timeout 270 node test/ui.cjs || r=$?; [ $r != 0 ] || [ "${ONLY:-phone}" != phone ] || timeout 200 node test/phone.cjs || r=$?; [ $r != 0 ] || [ "${ONLY:-versions}" != versions ] || timeout 200 node test/versions.cjs || r=$?; chown -R '"$(id -u):$(id -g)"' test/shots; exit $r'
