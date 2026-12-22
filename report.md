# Task Q-20261106 (SS part) + Q-20261209-ss-newsletter-trim

## Files changed

- `vite.config.ts`
  - Added `vitePluginOptionalAnalytics()`, a Vite `transformIndexHtml` plugin (order `pre`) that delegates to `transformAnalyticsScriptTag`.
  - Reads both Vite's `config.env` and `process.env` so variables from `.env` files or the build environment are honoured.
- `scripts/analytics-script-tag.mjs` (new)
  - Pure helpers `analyticsConfigured(env)` and `transformAnalyticsScriptTag(html, env)`.
  - Keeps the `%VITE_ANALYTICS_ENDPOINT%/umami` script tag only when both `VITE_ANALYTICS_ENDPOINT` and `VITE_ANALYTICS_WEBSITE_ID` are non-empty strings; otherwise removes the whole `<script>...</script>` tag.
  - `scripts/prerender.mjs` reads the built `dist/public/index.html` shell and copies it for every prerendered route, so stripping the tag during `vite build` also removes it from every prerendered page. No other generator copies the tag.
- `client/src/pages/ProductReview.tsx`
  - Hair-type link list now filters `product.hairTypes` through `getHairTypeBySlug(ht)` before taking the first three, so only existing `/hair-type/<slug>` pages are linked.
- `scripts/prepare-weekly-newsletter.mjs`
  - Added exported pure function `previewTextFrom(excerpt, maxLength = 160)` (and `PREVIEW_TEXT_MAX_LENGTH`).
  - Returns short excerpts unchanged; long excerpts are cut only on whitespace token boundaries, never mid-word or mid-number (e.g. `S1.25` stays whole or is dropped whole), with a single-character ellipsis `…` included in the 160-character cap.
  - `metadata.previewText` now uses `previewTextFrom(article.excerpt)`.
  - Wrapped the top-level `main()` call in a CLI-entry check so importing the module in tests does not run the main flow.
- `scripts/test-newsletter-preview-text.mjs` (new, `node --test`)
- `scripts/test-analytics-script-tag.mjs` (new, `node --test`)
- `report.md` (this file)

## Verification

### Tests run

`node --test scripts/test-newsletter-preview-text.mjs scripts/test-analytics-script-tag.mjs`

```
✔ analytics script is removed when both variables are unset
✔ analytics script is removed when only one variable is set
✔ analytics script is kept when both variables are set
✔ analytics script is removed after placeholders were already resolved
✔ short excerpt is returned unchanged
✔ long excerpt is cut on a word boundary within 160 characters with an ellipsis
✔ model number S1.25 is kept whole when it fits
✔ model number S1.25 is dropped whole when it does not fit
ℹ tests 8
ℹ pass 8
ℹ fail 0
```

Existing tests:

- `node scripts/test-weekly-newsletter-selection.mjs` — all 5 cases passed (`ALL PASS scripts/test-weekly-newsletter-selection.mjs`).
- `node scripts/test-strip-json-fence.mjs` — passed.

### Analytics transform check

Applied `transformAnalyticsScriptTag` to the real `client/index.html` with env unset and checked the resulting HTML body: the `/umami` tag is gone, `contains %VITE_: false`, while the app module script and GA4 script remain. With both variables set the tag is preserved for Vite to substitute.

### Internal-link audit (static; see build limitation below)

Expected output files: prerendered `.html` files for `/`, `/reviews`, `/comparisons`, `/about`, `/hair-quiz`, `/how-we-test`, 6 categories, 85 reviews, 63 comparisons, 7 hair types, 2 authors; plus `client/public` assets (`404.html`, `guides/*.pdf`, etc.) and the 3 legacy redirects in `netlify.toml`.

All static/dynamic links from the client source and data resolved to an output file or query-agnostic route, except these 11 distinct `/hair-type/<token>` targets emitted from `ProductReview.tsx` using non-canonical `product.hairTypes` values (no prerendered file and no redirect rule):

| Broken internal href | Emitted link occurrences before fix |
| --- | ---: |
| `/hair-type/all` | 22 |
| `/hair-type/blonde` | 2 |
| `/hair-type/coily` | 4 |
| `/hair-type/damaged` | 2 |
| `/hair-type/frizzy` | 3 |
| `/hair-type/gray` | 2 |
| `/hair-type/medium` | 4 |
| `/hair-type/oily` | 3 |
| `/hair-type/thinning` | 2 |
| `/hair-type/type4` | 1 |
| `/hair-type/wavy` | 2 |

Total: 47 rendered link occurrences across 35 product pages. Fixed at the source in `ProductReview.tsx` by linking only canonical hair-type slugs that have a page; none of these invalid hrefs are emitted after the change.

Sitemap audit: every sitemap `<loc>` has a matching route output and every route output appears in the sitemap. All 7 quiz guide PDFs exist and match the 7 quiz hair-type IDs.

### Left open / not verified

- **Build could not be run in this worktree.** `node_modules` is absent, and package-manager commands were denied by the permission check: `pnpm --version` and `pnpm install --offline --frozen-lockfile` each returned `This command requires approval`. Per the task rules, no network install or global install was attempted. Therefore the requested `vite build` + `grep %VITE_ dist/public` proof, and an actual built-HTML crawl of all internal hrefs, were not executed. The transform and link conclusions above come from unit tests and static source/data analysis.
- `node scripts/validate-routes.mjs` could not run because it depends on generated `scripts/site-data.json` (normally produced by the `tsx` extract step, which needs installed dependencies).
- Non-canonical `hairTypes` tokens remaining in `client/src/lib/products.ts` data (counts): `all` (24), `blonde` (2), `coily` (5), `damaged` (2), `frizzy` (3), `gray` (2), `medium` (4), `natural` (1), `oily` (3), `thinning` (2), `type4` (1), `wavy` (2). They no longer produce links, but deciding whether any should map to an existing hair-type page (e.g. `curly` or `dry`) or be normalised in the data is an editorial/content decision and was left open to avoid inventing mappings.
- Risk: the Vite plugin integration (`transformIndexHtml` order and local `.mjs` import in `vite.config.ts`) has not been exercised by a real Vite build in this environment; its pure transform logic is unit tested.
- Local commit was not completed: `git add report.md client/src/pages/ProductReview.tsx scripts/prepare-weekly-newsletter.mjs scripts/analytics-script-tag.mjs scripts/test-analytics-script-tag.mjs scripts/test-newsletter-preview-text.mjs vite.config.ts` returned `This command requires approval`. The changes remain in the working tree; nothing was pushed.
