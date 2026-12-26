# Report — Product claim cleanup and research-claims validator extension

## What changed

### `client/src/lib/products.ts`
Removed or neutrally reworded unverifiable claims in product and comparison copy, without adding new facts:

- Removed clinical / scientific credibility claims: "clinically studied", "clinically tested", "clinically proven", "scientifically validated", "scientifically positioned", "scientifically advanced", "scientifically proven", and "clinical and consumer evidence".
- Removed third-party lab testing and performance-percentage claims for VERB Ghost Oil (including 118% more shine and 70% less frizz), and removed the Moroccanoil "independent lab study" / hydration-percentage wording from the comparison verdict and citation claim.
- Removed inline Amazon review counts and star-rating claims throughout `fullReview`, `shortDescription`, `pros`, `editorNote`, `winnerReason`, and `verdict` fields (for example "45,000+ reviews", "61,000 Amazon reviews at 4.6 stars", "110,000+ Amazon ratings", "14,000 Amazon reviews").
- Neutralized associated merchandising/ranking phrasing found alongside those claims ("best-selling ... on Amazon", "#2 in Dry Shampoos", "world's #1 dry shampoo brand", "proven track record", "proven effectiveness", "proven versatility", "proven formula").
- Replaced removed `pros` entries with neutral wording drawn from facts already in the same records. No `pros` or `cons` array was emptied.
- Also neutralized two unsupported numeric performance comparisons ("80% of the Dyson's performance", "70% of the Airwrap's curl quality at 8% of the price").
- No ASIN, id, slug, affiliate tag, URL, image URL, price, rating/reviewCount field, import, or export was changed. No new product/tool facts were introduced.

### `scripts/weekly-update.mjs`
Updated only the duplicated Olaplex No. 3 record copy (near line 572–573) to match the cleaned `products.ts` wording:
- `fullReview`: removed "most scientifically validated ... 45,000+ Amazon reviews reflect its genuine efficacy" and "scientifically positioned".
- `pros`: replaced "Scientifically proven bond-building technology" and "45,000+ reviews validate efficacy" with "At-home bond-building treatment for damaged hair" and "Bis-aminopropyl diglycol dimaleate technology".
- Left the existing `FORBIDDEN_TESTING_CLAIM` rule, comments, and all other weekly-update logic unchanged.

### `scripts/validate-research-claims.mjs`
- Added negatable patterns that fail on:
  - clinically tested / clinically proven / clinically studied / clinically validated
  - scientifically proven / scientifically validated / scientifically advanced
  - third-party lab testing (including third party / laboratory / tested / results variants)
  - dermatologist tested
  - percentage-of-users results (literal "percentage-of-users", numeric "N% of users/participants/customers/respondents", and "N out of M users")
  - review counts (e.g. "45,000+ reviews", "45,000 Amazon reviews", "1,000-review") and numeric star ratings (e.g. "4.6 stars", "4.6-star")
  - owner reviews, owner reports, owner experiences
- Extended negation handling so rule/prompt text that bans these phrases passes, including comma-separated lists after rule verbs ("Do not use ...", "Never publish ...", "Forbid ..."), while still failing affirmative claims after a contrast conjunction ("not cheap, and it is clinically proven").
- Left existing first-person testing and former reviewer-name rules intact; the validator's manual/non-enforced build status is unchanged.

### `scripts/test-validate-research-claims.mjs`
- Added prohibited cases for every new phrase family and the owner variants.
- Added allowed rule-text cases for the new phrase families, plus a contrast-clause negative test ensuring a real affirmative claim still fails.

### `report.md`
- This report.

## Verified

- `node scripts/test-validate-research-claims.mjs` — passed:
  `validate-research-claims: prohibited claims fail and honest negation passes`
- Regex scan of `client/src/lib/products.ts` and `scripts/weekly-update.mjs` for the banned claim phrases (clinical/scientific claims, proven, third-party lab, dermatologist, owner variants, numeric review counts, numeric star ratings, percentage-of-users, best-selling/rank claims) — no matches remain.
- Repo-wide scan of `client/`, `scripts/`, `content/`, `server/`, `shared/` — remaining matches are only rule text in `content/house-style.md` and code comments (`UserReviewSection.tsx`, `userReviews.ts`), not product copy; rule text was left unchanged.
- Checked no empty `pros: []` / `cons: []` arrays in `products.ts`.
- Reviewed `git diff` for `products.ts` and `weekly-update.mjs`: no ASIN, id, slug, affiliate tag, URL, or build-step lines changed; `package.json`, CI, `netlify.toml`, secrets, and signing were untouched.
- `git diff --stat`: `products.ts` 70/70 lines, `weekly-update.mjs` 2/2 lines, validator 47 additions / 9 deletions, test 18 additions.

## Not verified

- **Local commit was not created**: `git add client/src/lib/products.ts scripts/weekly-update.mjs scripts/validate-research-claims.mjs scripts/test-validate-research-claims.mjs report.md` was blocked with `This command requires approval`. No push, merge, or deploy was attempted. The changes and `report.md` remain uncommitted in the working tree.
- `npx -y pnpm@10 exec tsc --noEmit` was **not run**: the harness responded `This command requires approval`. The local `./node_modules/.bin/tsc --noEmit` attempt also required approval, and no local `node_modules/.bin/tsc` is present.
- Full site build / prerender and running `validate-research-claims.mjs` against actual `dist/public` HTML were not run (no installed dependencies / no built `dist`). Only the validator unit test was run.
- No browser or runtime rendering check was performed.

## Risk

- TypeScript compilation is unverified due to the approval block; edits only changed text inside existing string literals, so syntax risk is low.
- Static numeric `rating` / `reviewCount` fields remain in product records as internal data (unchanged by request scope); they are no longer mentioned in copy, but any future renderer that displays them directly would conflict with `CONTENT_RULES.md`.
- Some reworded copy may read slightly more generic where claim sentences were deleted; no new facts were added.
- The validator is intentionally manual/non-enforced (unchanged), so it will not block builds unless invoked.
