#!/bin/bash
# Retakes the README's pictures. Usage: ART=/folder/of/pictures docs/demo/make.sh   (docs/CREDITS.md says where the pictures come from)
cd "$(dirname "$0")/../.."; export PORT=5390 PROVIDER_PORT=5391 SHIFT=$(( ($(date -u -d 'today 20:18' +%s) - $(date +%s)) * 1000 )) FEEDS=http://localhost:5391/epg/ ART; node build.mjs; node docs/demo/provider.mjs >/dev/null & a=$!; node dev.mjs >/dev/null & b=$!; trap 'kill $a $b 2>/dev/null' EXIT; sleep 1
docker run --rm --network host -e PORT -e SHIFT -e PROVIDER_PORT -v "$PWD":/r -v "$ART":/art -v nans-telly-playwright:/m -w /r mcr.microsoft.com/playwright:v1.66.1-noble sh -c 'NODE_PATH=/m/node_modules timeout 200 node docs/demo/shots.cjs; r=$?; chown -R '"$(id -u):$(id -g)"' docs/images /art/out; exit $r'
