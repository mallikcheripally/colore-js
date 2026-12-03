# Colore documentation

The site uses the Next.js App Router and exports plain files to `out/`. Cloudflare Workers serves that directory as static assets and applies the generated `_redirects` and `_headers` files.

## Local development

```sh
cd docs
corepack yarn install --immutable
corepack yarn dev
```

Use Node.js 22 locally to match the Cloudflare build (`.node-version`). Corepack selects the Yarn release pinned in `package.json`. The development command builds the search indexes from MDX before starting Next. To refresh them after a content edit, run `corepack yarn node scripts/build-search.mjs --dev`.

To preview the production site with its generated search index and Markdown exports, run `corepack yarn build` and serve `out/` with a static host that supports extensionless HTML URLs. For example, run `corepack yarn dlx serve out`.

## Deploy

`wrangler.jsonc` configures the site. In the Cloudflare dashboard, connect the repository in Workers Builds with the root directory `docs` and the build command `yarn build`; the default deploy command `npx wrangler deploy` uploads `out/`. The Worker name in the dashboard must match `name` in `wrangler.jsonc`. A missing URL returns `404.html` with status 404.

## Content and UI

- Edit current pages in `src/content/v2/`. The v1.4.4 docs use the frozen snapshot in `src/content/1.4.3/`.
- Define the documentation order in `src/content/sidebars.json` and the version labels and URL prefixes in `src/content/versions.json`.
- The docs route compiles Markdown and MDX at build time. Theme tokens live in `src/app/globals.css`. The site header, search, homepage demo, and docs UI each keep their own component styles.
- After static export, the build scripts generate the Markdown endpoints, sitemap, legacy redirects, and per-version search indexes. To check the export, run `yarn test:docs:links` from the repository root.
- To regenerate the homepage system demos, run `yarn build` from the repository root, followed by `node docs/scripts/hero-data.mjs`.
