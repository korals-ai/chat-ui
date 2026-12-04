#!/bin/sh
set -eu

config_target=/usr/share/nginx/html/config.json
csp_target=/etc/nginx/chat-ui-csp.conf
robots_target=/etc/nginx/chat-ui-robots.conf
pages_target=/etc/nginx/chat-ui-pages.map

: "${CONFIG_JSON:?chat-ui: CONFIG_JSON is required, the whole /config.json with maxUploadSizeMb and the install brand (staffSite on the staff site)}"

printf '%s' "$CONFIG_JSON" >"$config_target"
echo "chat-ui: wrote /config.json from CONFIG_JSON (verbatim)"

# The page's Content-Security-Policy (nginx.conf, location /). The staff site
# holds a staff token in browser JS, so it runs
# only the image's own scripts: no inline script, no eval, no plugin, no
# <base> rewrite. Provider sites load third-party scripts (Stripe) and keep
# frame-ancestors only.
#
# The staff site is never indexed: every page carries X-Robots-Tag: noindex
# (robots.txt still lets crawlers in, or they would never read the header).
# Which paths are pages (nginx.conf, @app_page) is the site's own list.
if printf '%s' "$CONFIG_JSON" | grep -Eq '"staffSite"[[:space:]]*:[[:space:]]*true'; then
    site=staff
    csp="script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'"
    printf 'add_header X-Robots-Tag "noindex, nofollow" always;\n' >"$robots_target"
else
    site=provider
    csp="frame-ancestors 'self'"
    printf '# A provider site: no X-Robots-Tag.\n' >"$robots_target"
fi
printf 'add_header Content-Security-Policy "%s" always;\n' "$csp" >"$csp_target"
echo "chat-ui: Content-Security-Policy: $csp"
cp "/etc/nginx/chat-ui-pages/$site.map" "$pages_target"
echo "chat-ui: pages and robots of the $site site"
