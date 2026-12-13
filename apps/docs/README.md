# SourceContacts Research docs site

Astro 7.3 + [Starlight](https://starlight.astro.build) + `starlight-openapi`.
SourceContacts Research is based on [OpenGTM](https://github.com/debpalash/OpenGTM),
licensed under AGPL-3.0. This fork has no docs domain yet. Set `DOCS_SITE_URL`
(for example `DOCS_SITE_URL=https://docs.example.com bun run build`) when you
build for a deploy: without it the build has no canonical URLs, sitemap or social
preview image, and `public/llms.txt` links to the page sources in the repository.
The deploy configuration (`wrangler.jsonc`, `.github/workflows/docs.yml`) is still
the upstream one, which publishes **https://opengtm.palash.dev** as a Cloudflare
Worker with static assets. Change it, and add the sitemap line to
`public/robots.txt`, before deploying this fork's docs anywhere.

Brand assets: `src/assets/sourcecontacts-*.svg` (outlined Geist, no font needed),
`public/favicon.svg`, and the PNGs that `bun run favicons` and `bun run og`
render from them.

```bash
bun install                 # from the repo root (workspace)
bun run --cwd apps/docs dev # http://localhost:4321
bun run --cwd apps/docs build
bun run --cwd apps/docs preview            # add --ignore-lock to run several previews at once (Astro 7.3)
```

## REST API reference

`openapi/openapi.json` is rendered under `/api/`. It is a snapshot exported from
the 3.x Python app; the generator (`scripts/export_openapi.py`) was removed with
that runtime and the Go API does not yet export its own spec, so edit or replace
the file by hand and verify routes against a running server.

## Deploy

```bash
bunx wrangler login
bun run --cwd apps/docs build
bun run --cwd apps/docs cf:deploy
```

The `custom_domain` route in `wrangler.jsonc` binds `opengtm.palash.dev` on
the first deploy. CI can do the same via `.github/workflows/docs.yml` once the
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets exist.
