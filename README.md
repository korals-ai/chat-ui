# Korals web app

The chat web app of a Korals install: a React single-page app (Vite,
[assistant-ui](https://github.com/assistant-ui/assistant-ui)) where a team
chats with its AI workspace, works on its files and runs its tools. It is
open source under the MIT licence so that a koral owner can run their own
version of it and change it to fit their product.

This repository is a copy published from the Korals platform's source with
each release of the web app. Issues are welcome; pull requests are not
merged here, since the next release replaces the tree.

## Three ways to offer it

| | Who runs it | You can change | Updates |
| --- | --- | --- | --- |
| **The platform's copy** | Korals, on your Korals address or your own domain | Name, logo, colours, font, texts, header links | Korals ships them |
| **The image**, unchanged | You | The same, and where it is served: your own address, or a path of your site | You pull a newer tag |
| **The source** | You | Anything | You merge a newer tag, build and deploy |

All three use the same koral: the same people, chats, files, credit and
permissions. You can move between them, or run your own copy while the
platform's stays up.

## Run your own copy

Your copy of the app runs on your own address and talks to your koral's
Korals address (`https://<name>.<platform domain>`, or your own domain on
Korals) for everything else: sign-in, the API, chats and files.

1. **Ask the platform to list your address.** Your koral's origins
   (`https://app.example.com`, exactly as the browser shows it, or
   `https://example.com/assistant` for an app under a path of your site) are
   provider data the platform's staff set. Once listed, your page may call
   the API from that origin, and sign-in and payments return to it.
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
3. **Run it**, from the image or from the source, below.

### From the image

Each release is a public image (linux/amd64) with the version of its tag here:

```bash
docker run -p 8080:80 \
  -e BASE_PATH=/ \
  -e FRAME_ANCESTORS= \
  -e CONFIG_JSON='{"maxUploadSizeMb":200,"apiBaseUrl":"https://acme.example.com"}' \
  ghcr.io/korals-ai/chat-ui:<version>
```

All three must be set. `CONFIG_JSON` is `/config.json` whole;
`FRAME_ANCESTORS` the sites that may show your copy in a frame
(`app.example.com https://example.com`, one line per address; empty for none);
`BASE_PATH` the path the app is served under (`/` at the root of its address).

### From the source

Start from a release tag (`v<version>`) and build the same image from your
tree. It takes the same three settings:

```bash
docker build --build-arg VERSION=<version>-acme.1 \
  --build-arg PREVIOUS_IMAGE=no-previous -t acme/chat-ui .
```

`VERSION` starts with the release you began from: the platform reads it to
know which release your copy speaks (next section). From your second build on,
give your last image as `PREVIOUS_IMAGE`, so a page left open keeps finding its
files.

Without Docker, `npm ci && npm run build` writes `dist/`; serve it as static
files with every unknown path falling back to `index.html` (see `nginx.conf`).

### Keep your copy up to date

The platform updates on its own schedule, and your copy does not follow. When
a change needs a newer web app, the platform raises the oldest version it
serves; an older copy then shows "Update required" in its chats until you
deploy a newer one. Pin a version, and move to new releases regularly.

### Do you need to change the code?

| You want | Use |
| --- | --- |
| Your name, logo, colours, font, and a header with links to your other pages | Your koral's brand and theme, set as data: no copy to run |
| The chat under a path of your own site | The image, with `BASE_PATH` |
| Other screens or behaviour | The source |

### Under a path of your site

To serve the app at `https://example.com/assistant`:

1. Have the platform list `https://example.com/assistant` (step 1). It
   may stand beside `https://example.com` itself, when another page of your
   site signs in there.
2. Run the image with `BASE_PATH=/assistant`: letters, digits, `-` and `_`
   between slashes, no slash at the end.
3. Have your site's proxy send `/assistant/` to it **without the prefix**, and
   `/assistant` to `/assistant/`. In nginx (the slash after the port is what
   drops the prefix):

   ```nginx
   location = /assistant { return 301 /assistant/$is_args$args; }
   location /assistant/ {
       proxy_pass http://chat-ui:80/;
       proxy_set_header Host $http_host;
   }
   ```

Without the image, build with `npm run build` and run
`docker-entrypoint.d/42-base-path.sh`'s two edits on `dist/index.html` and
`dist/developers.html` yourself: the prefix on their root addresses, and the
path in `<meta name="base-path">`.

**Every script on your site can act as the signed-in person.** A browser
separates sites by origin, not by path, and the app keeps its sign-in in the
origin's `localStorage`. An analytics tag, or a hole in another page of
`example.com`, can then read it. If your site runs scripts you do not trust
that far, give the app an address of its own (`https://chat.example.com`).

In code: a `<Link>` or `navigate()` takes a path without the prefix; anything
handed to the browser itself goes through `src/lib/basePath.ts`.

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
