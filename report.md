# Report: research-based copy rewrite

## What changed (file by file)

### `client/src/lib/products.ts`
- Rewrote category descriptions (lines ~89, 116, 134) to remove "we test" / "we review" / "tested for" claims.
- Rewrote every first-person or implied first-hand testing passage in product `fullReview` text, `editorNote` text, and product `pros`/`cons` items (for example, all "We tested this on…" paragraphs and "our top pick/recommendation" first-person phrasing).
- Replaced testing claims with source-attributed wording such as "According to the product description…", "According to the published ingredient list…", and "Based on the maker's specifications…", using only facts already present in the same product entry.
- Deleted invented test durations, hair types tried, and observed results (including related `pros`/`cons` items such as "Noticeable softness after first use", "Results take 2+ weeks…", "Immediate, visible results", "Noticeable results after 3 treatments", "Visible reduction in breakage within 3 weeks…", "Visible shedding reduction by week six in our 90-day test", "Fastest drying time tested", "Long-lasting results (3-4 washes)", "4-minute treatment time — fastest professional-grade repair available", and "Results require consistent use over 4–6 weeks…").
- Rewrote the two T3 `commerceNotice` entries to remove "hands-on findings" wording.
- Left existing research-based / third-party testing references ("Independent testing published by Byrdie", "clinically tested", etc.) and the honest-negation comparison notes ("not hands-on testing", "no hands-on testing was performed") unchanged.
- Kept all ASINs, affiliate tags, links, prices, ratings, review counts, image URLs, and other product facts unchanged.
- `Renata Cole` and `Jamie Lin` do not appear anywhere in `client/src/lib/products.ts` (nor in `scripts/weekly-update.mjs`), so no free-text name removals were needed there. `client/src/lib/authors.ts` was not touched.

### `scripts/weekly-update.mjs`
- Rewrote all 34 weekly product `fullReview` entries that contained "We tested this on…" / "after testing…" / "we've reviewed…" passages into research-based, source-attributed copy using only facts already in each entry; removed invented durations, hair types tried, and observed results.
- Added an "EDITORIAL GENERATION RULES" block near the top that explicitly forbids first-person or implied first-hand testing claims in generated content and requires research-based attribution.
- Added `FORBIDDEN_TESTING_CLAIM` and `assertResearchBasedCopy()` and wired it into the product and comparison insertion loops, so the template rejects any product or comparison copy matching those testing-claim patterns before writing.
- Kept all ASINs, links, prices, ratings, and other product facts unchanged.

## Commands run and results
- `git grep -n -iE "we test|we tested|we've tested|after testing|in our testing|hands-on testing" -- client/src/lib/products.ts scripts/weekly-update.mjs`
  - Result: only the existing honest negations in `products.ts` comparison entries ("…not hands-on testing." and "…no hands-on testing was performed."). No testing claims remain.
- `node --check scripts/weekly-update.mjs`
  - Result: passed (no output, exit 0).
- `git diff -U0 -- client/src/lib/products.ts scripts/weekly-update.mjs | grep -E '^[+-]' | grep -E 'asin:|price:|priceDisplay:|rating:|reviewCount:|imageUrl:|amazonImageUrl:|tag=|amazon.com'`
  - Result: no output, confirming no commerce identifiers or affiliate links changed in the diff.
- `git diff --check`
  - Result: passed (no whitespace errors).
- Template-literal sanity check (Python count of backticks in both files)
  - Result: both files have an even number of backticks.
- `git grep` / project search for `Renata`, `Jamie`, `author`
  - Result: no matches in either target file.

## What was not verified
- `pnpm exec tsc --noEmit` and `pnpm build` could NOT be run in this environment: `pnpm` is not installed (`which pnpm` -> not found), `node_modules` is absent in this worktree, and installing dependencies/tooling would require network access and global installs, which are prohibited by the task rules. These two acceptance commands therefore remain unverified.
- No runtime/browser render check was performed.
- No automated content-validator scripts (e.g., `scripts/validate-*.mjs`) were run, because dependencies/tooling are not installed.

## Risk
- The rewritten copy intentionally removes specific tested hair types, durations, and observed outcomes; some entries now state fewer specific claims than before, which is expected per the task.
- Since `tsc` and `vite build` could not run, there is a small residual risk of a syntax/type issue in the edited files, though edits were line-scoped string changes, backtick parity was checked, `node --check` passed for the `.mjs` file, and `git diff --check` passed.
- `scripts/weekly-update.mjs` now throws if future weekly copy contains forbidden testing-claim patterns; this is intentional enforcement of the new rule.
