#!/usr/bin/env bash
# Usage: app_gate.sh [<label> <command>]...
#
# The app's own checks, everything that needs only the app (the published
# copy's whole gate): the generated API types, prettier, eslint and tsc over
# src/ and vite-plugins/, the build and its size budgets, and the chart.
# Each <label> <command> pair joins the parallel run; build_gate.sh adds the
# test suites that way.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

log()  { echo "$(date '+%Y-%m-%d %H:%M:%S') [chat-ui] $*"; }
fail() { log "FAIL: $*"; exit 1; }

# shellcheck source=external/parallel_gates.sh
source "$SCRIPT_DIR/external/parallel_gates.sh"

log "Running pre-build checks..."

cd "$SCRIPT_DIR"

if [ ! -d node_modules ]; then
  log "1/2 Installing dependencies (npm ci)..."
  npm ci || fail "npm ci"
else
  log "1/2 node_modules present — skipping install"
fi

log "Generated API types match the services' OpenAPI documents (gen_api.sh --check)..."
./gen_api.sh --check || fail "src/api/generated/ is stale; run: npm run gen:api"

log "2/2 Running gates in parallel..."
run_parallel_gates \
  "prettier"   "npx prettier --check 'src/**/*.{ts,tsx,js,jsx,css,json,md}' 'vite-plugins/**/*.ts'" \
  "eslint"     "npx eslint src vite-plugins --max-warnings 0" \
  "tsc (src)"  "npx tsc --noEmit -p tsconfig.app.json" \
  "$@" \
  || fail "one or more gates failed (see output above; prettier fix: npx prettier --write <the files it names>)"

log "Build and size budgets (.size-limit.json, brotli sizes)..."
BUILD_VERSION=0.0.0-gate NODE_OPTIONS=--max-old-space-size=4096 npx vite build --logLevel warn || fail "vite build"
npx size-limit || fail "size budget exceeded or a budgeted chunk is missing (.size-limit.json)"

log "Chart: lint, full render, each required value enforced..."
command -v helm >/dev/null 2>&1 || fail "helm not on PATH"
CHART="$SCRIPT_DIR/chart"
CONFIG_JSON_FILE="$(mktemp)"
BAD_CONFIG_FILE="$(mktemp)"
trap 'rm -f "$CONFIG_JSON_FILE" "$BAD_CONFIG_FILE"' EXIT
printf '%s' '{"maxUploadSizeMb":200}' >"$CONFIG_JSON_FILE"
# helm --set reads {a,b} as a list, so the JSON string goes in with --set-file.
ARGS=()
stub_args() {
  local kv
  ARGS=()
  for kv in "$@"; do
    if [ "${kv%%=*}" = configJson ]; then ARGS+=(--set-file "$kv"); else ARGS+=(--set-string "$kv"); fi
  done
}
REQUIRED_VALUES=(
  "configJson=$CONFIG_JSON_FILE"
  "image.tag=1.2.3"
  "route.gatewayName=gw"
  "route.gatewayNamespace=edge"
  "route.installListener=install-acme"
  "networkPolicy.gatewayNamespace=edge"
)
stub_args "${REQUIRED_VALUES[@]}"
BASE=("${ARGS[@]}")
STUB=("${BASE[@]}" --set-string 'route.installWildcard=*.acme.example')
helm lint "$CHART" "${STUB[@]}" >/dev/null || fail "helm lint"
out="$(helm template chat "$CHART" "${STUB[@]}")" || fail "helm template (all required values)"
grep -q 'kind: NetworkPolicy' <<<"$out" || fail "NetworkPolicy did not render"
grep -q 'kubernetes.io/metadata.name: edge' <<<"$out" || fail "NetworkPolicy does not admit the gateway namespace"
grep -q 'kind: HTTPRoute' <<<"$out" || fail "HTTPRoute did not render"
route="$(awk 'BEGIN{RS="---"} /\nkind: HTTPRoute\n/' <<<"$out")"
[ "$(grep -c 'sectionName: ' <<<"$route")" = 1 ] && grep -q '^    sectionName: install-acme$' <<<"$route" \
  || fail "the HTTPRoute must have exactly one parent, the install listener"
[ "$(awk '/^  hostnames:/{on=1;next} /^  [a-z]/{on=0} on' <<<"$route")" = '  - "*.acme.example"' ] \
  || fail "the provider web app's route must carry exactly the install wildcard"
# Provider addresses: no api./sandbox. host; the provider web app's route is an
# address route (the edge reconciler copies it onto own domains).
if grep -E '^  - "?(api|sandbox)\.' <<<"$out"; then fail "the route names an api. or sandbox. host"; fi
grep -q 'korals.ai/address-route: "true"' <<<"$out" || fail "the provider web app's route lacks korals.ai/address-route"
# The staff site: one exact install host on the same install listener, not an address route.
staff="$(helm template chat "$CHART" "${BASE[@]}" --set-string route.installWildcard= --set route.staffHost=admin.acme.example)" \
  || fail "helm template (the staff site)"
staff_route="$(awk 'BEGIN{RS="---"} /\nkind: HTTPRoute\n/' <<<"$staff")"
grep -q -- '- "admin.acme.example"' <<<"$staff_route" && grep -q '^    sectionName: install-acme$' <<<"$staff_route" \
  && [ "$(grep -c 'sectionName: ' <<<"$staff_route")" = 1 ] && ! grep -q '\*\.' <<<"$staff_route" \
  && ! grep -q 'address-route' <<<"$staff_route" || fail "the staff site's route must be its exact host alone on the install listener, unlabelled"
