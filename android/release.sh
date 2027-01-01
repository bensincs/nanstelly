#!/bin/bash
# Builds, signs and publishes a release of the version in package.json. Raise it there, in build.gradle (with versionCode) first.
set -eu; cd "$(dirname "$0")/.."; V=v$(node -p 'require("./package.json").version')
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first"; exit 1; }
grep -q "versionName '${V#v}'" android/app/build.gradle || { echo "build.gradle has a different version"; exit 1; }
if git ls-remote --exit-code --tags origin "$V" >/dev/null; then echo "$V is already released"; exit 1; fi
android/build.sh; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; cp build/nans-telly.apk "$T"; (cd "$T"; sha256sum nans-telly.apk > SHA256SUMS; echo "$V" > version); awk -v v="## ${V#v}" '$0==v{on=1;next} /^## /{on=0} on' CHANGELOG.md > "$T/notes.md"; grep -q "^- " "$T/notes.md" || { echo "Say what is new in CHANGELOG.md first"; exit 1; }
export GIT_INDEX_FILE="$T/index"; git --work-tree="$T" add -f nans-telly.apk SHA256SUMS version notes.md; C=$(git commit-tree "$(git write-tree)" -m "Signed apps for $V"); unset GIT_INDEX_FILE
git push -f origin "$C:refs/heads/apk"; git tag "$V"; git push origin main "$V"
