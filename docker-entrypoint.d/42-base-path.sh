#!/bin/sh
set -eu

# Serves the app under BASE_PATH: "/" at the root of its address, or
# "/assistant" under a path of another site, whose proxy strips that prefix
# before this server. Only the two pages change: the files they load are named
# from the root, and the scripts read the path from the page's
# <meta name="base-path"> (src/lib/basePath.ts). The hashed assets name each
# other relatively and stay as built.

: "${BASE_PATH:?chat-ui: BASE_PATH is required, the path the app is served under: / at the root of its address, or a path such as /assistant}"

if [ "$BASE_PATH" != / ] && ! printf '%s' "$BASE_PATH" | LC_ALL=C grep -Eqx '(/[A-Za-z0-9][A-Za-z0-9_-]*)+' ||
    [ "$(printf '%s' "$BASE_PATH" | wc -l)" -ne 0 ]; then
    echo "chat-ui: BASE_PATH must be / or a path of letters, digits, - and _, with no slash at the end: $BASE_PATH" >&2
    exit 1
fi

root='<meta name="base-path" content="/"'
ours="<meta name=\"base-path\" content=\"$BASE_PATH\""
for page in index.html developers.html; do
    target=/usr/share/nginx/html/$page
    # Also a restarted container, whose pages are already written.
    if grep -qF "$ours" "$target"; then
        continue
    fi
    grep -qF "$root" "$target" || { echo "chat-ui: $page has no base-path meta tag at /" >&2; exit 1; }
    sed -E -e "s#(href|src)=\"/#\\1=\"$BASE_PATH/#g" -e "s#$root#$ours#" "$target" >"$target.tmp"
    mv "$target.tmp" "$target"
done
echo "chat-ui: serving under $BASE_PATH"
