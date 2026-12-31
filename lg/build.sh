#!/bin/bash
# Packs the LG TV app with LG's own tool. Result: build/nans-telly.ipk
set -eu; cd "$(dirname "$0")/.."; [ -d node_modules ] || npm ci; node build.mjs; mkdir -p build; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
cp -r dist/. lg/appinfo.json lg/*.png "$T"; npx -y -p @webos-tools/cli@3.2.6 ares-package --no-minify "$T" -o "$T/out" >/dev/null; mv "$T"/out/*.ipk build/nans-telly.ipk; ls -lh build/nans-telly.ipk
