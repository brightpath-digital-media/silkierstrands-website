# Research Claims Validator Extension Report

## What changed

- `scripts/validate-research-claims.mjs`
  - `review count` pattern now also matches word-quantity review counts (`hundreds`/`thousands`/`millions`/`tens of thousands` + optional `of`) and review counts with a star descriptor between the count/quantifier and the word "reviews"/"ratings" (e.g. `five-star reviews`, `5-star reviews`).
  - `star rating` pattern now also matches decimal slash ratings such as `4.6/5` (and `/10`), while not matching dates like `4/5/2026`, ratios/sizes like `1/5 cup`, or support hours like `24/5`.
- `scripts/test-validate-research-claims.mjs`
  - Added prohibited cases: `4.6/5`, `4.8 / 5 stars`, `45,000 five-star reviews`, `thousands of reviews`, `thousands of 5-star reviews`.
  - Added allowed cases: `5-in-1 Shampoo Review`, `2.0 Review`, `24/5 support`, `4/5/2026`, `1/5 cup`, `not hands-on testing`, and rule text that bans the new phrases.
- `report.md`
  - Added this report.

No real site copy required removal; no ASINs, ids, URLs, affiliate tags, build steps, CI, `netlify.toml`, or secrets were changed. The validator was not wired into the build.

## Verified

- Ran `node scripts/test-validate-research-claims.mjs`: passed. All new prohibited cases fail with the expected phrase label, and all allowed cases pass.
- Grepped site source (`client`, `shared`, `content`, `server`, `newsletters`) for the new literal claim forms (`4.6/5`, `4.8 / 5`, `five-star reviews`, `thousands of reviews`, `thousands of 5-star reviews`): no matches in site copy.

## Not verified

- Full production build and running the validator against built `dist/public` HTML could not be performed because `node_modules` is absent in this worktree and installing dependencies requires network access, which was out of scope. A source-level scan with the validator itself found only false positives in source-code comments/docs (`UserReviewSection.tsx`, `userReviews.ts`, `house-style.md`, `notebook.md`), not in built visible HTML.

## Risks

- The slash-rating pattern intentionally requires a decimal numerator (e.g. `4.6/5`) to avoid matching ratios, dates, and support-hours text. An integer slash rating like `4/5` without nearby "rated"/"rating" wording would not be flagged by this rule.
- The star-descriptor and word-quantity patterns are English-only.
