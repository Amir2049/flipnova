#!/bin/bash
# Publish a HARIX build as a GitHub Release: the APK is stored as a release file, not in git, so the repository
# stays small and every version keeps its own permanent download link:
#   https://github.com/amir2049/flipnova/releases/download/harix-v<version>/HARIX-<version>.apk
#
#   harix/release.sh <apk> <version> [notes file]
# Needs `gh` signed in with push rights. Release files can be up to 2 GB each.
set -euo pipefail
APK=$1; V=$2; NOTES=${3:-}
REPO=amir2049/flipnova
TAG=harix-v$V
NAME=HARIX-$V.apk
BODY="HARIX $V"
[ -n "$NOTES" ] && BODY=$(cat "$NOTES")
ID=$(gh api "repos/$REPO/releases/tags/$TAG" --jq .id 2>/dev/null || true)
if ! [[ "$ID" =~ ^[0-9]+$ ]]; then
  ID=$(gh api "repos/$REPO/releases" -f tag_name="$TAG" -f target_commitish=afc -f name="HARIX $V" \
       -f body="$BODY" -F prerelease=true --jq .id)
fi
# replace a file of the same name
OLD=$(gh api "repos/$REPO/releases/$ID/assets" --jq ".[] | select(.name==\"$NAME\") | .id")
[ -n "$OLD" ] && gh api -X DELETE "repos/$REPO/releases/assets/$OLD"
gh api -X POST "https://uploads.github.com/repos/$REPO/releases/$ID/assets?name=$NAME" \
  -H "Content-Type: application/vnd.android.package-archive" --input "$APK" --jq .browser_download_url
