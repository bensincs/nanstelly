#!/bin/bash
# Makes the short test clips. Needs Docker.
cd "$(dirname "$0")"; mkdir -p media; ff(){ if command -v ffmpeg >/dev/null; then (cd media; ffmpeg -y -v error "$@" </dev/null); return; fi; docker run --rm --user "$(id -u):$(id -g)" --entrypoint ffmpeg -v "$PWD/media":/w -w /w linuxserver/ffmpeg -y -v error "$@"; }
V="-c:v libx264 -preset veryfast -pix_fmt yuv420p -g 50 -b:v 900k -c:a aac -ac 2"
ff -f lavfi -i testsrc2=s=1280x720:r=25 -f lavfi -i sine=440 -t 180 $V live.ts
ff -i live.ts -c copy -f segment -segment_time 2 -segment_format mpegts seg%d.ts
printf '1\n00:00:01,000 --> 00:00:55,000\nPut the kettle on\n' > media/s.srt
ff -f lavfi -i smptebars=s=1280x720:r=25 -f lavfi -i sine=300 -f lavfi -i sine=600 -i s.srt -t 90 -map 0 -map 1 -map 2 -map 3 $V -c:s srt -metadata:s:a:0 language=eng -metadata:s:a:1 language=fra -metadata:s:s:0 language=eng film.mkv
