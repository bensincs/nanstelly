#!/bin/bash
# Packs the LG TV app with LG's own tool. Result: build/nans-telly.ipk. Works on LG TVs from 2020 (webOS 5) on.
set -eu; cd "$(dirname "$0")/.."; [ -d node_modules ] || npm ci; node build.mjs; mkdir -p build; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; mkdir "$T/app"
cp -r dist/. lg/*.png "$T/app"; V=$(node -p 'require("./package.json").version') node -e 'const fs=require("fs"),a=JSON.parse(fs.readFileSync("lg/appinfo.json"));a.version=process.env.V;fs.writeFileSync(process.argv[1],JSON.stringify(a,null,2))' "$T/app/appinfo.json"
npx -y -p @webos-tools/cli@3.2.6 ares-package --no-minify "$T/app" -o "$T/out" >/dev/null; mv "$T"/out/*.ipk build/nans-telly.ipk; ls -lh build/nans-telly.ipk
