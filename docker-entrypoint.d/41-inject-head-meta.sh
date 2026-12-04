#!/bin/sh
set -eu

index_target=/usr/share/nginx/html/index.html

[ -n "${HEAD_META:-}" ] || exit 0

if grep -q 'data-head-meta' "$index_target"; then
    exit 0
fi

grep -q '</head>' "$index_target" || { echo "chat-ui: HEAD_META set but index.html has no </head>" >&2; exit 1; }

tags=
while IFS= read -r line; do
    [ -n "$line" ] || continue
    if ! printf '%s\n' "$line" | grep -Eqx '[A-Za-z][A-Za-z0-9:._-]*=[A-Za-z0-9 ._:/-]*'; then
        echo "chat-ui: HEAD_META line is not name=content with plain characters: $line" >&2
        exit 1
    fi
    name=${line%%=*}
    content=${line#*=}
    tags="${tags}<meta data-head-meta name=\"${name}\" content=\"${content}\" />"
done <<EOT
$HEAD_META
EOT

[ -n "$tags" ] || { echo "chat-ui: HEAD_META holds no tags" >&2; exit 1; }

sed "s|</head>|${tags}</head>|" "$index_target" > "${index_target}.tmp"
mv "${index_target}.tmp" "$index_target"
echo "chat-ui: injected HEAD_META into index.html"
