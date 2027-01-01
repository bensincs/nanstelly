#!/bin/bash
# Builds the Fire TV / Android app in Docker. Usage: android/build.sh [debug]   Result: build/nans-telly.apk (or -debug.apk)
# The signing key is made once in ~/.nans-telly-signing. Back it up: updates only install if signed with the same key.
set -eu; cd "$(dirname "$0")/.."; [ -d node_modules ] || npm ci; node build.mjs; mkdir -p build "$HOME/.cache/nans-telly-gradle"
KEYS="${NANS_TELLY_SIGNING:-$HOME/.nans-telly-signing}"; mkdir -p "$KEYS"; chmod 700 "$KEYS"; KIND=${1:-release}
docker run --rm -v "$PWD:/src" -v "$KEYS:/signing" -v "$HOME/.cache/nans-telly-gradle:/gradle" -w /src/android -e NANS_TELLY_SIGNING=/signing -e GRADLE_USER_HOME=/gradle -e ANDROID_USER_HOME=/gradle/android -e OWNER="$(id -u):$(id -g)" -e KIND="$KIND" -e PROFILE="${PROFILE:-}" ghcr.io/cirruslabs/android-sdk:35 bash -euc '
  G=8.11.1; trap "chown -R $OWNER /src/android /signing /gradle" EXIT
  if [ ! -f /signing/nans-telly.jks ]; then umask 077; P=$(head -c 24 /dev/urandom | base64 | tr -d "/+="); echo "password=$P" > /signing/keystore.properties; keytool -genkeypair -keystore /signing/nans-telly.jks -alias nans-telly -storepass "$P" -keypass "$P" -keyalg RSA -keysize 3072 -validity 10950 -dname "CN=Nans Telly" 2>/dev/null; fi
  [ -d /gradle/gradle-$G ] || { curl -fsSL https://services.gradle.org/distributions/gradle-$G-bin.zip -o /tmp/g.zip; unzip -q /tmp/g.zip -d /gradle; }
  if [ "$KIND" = debug ]; then /gradle/gradle-$G/bin/gradle --no-daemon -q :app:assembleDebug; else /gradle/gradle-$G/bin/gradle --no-daemon -q $([ "$PROFILE" = 1 ] || echo :app:lintVitalRelease) :app:assembleRelease; $(ls -d $ANDROID_HOME/build-tools/* | tail -1)/apksigner verify --print-certs app/build/outputs/apk/release/app-release.apk | grep SHA-256; fi'
if [ "$KIND" = debug ]; then cp android/app/build/outputs/apk/debug/app-debug.apk build/nans-telly-debug.apk; else cp android/app/build/outputs/apk/release/app-release.apk build/nans-telly.apk; fi; ls -lh build/*.apk
