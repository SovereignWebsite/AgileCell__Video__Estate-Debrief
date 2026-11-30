#!/usr/bin/env bash
# Make a DRAFT GitHub Release of a rendered version for cl-1.distribution (RELEASES.md): never published by this script.
#   bash tools/release-draft.sh v0.12
# Needs renders/estate-debrief-<v>-1920x1080.mp4 and -1080x1920.mp4 (tools/render-mp4.mjs --audio) and the built version.
# Attaches: both MP4s, captions.srt (one per cut, same timing), a frame-0 PNG per cut, a 1280x720 thumbnail; the notes
# carry SHA-256 of each file, the runtime and the version's URL. Nothing is posted anywhere: Dinis approves the exact
# version first, and only then does anyone publish or post it. By cl-1.productions.estate-debrief.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
V="${1:?version, e.g. v0.12}"; REPO=SovereignWebsite/AgileCell__Video__Estate-Debrief; TAG="video-$V"
L="renders/estate-debrief-$V-1920x1080.mp4"; P="renders/estate-debrief-$V-1080x1920.mp4"
[ -f "$L" ] && [ -f "$P" ] || { echo "render both cuts first (tools/render-mp4.mjs $V --audio)" >&2; exit 1; }
OUT="renders/$V"; mkdir -p "$OUT"
cp "$L" "$P" "$OUT/"
cp "site/video/$V/captions.srt" "$OUT/estate-debrief-$V-1920x1080.srt"; cp "site/video/$V/captions.srt" "$OUT/estate-debrief-$V-1080x1920.srt"
ffmpeg -v error -y -i "$L" -frames:v 1 "$OUT/estate-debrief-$V-cover-1920x1080.png"
ffmpeg -v error -y -i "$P" -frames:v 1 "$OUT/estate-debrief-$V-cover-1080x1920.png"
ffmpeg -v error -y -i "$L" -frames:v 1 -vf scale=1280:720 "$OUT/estate-debrief-$V-thumbnail-1280x720.png"
RUNTIME=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$L" | awk '{printf "%d:%02d", $1/60, $1%60}')
SUMS=$(cd "$OUT" && sha256sum * | awk '{print "- `" $2 "`: `" $1 "`"}')
NOTES="Draft for cl-1.distribution. **Not approved by Dinis Cruz; nothing is posted until he approves this exact version.**

- Film: estate debrief $V, runtime $RUNTIME, both cuts (1920x1080 and 1080x1920), H.264 and AAC.
- Version page: https://estate-debrief.video.cells.sovereignweb.site/video/$V/
- Voice made by AI (Mistral voxtral-mini-tts-3, voiced by cl-1.productions.sovereign-creation from this cell's script); checked by machine transcript; a person listens once before approval (film/voice/LISTEN.md).
- Captions: one SRT per cut (same timing); the film also shows its words on screen.
- Data: read from public GitHub (see site/data/estate.json in this version).

SHA-256:
$SUMS"
ID=$(gh api repos/$REPO/releases --jq ".[] | select(.tag_name==\"$TAG\") | .id" | head -1)
if [ -z "$ID" ]; then
  ID=$(gh api -X POST repos/$REPO/releases -f tag_name="$TAG" -f target_commitish=dev -f name="Estate debrief $V (draft, not approved)" -f body="$NOTES" -F draft=true -F prerelease=true --jq .id)
else
  gh api -X PATCH repos/$REPO/releases/$ID -f body="$NOTES" >/dev/null
fi
for f in "$OUT"/*; do
  n=$(basename "$f"); case "$n" in *.mp4) t=video/mp4;; *.png) t=image/png;; *.srt) t=text/plain;; *) t=application/octet-stream;; esac
  old=$(gh api repos/$REPO/releases/$ID/assets --jq ".[] | select(.name==\"$n\") | .id" | head -1); [ -n "$old" ] && gh api -X DELETE repos/$REPO/releases/assets/$old
  gh api -X POST "https://uploads.github.com/repos/$REPO/releases/$ID/assets?name=$n" -H "Content-Type: $t" --input "$f" --jq .name
done
echo "draft release $TAG (id $ID): $(gh api repos/$REPO/releases/$ID --jq .html_url)"
