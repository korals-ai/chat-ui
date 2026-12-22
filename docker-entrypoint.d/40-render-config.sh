#!/bin/sh
set -eu

config_target=/usr/share/nginx/html/config.json
csp_target=/etc/nginx/chat-ui-csp.conf
robots_target=/etc/nginx/chat-ui-robots.conf
pages_target=/etc/nginx/chat-ui-pages.map
frames_target=/etc/nginx/chat-ui-frame-ancestors.map

: "${CONFIG_JSON:?chat-ui: CONFIG_JSON is required, the whole /config.json with maxUploadSizeMb and the install brand (staffSite on the staff site)}"
: "${FRAME_ANCESTORS?chat-ui: FRAME_ANCESTORS is required, and empty when no other site may show the app in a frame: one line per address, its host then the https origins that may frame it (chat.example.com https://example.com)}"

staff=false
if printf '%s' "$CONFIG_JSON" | grep -Eq '"staffSite"[[:space:]]*:[[:space:]]*true'; then
    staff=true
fi

# FRAME_ANCESTORS becomes the entries of nginx.conf's
# $chat_ui_frame_ancestors map. Each line is checked whole against plain host
# names, https origins and single spaces, so nothing in it can end the quoted
# value or name more than one site. The entries are exact-host regexes: a
# plain key longer than nginx's default hash bucket would stop the server.
if [ "$staff" = true ] && [ -n "$FRAME_ANCESTORS" ]; then
    echo "chat-ui: the staff site is never framed by another site: FRAME_ANCESTORS must be empty with staffSite" >&2
    exit 1
fi
label='[a-z0-9]([a-z0-9-]*[a-z0-9])?'
host="$label(\\.$label)+"
frames=
while IFS= read -r line; do
    [ -n "$line" ] || continue
    if ! printf '%s\n' "$line" | LC_ALL=C grep -Eqx "$host( https://$host(:[1-9][0-9]{0,4})?)+"; then
        echo "chat-ui: FRAME_ANCESTORS line is not a lower-case host then https://host[:port] origins, one space apart: $line" >&2
        exit 1
    fi
    key="\"~^$(printf '%s' "${line%% *}" | sed 's/\./\\./g')\$\""
    case $frames in *"$key"*)
        echo "chat-ui: FRAME_ANCESTORS names an address twice: ${line%% *}" >&2
        exit 1
        ;;
    esac
    frames="${frames}${key} \"'self' ${line#* }\";
"
done <<EOT
$FRAME_ANCESTORS
EOT

printf '%s' "$CONFIG_JSON" >"$config_target"
echo "chat-ui: wrote /config.json from CONFIG_JSON (verbatim)"

# The page's Content-Security-Policy (nginx.conf, location /). The staff site
# holds a staff token in browser JS, so it runs
# only the image's own scripts: no inline script, no eval, no plugin, no
# <base> rewrite. Provider sites load third-party scripts (Stripe) and keep
# frame-ancestors only: 'self', plus the origins FRAME_ANCESTORS names for the
# address the page is opened on.
#
# The staff site is never indexed: every page carries X-Robots-Tag: noindex
# (robots.txt still lets crawlers in, or they would never read the header).
# Which paths are pages (nginx.conf, @app_page) is the site's own list.
if [ "$staff" = true ]; then
    site=staff
    csp="script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'"
    printf 'add_header X-Robots-Tag "noindex, nofollow" always;\n' >"$robots_target"
else
    site=provider
    csp='frame-ancestors $chat_ui_frame_ancestors'
    printf '# A provider site: no X-Robots-Tag.\n' >"$robots_target"
fi
printf 'add_header Content-Security-Policy "%s" always;\n' "$csp" >"$csp_target"
echo "chat-ui: Content-Security-Policy: $csp"
printf '%s' "$frames" >"$frames_target"
echo "chat-ui: addresses another site may frame: ${frames:-none}"
cp "/etc/nginx/chat-ui-pages/$site.map" "$pages_target"
echo "chat-ui: pages and robots of the $site site"
