#!/bin/bash
# Installs the debug app (or APK=nans-telly.apk) on a headless Android TV emulator and drives it with real remote keys. Needs Docker, /dev/kvm and about 9 GB in EMU on first use.
cd "$(dirname "$0")/.."; EMU=${EMU:-$HOME/.cache/nans-telly-emulator}; mkdir -p "$EMU" test/shots; N=nans-telly-emu
ss -ltn | grep -q ":5181 " || node test/provider.mjs >/dev/null 2>&1 & P=$!; trap 'kill $P 2>/dev/null; docker rm -f $N >/dev/null 2>&1' EXIT
docker rm -f $N >/dev/null 2>&1; docker run --rm -d --name $N --device /dev/kvm --network host -v "$EMU:/emu" -v "$PWD/build:/apk:ro" -v "$PWD/test/shots:/shots" -e HOME=/emu/home -e ANDROID_SDK_ROOT=/emu/sdk -e ANDROID_HOME=/emu/sdk -e ANDROID_AVD_HOME=/emu/avd -e PATH=/emu/sdk/platform-tools:/emu/sdk/emulator:/opt/android-sdk-linux/cmdline-tools/latest/bin:/usr/local/sbin:/usr/local/bin:/usr/bin:/bin ghcr.io/cirruslabs/android-sdk:35 bash -c '
  set -e; IMG="system-images;android-34;android-tv;x86"; mkdir -p /emu/avd/tv.avd /emu/home /emu/sdk
  [ -d /emu/sdk/system-images/android-34/android-tv/x86 ] || yes | sdkmanager --sdk_root=/emu/sdk emulator platform-tools "$IMG" >/dev/null
  [ -f /emu/avd/tv.ini ] || printf "avd.ini.encoding=UTF-8\npath=/emu/avd/tv.avd\ntarget=android-34\n" > /emu/avd/tv.ini
  [ -f /emu/avd/tv.avd/config.ini ] || printf "%s\n" abi.type=x86 hw.cpu.arch=x86 image.sysdir.1=system-images/android-34/android-tv/x86/ tag.id=android-tv hw.lcd.width=1920 hw.lcd.height=1080 hw.lcd.density=320 hw.dPad=yes hw.keyboard=yes hw.initialOrientation=landscape disk.dataPartition.size=2G > /emu/avd/tv.avd/config.ini
  rm -rf /emu/avd/tv.avd/*.lock; adb start-server; exec timeout 1500 emulator -avd tv -no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -wipe-data -gpu swiftshader_indirect -memory 3072 -cores 6' >/dev/null
adb(){ docker exec $N adb "$@"; }; for i in $(seq 60); do [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 3; done
APP=io.github.bensincs.nanstelly; adb reverse tcp:5181 tcp:5181 >/dev/null; adb install -r /apk/${APK:-nans-telly-debug.apk} | tail -1; sleep 20; adb logcat -c; adb shell am start -W -n $APP/.MainActivity | grep -E "Status|TotalTime"; sleep 6
key(){ for k in "$@"; do adb shell input keyevent $k; sleep .5; done; }; shot(){ adb exec-out screencap -p > test/shots/emu-$1.png; }; say(){ adb shell input text "$1"; sleep .5; }
front(){ adb shell dumpsys activity activities | grep -m1 topResumedActivity | grep -q $APP || { echo "Not in front at $1"; adb logcat -d | grep -iE "nanstelly|AndroidRuntime" | grep -vE "Network|Transition" | tail -8 | cut -c1-200; exit 1; }; }; front start
[ -z "${HOLD:-}" ] || { echo HOLDING; sleep 1300; exit; }
U=19 D=20 L=21 R=22 OK=23 BACK=4; shot 1-login
key $OK; sleep 1; say localhost:5181; shot 2-keyboard; key $BACK $D $OK; sleep 1; say nan; key $BACK $D $OK; sleep 1; say biscuits; key $BACK $D; sleep 1; shot 3-ready; key $OK; sleep 3; sleep 3; shot 4-home; key $D; sleep 3; shot 4-home-film; key $L; sleep 1; shot 4-menu; key $D $OK; sleep 2; key $OK; sleep 2; shot 5-live; key $OK; sleep 4; shot 6-playing; sleep 5; shot 7-clean
key $U; sleep 3; shot 8-hls; key $U $U; sleep 14; shot 9-broken; key $U; sleep 3; shot 10-recovered; sleep 3
key $BACK; sleep 2; shot 11-back; key $L $L $D $OK; sleep 2; shot 12-films; key $R $R $OK; sleep 2; shot 13-details; key $OK; sleep 5; key $R $R $R; sleep 2; shot 14-seek
key $D $R $OK; sleep 1; shot 15-tracks; key $D $D $D $OK; sleep 3; shot 16-subs; adb shell input keyevent 3; sleep 3; adb shell am start -n $APP/.MainActivity >/dev/null 2>&1; sleep 3; shot 17-return; key $BACK; sleep 2; key $BACK; sleep 2; shot 18-resume
front end; adb logcat -d | grep -E "FATAL|AndroidRuntime|chromium.*(Error|Uncaught)" | head; adb logcat -d | grep -c biscuits
