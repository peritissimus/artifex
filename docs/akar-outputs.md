# Ākār on Artifex

The study is a [blog post](../src/content/blog/akar.mdx) at `/blog/akar`. Its six groups of drawings start at `#shapes`. A drawing has its own anchor, for example `#quilt-star`. Artifex serves each drawing as an individual SVG. The article, Markdown edition and RSS entry build without the research checkout.

The article compares four credited textile details with two drawings. It presents 116 distinct one-ink drawings from 117 works. The separate Ākār project retains the catalogue, paintings, tracing tools and nine further drawings whose traditions are unconfirmed.

- `public/akar/ink/` contains 116 standalone SVGs with embedded credits.
- `src/data/akar-display.json` supplies the groups, descriptions, source links and individual file checksums. Only a changed drawing gets a new cache key.
- `public/akar/details/` contains the four published illustrations. The two Kantha details are `kantha-star-flower` and `kantha-star-flower-3`. The two Phulkari details are `phulkari-lozenge` and `phulkari-white-diamond`. The captions, alt text and links refer to those exact works.
- Cloudflare Pages handles former page bookmarks through `public/_redirects`. The two main shortcuts also work in Astro development. Former archive URLs return 404.

## Refresh the selection

Run `pnpm export:artifex` in the independent Ākār project. Sync only `public/akar/ink/` and `src/data/akar-display.json` from its `output/artifex/` directory to their matching paths here. Keep the four illustrations paired with their credited records. Check the counts in the essay and tests, then refresh the social card with `pnpm og:generate` if the title or description changed.

Keep print layouts and bundled downloads in the study project. The Artifex build fails if its output contains a ZIP file.

## Verify

```sh
pnpm install --frozen-lockfile
pnpm playwright:install
pnpm build
pnpm test:unit
pnpm test:pages
pnpm exec playwright test tests/e2e/akar-outputs.spec.ts
```
