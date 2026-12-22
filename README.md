# Korals web app

The chat web app of a Korals install: a React single-page app (Vite,
[assistant-ui](https://github.com/assistant-ui/assistant-ui)) where a team
chats with its AI workspace, works on its files and runs its tools. It is
open source under the MIT licence so that a koral owner can run their own
version of it and change it to fit their product.

This repository is a copy published from the Korals platform's source with
each release of the web app. Issues are welcome; pull requests are not
merged here, since the next release replaces the tree.

## Run your own version

Your copy of the app runs on your own address and talks to your koral's
Korals address (`https://<name>.<platform domain>`, or your own domain on
Korals) for everything else: sign-in, the API, chats and files.

1. **Ask the platform to list your address.** Your koral's origins
   (`https://app.example.com`, exactly as the browser shows it) are provider
   data the platform's staff set. Once listed, your page may call the API
   from that origin, and sign-in returns to it.
2. **Point the app at your koral.** Serve a `/config.json` beside the app:

   ```json
   {
     "maxUploadSizeMb": 200,
     "apiBaseUrl": "https://acme.example.com"
   }
   ```

   `apiBaseUrl` is your koral's address; the app reads its sign-in
   settings, brand and theme from there (`/api/public-config`). Without it,
   the app calls the origin it is served from, as the platform's own copy
   does.
3. **Build and serve it.** `npm ci && npm run build` writes `dist/`; serve
   it as static files with every unknown path falling back to `index.html`
   (see `nginx.conf`, or build the `Dockerfile`). The built image takes
   `/config.json` whole in `CONFIG_JSON` and, in `FRAME_ANCESTORS`, the sites
   that may show your copy in a frame (`app.example.com https://example.com`,
   one line per address; empty for none). Both must be set.

Change anything you like. What stays the platform's: who may do what (the
API checks every call), billing, and the tools the assistant can use.

## Develop

```bash
npm ci
npm run dev           # the dev server; set VITE_API_URL to a koral's address to use it
./app_gate.sh         # what this copy checks: API types, lint, types, build, size, chart
```

- `src/api/generated/` is generated from the platform's public API
  documents in `external/` (`npm run gen:api`); never edit it by hand.
- The unit, component and end-to-end tests stay with the platform's source
  and are not part of this copy.
- Right-to-left languages (Arabic script) are first-class; the app ships no brand
  of its own (name, mark, colours and copy come from the koral).

## Table grid licence

Assistant tables can open in AG Grid Enterprise when the koral turns the
full grid on. AG Grid Enterprise is commercial software: without a licence
key (`ui.agGridLicense` in `/config.json`) each such grid shows AG Grid's
trial notice for a few seconds. Buy a licence from AG Grid to use it in
production.

## Licence

MIT, see `LICENSE`. Code copied from other projects keeps their notices
(`NOTICE`); the agent skills under `.claude/skills/` carry their own
licences (`.claude/skills/VENDORED.md`).
