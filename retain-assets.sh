#!/bin/sh
# Usage: retain-assets.sh <previous nginx dir> <this nginx dir> <window seconds> <now epoch>
#
# Each image keeps the hashed assets of every build released within the
# window, so a tab opened before a release still lazy-loads its own chunks.
# <dir>/retained-builds/<epoch>.txt lists the asset files one build emitted;
# a previous build's file is carried forward while a record younger than the
# window names it.
set -eu

previous=$1
root=$2
window=$3
now=$4
records="$root/retained-builds"

mkdir -p "$records"
if [ -d "$previous/retained-builds" ]; then
    for record in "$previous"/retained-builds/*.txt; do
        [ -e "$record" ] || continue
        epoch=$(basename "$record" .txt)
        epoch=${epoch%%-*}
        if [ $((now - epoch)) -le "$window" ]; then cp "$record" "$records/"; fi
    done
elif [ -d "$previous/html/assets" ]; then
    # An image from before retention: its assets count as released now.
    ls "$previous/html/assets" >"$records/$now-unrecorded.txt"
fi
ls "$root/html/assets" >"$records/$now.txt"

kept=0
for name in $(cat "$records"/*.txt | sort -u); do
    [ -e "$root/html/assets/$name" ] && continue
    [ -f "$previous/html/assets/$name" ] || continue
    cp -p "$previous/html/assets/$name" "$root/html/assets/$name"
    kept=$((kept + 1))
done
echo "chat-ui: kept $kept asset(s) of $(ls "$records" | wc -l | tr -d ' ') build(s) released within ${window}s"
