# Claims Validator Misses Fix Report

## What changed

- `scripts/validate-research-claims.mjs`
  - `star rating`: split the decimal slash-rating match so `X.Y/5` (e.g. `4.6/5`, `4.8 / 5`) is always flagged, while `X.Y/10` is only flagged when the same clause (`[.!?;\n]`-bounded, 40 chars each side) contains rating context (`rating`/`rated`, `score`/`scored`, `star`/`stars`, `review`/`reviews`). `1.5/10`, `1.5/10 dilution`, `1.5/10 ratio` no longer match; `4.6/10 rating`, `1.5/10 stars`, `score: 1.5/10`, `Rated 4.6/10` still do.
  - `star rating`: `N out of N` now also accepts `five`/`ten` as the denominator, so `4.6 out of five` is flagged.
  - `review count`: number forms now accept a trailing `s` (`1000s of reviews`); added rating-context qualifiers `verified`, `global`, and related words so `45,000+ verified reviews` and `45,000 global ratings` are flagged; added a word-star leading alternative (`five-star`) so `five-star reviews` is flagged without a preceding count.
- `scripts/test-validate-research-claims.mjs`
  - Added prohibited cases: `45,000+ verified reviews`, `45,000 global ratings`, `1000s of reviews`, `five-star reviews`, `4.6 out of five`, `Rated 4.6/10 by shoppers.`, `4.6/10 rating`, `1.5/10 stars`, `Customer score: 1.5/10`.
  - Added allowed cases: `1.5/10 dilution`, `Mixed at a 1.5/10 ratio.`, `Use 1.5/10 in the test batch.`, `1.5/10`, plus a rule-list negation covering the new phrases.
- `report.md`
  - Added this report.

No product claims, content, build config, CI, signing, or secrets were changed.

## Verified

- Ran `node scripts/test-validate-research-claims.mjs`: passed. All prohibited cases fail with the expected phrase label; all allowed cases pass.
- Checked the requested edge cases directly against `findResearchClaimViolations`: `1.5/10`, `diluted 1.5/10`, and `1.5/10 dilution ratio` pass; `4.6/5`, `4.6 / 5`, `rated 4.6/10`, `4.6/10 rating`, `score: 1.5/10`, and `1.5/10 stars` flag `star rating`; all five new claim forms flag with the expected labels; existing allowed forms (`24/5 support`, `4/5/2026`, `1/5 cup`, `5-in-1 Shampoo Review`, `2.0 Review`) still pass.
- Ran `node scripts/validate-research-claims.mjs .` against the repo's HTML files: passed (14 HTML files, including `newsletters/` and `client/public/`), i.e. zero violations and no new hits in HTML.
- Compared the old and new validator over all 179 source/text/HTML files in the repo (excluding `.git`, `node_modules`, `dist`): 132 old hits, 139 new hits, 0 removed, 7 added:
  - 5 added hits are in `scripts/test-validate-research-claims.mjs` itself (the newly added test literals; expected).
  - 2 added hits are in client source comments, not visible HTML: `client/src/lib/userReviews.ts` ("at least 3 genuine reviews") and `client/src/pages/ProductReview.tsx` ("≥3 genuine reviews exist"), both flagged as `review count` because `genuine` is now accepted as a qualifier before `reviews`. No content was edited.

## Not verified

- The validator's default target `dist/public` does not exist in this worktree, and `node_modules` is absent, so a full production build and validator run against built output could not be performed without installing dependencies/network access (out of scope).
- No browser-rendered verification was done.

## Risks

- Treating bare `X.Y/10` without rating context as non-violating means a bare `4.6/10` in copy would pass; this is the behavior requested. Rating wording anywhere in the same clause (within 40 chars) enables the flag.
- The review-count qualifier list is English-only and explicit; unseen qualifier adjectives could still slip between a count and `reviews`/`ratings`.
- The added `genuine` qualifier now causes two source-code comment hits (not visible HTML) as noted above.
