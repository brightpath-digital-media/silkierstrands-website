# Report: dead featured-comparison links on hair-type pages

## What changed

- `client/src/pages/HairTypePage.tsx`
  - Imported `comparisons` from `@/lib/products`.
  - Added a `featuredComparison` lookup that only keeps `HAIR_TYPE_FEATURED_COMPARISON[slug]` when `comparisons.find((c) => c.slug === entry.slug)` resolves — the same lookup `ComparisonPage.tsx` uses for `/comparison/:slug`. The "Compare These Two" block now renders only when that lookup succeeds.
  - Removed two entries from `HAIR_TYPE_FEATURED_COMPARISON` whose slugs do not exist in `comparisons`, so the new regression test passes:
    - `coarse` → `olaplex-no8-vs-moroccanoil-mask`
    - `normal` → `moroccanoil-vs-olaplex-no7-oil`
  - No new comparison, product claim, or replacement entry was written.
- `scripts/test-hair-type-featured-comparisons.mjs` (new)
  - Plain `node --test` test with no dependencies. Parses `HAIR_TYPE_FEATURED_COMPARISON` from `HairTypePage.tsx` and the `comparisons` array from `client/src/lib/products.ts`, and fails listing any featured slug that has no matching comparison. Verified it failed with the two slugs above before they were removed, then passed after.
- `report.md` (new): this report.

## Other dead slugs found

Every entry in `HAIR_TYPE_FEATURED_COMPARISON` was checked against `comparisons` in `client/src/lib/products.ts`:

| Hair type | Featured slug | Exists? |
| --- | --- | --- |
| coarse | `olaplex-no8-vs-moroccanoil-mask` | **No — dead** |
| dry | `pureology-hydrate-vs-redken-all-soft` | Yes |
| fine | `bumble-invisible-oil-vs-verb-ghost-oil` | Yes |
| thick | `dyson-supersonic-vs-shark-hyperair` | Yes |
| curly | `philip-kingsley-elasticizer-vs-christophe-robin-mask` | Yes |
| normal | `moroccanoil-vs-olaplex-no7-oil` | **No — dead** |
| color-treated | `joico-color-balance-vs-matrix-biolage-hydrasource` | Yes |

The stale slugs are still present in `COMPARISON_AUTHOR_MAP` in `client/src/lib/authors.ts` and `scripts/prerender.mjs`; those are harmless fallback maps and were left untouched per scope.

## Suggestions (not applied)

If the content team wants featured links for the two hair types, existing comparisons already in the data that may fit (not swapped in):
- For **coarse**: `sheamoisture-manuka-honey-vs-amika-soulfood-mask` (hair masks, `hairTypes` includes `coarse`, `curly`, `dry`) or `sheamoisture-manuka-honey-vs-christophe-robin-regenerating-mask` (masks, includes `coarse`).
- For **normal**: `moroccanoil-treatment-vs-olaplex-no7-bonding-oil` (oils, `hairTypes` includes `all`, `dry`, `frizzy`, `coarse`) is the closest existing match by title, though it does not list `normal`.

## Verification

- `node --test scripts/test-hair-type-featured-comparisons.mjs` — failed before the dead entries were removed (listing both slugs), passed after.
- `node --test scripts/test-strip-json-fence.mjs` — passed.
- `node --test scripts/test-weekly-newsletter-selection.mjs` — passed.
- Confirmed via source parsing that the remaining five featured slugs all exist in `comparisons` and that `ComparisonPage.tsx` resolves comparisons with `comparisons.find(c => c.slug === slug)`.

## What could not be verified

- TypeScript check (`npm run check` / `tsc --noEmit`) was not run because `node_modules/.bin/tsc` is not installed in this worktree and installing packages is out of scope.
- No app build or live browser/HTTP check was run (no packages installed, network calls prohibited).
- No other scripts such as `scripts/validate-routes.mjs` were run; it depends on generated `scripts/site-data.json`, which is absent here.

## Risk

- Low: the render guard mirrors the comparison route's lookup, and only dead map entries were removed. The two hair-type pages (`coarse`, `normal`) now simply omit the "Compare These Two" block rather than linking to a 404. If those comparisons are added later, entries need to be re-added to `HAIR_TYPE_FEATURED_COMPARISON`.
