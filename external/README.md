# external/

The few files this app reads that belong to the Korals platform, not to the
app. In the Korals source they are links to the platform's own files; in the
published copy of this app they are those files, so both build the same way.

- `identity.openapi.json`, `dispatcher.openapi.json`: the public API
  documents (what the edge publishes at `/api/openapi/<service>.json`,
  without `/internal/*`). `gen_api.sh` generates `src/api/generated/` from
  them. Never edited here.
- `roles/`: the frames the workspace sends for a turn that hands work to
  project roles, replayed by the tests (not in the published copy).
- `parallel_gates.sh`: the helper `app_gate.sh` runs its checks with.
