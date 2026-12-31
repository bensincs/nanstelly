#!/bin/bash
# Puts the app on an LG TV in Developer Mode. Usage: lg/install.sh <TV's IP address> <passphrase shown in the Developer Mode app>
set -eu; cd "$(dirname "$0")/.."; [ $# = 2 ] || { sed -n 2p "$0"; exit 1; }; [ -f build/nans-telly.ipk ] || lg/build.sh; A="npx -y -p @webos-tools/cli@3.2.6"
$A ares-setup-device -r nan >/dev/null 2>&1 || true; $A ares-setup-device -a nan -i "host=$1" -i port=9922 -i username=prisoner >/dev/null; $A ares-novacom --device nan --getkey --passphrase "$2"
$A ares-install -d nan build/nans-telly.ipk; $A ares-launch -d nan io.github.bensincs.nanstelly