if helm template chat "$CHART" "${STUB[@]}" --set route.staffHost=admin.acme.example >/dev/null 2>&1; then
  fail "the chart rendered both the provider web app and the staff site in one release"
fi
if helm template chat "$CHART" "${BASE[@]}" >/dev/null 2>&1; then
  fail "the chart rendered with neither route.installWildcard nor route.staffHost"
fi
if helm template chat "$CHART" "${BASE[@]}" --set-string route.installWildcard=chat.acme.example >/dev/null 2>&1; then
  fail "the chart rendered an exact host as route.installWildcard; it is the install domain's wildcard"
fi
btp="$(awk 'BEGIN{RS="---"} /\nkind: BackendTrafficPolicy\n/' <<<"$out")"
[ -n "$btp" ] || fail "the route's BackendTrafficPolicy did not render"
grep -qE '^      kind: HTTPRoute$' <<<"$btp" && grep -qE '^        korals.ai/route-policy: chat-chat-ui$' <<<"$btp" && ! grep -q 'targetRefs:' <<<"$btp" \
  || fail "the BackendTrafficPolicy must select the chart's HTTPRoute (chat-chat-ui) and its own-domain copies by korals.ai/route-policy"
if grep -qE '^ *(compression|compressor|mergeType):' <<<"$btp"; then
  fail "the route's BackendTrafficPolicy must carry no compression and no mergeType: it replaces the Gateway's policy so the edge does not compress (and strip Accept-Encoding from) the SPA, whose nginx serves .br/.gz itself"
fi
grep -q 'name: CONFIG_JSON' <<<"$out" || fail "CONFIG_JSON env did not render"
grep -qF 'value: "{\"maxUploadSizeMb\":200}"' <<<"$out" || fail "CONFIG_JSON does not carry configJson verbatim"
grep -A1 'name: BASE_PATH' <<<"$out" | grep -qF 'value: "/"' || fail "BASE_PATH must render /: the route serves the app at the root of every address"
grep -A2 'name: FRAME_ANCESTORS' <<<"$out" | grep -qF 'value: ""' || fail "FRAME_ANCESTORS must render, empty, when no site may frame the app"
FRAMES=(--set-json 'frameAncestors={"chat.acme.example":["https://acme.example","https://www.acme.example"],"b.acme.example":["https://b.example"]}')
frames="$(helm template chat "$CHART" "${STUB[@]}" "${FRAMES[@]}")" || fail "helm template (frameAncestors)"
grep -qF 'value: "b.acme.example https://b.example\nchat.acme.example https://acme.example https://www.acme.example"' <<<"$frames" \
  || fail "FRAME_ANCESTORS must carry one line per address: its host, then its origins"
if helm template chat "$CHART" "${STUB[@]}" --set-json 'frameAncestors={"chat.acme.example":[]}' >/dev/null 2>&1; then
  fail "the chart rendered a frameAncestors address with no origin"
fi
if helm template chat "$CHART" "${BASE[@]}" --set-string route.installWildcard= --set route.staffHost=admin.acme.example "${FRAMES[@]}" >/dev/null 2>&1; then
  fail "the chart rendered frameAncestors on the staff site"
fi
if grep -q 'MANIFEST_JSON' <<<"$out"; then fail "the retired MANIFEST_JSON env rendered (identity serves each provider's /manifest.webmanifest)"; fi
for key in apiBaseUrl providerSlug; do
  printf '{"maxUploadSizeMb":200,"%s":"x"}' "$key" >"$BAD_CONFIG_FILE"
  stub_args "${REQUIRED_VALUES[@]}"
  if helm template chat "$CHART" "${ARGS[@]}" --set-file "configJson=$BAD_CONFIG_FILE" >/dev/null 2>&1; then fail "the chart rendered a configJson with $key"; fi
done
grep -q 'image: "ghcr.io/korals-ai/chat-ui:1.2.3"' <<<"$out" || fail "image does not carry image.tag"
if grep -q 'API_BASE_URL\|PROVIDER_SLUG\|IMAGE_TAG' <<<"$out"; then fail "the retired API_BASE_URL/PROVIDER_SLUG/IMAGE_TAG env rendered"; fi
for missing in "${REQUIRED_VALUES[@]}"; do
  key="${missing%%=*}"
  rest=()
  for kv in "${REQUIRED_VALUES[@]}"; do [ "$kv" = "$missing" ] || rest+=("$kv"); done
  stub_args "${rest[@]}"
  # The template's own refusal (schema skipped), then the schema's, which
  # refuses before any template runs.
  if err="$(helm template chat "$CHART" "${ARGS[@]}" --set-string "route.installWildcard=*.acme.example" --skip-schema-validation 2>&1)"; then
    fail "chart rendered without $key — it must be required"
  fi
  grep -q "$key is REQUIRED" <<<"$err" || fail "missing $key failed without naming it: $err"
  err="$(helm template chat "$CHART" "${ARGS[@]}" --set-string "route.installWildcard=*.acme.example" 2>&1)" && fail "the values schema let a missing $key through"
  grep -qF -e "- $key:" -e "'/${key//.//}'" <<<"$err" || fail "a missing $key was not refused by the values schema: $err"
done
log "  ✓ chart renders"

log "Pre-build checks complete ✓"
