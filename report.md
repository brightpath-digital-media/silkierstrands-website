# Report: Fix NO-SHIP research-claim findings

Branch: `ds/bp-ss-claims-fix-20261225-1344`

## What changed (file by file)

### 1. Removed "owner feedback" claims / described method as published specifications and ingredient information
- `client/src/pages/HowWeTest.tsx`: updated comment, meta description, JSON-LD description, methodology intro, and comparison-criteria paragraph to "published specifications and ingredient information"; removed the entire "Owner Feedback" card and the now-unused `Users` icon import.
- `client/src/pages/About.tsx`: replaced "published specifications, ingredient lists, and owner feedback" / "published specs, ingredient lists, and owner feedback" with "published specifications and ingredient information" / "published specs and ingredient information" in all three paragraphs.
- `client/src/pages/Home.tsx`: hero copy now says "published specifications and ingredient information".
- `client/src/pages/HairTypePage.tsx`: ranking caption now says "published specs and ingredient information".
- `client/src/components/SiteLayout.tsx`: footer description now says "published specifications and ingredient information".
- `client/src/lib/authors.ts`: header comment and editorial-team bio now say "published specifications and ingredient information".
- `scripts/prerender.mjs`: shampoo/conditioner category description, `/about` description, and `/how-we-test` description now say "published specs and ingredient information".
- `scripts/render-static-bodies.tsx`: no occurrences of "owner feedback" (or "feedback") were present, so no change was needed.

### 2. Fixed source attributions in `client/src/lib/products.ts`
- Line 252 (Moroccanoil): ingredient-list sentence now reads "The published ingredient list names argan oil along with antioxidants and proteins."; product-description sentence now says "positioned to smooth flyaways and add gloss" rather than stating the result.
- Line 537 (Remington Shine Therapy): moved the root-precision trade-off to the editors' assessment; maker's specifications now only support the design claim.
- Line 2050 (Bumble and bumble): changed to "The published ingredient list names six oils: coconut, argan, maize, sweet almond, safflower, and sunflower." and removed the unsupported "weightless / nourishes without residue or weight" result claim from that sentence.
- Similar attribution issues worded as editorial assessment or trimmed:
  - Line 308: scent comparison with Moroccanoil moved to editors' assessment.
  - Line 455: 4.4-star rating separated from maker's specifications ("the listing shows...").
  - Line 764: moisture-loss/structural-weakness purpose moved to editors' assessment from published formula details.
  - Line 1280: removed opinion word "balanced" from the maker's-specs sentence.
  - Line 1587: "fast for a budget tool" moved to editors' assessment; heat-up time stated as a 30-second spec.
  - Lines 1696/1698: result claim hedged as "described as"; removed opinion words "unmistakable" / "sophisticated".
  - Line 2024: removed "for frizz-free results".
  - Line 2274: curl-cream comparison moved to editors' assessment.
  - Line 2385: removed opinion word "unconventional".

### 3. Deleted unsupported result claims
- `client/src/lib/products.ts`: removed "Noticeable results after 3 treatments" (~1946), "Noticeably reduces blow-drying time" (~2353), "and the results are noticeably better than generic curl creams..." (~2276, sentence split kept grammatical), and "and the argan oil and keratin-infused ceramic plates deliver a noticeably smoother, shinier finish" (~3712).
- `scripts/weekly-update.mjs`: removed "Noticeable results after 3 treatments" from the corresponding pros array.

### 4. `scripts/prerender.mjs` hair-dryer category description
- Replaced "deliver salon results at home" with "we review blow dryers based on their published specifications and product details."

### 5. Validator and test
- `scripts/validate-research-claims.mjs`: added simple (always-failing) pattern `owner feedback` (`/\bowner\s+feedback\b/gi`).
- `scripts/test-validate-research-claims.mjs`: added two prohibited cases covering lowercase and "Owner Feedback" capitalization.

No ASINs, affiliate tags, IDs, build steps, report gates, CI workflows, `netlify.toml`, secrets, or signing settings were changed.

## What was verified and how
- `grep -rni "owner feedback" client scripts` (excluding node_modules): no remaining occurrences in client/scripts source except the intentional validator pattern and its test cases.
- `grep -rnE "Noticeable results after 3 treatments|Noticeably reduces blow-drying time|results are noticeably better than generic curl creams|deliver a noticeably smoother, shinier finish|salon results at home" client scripts`: no matches.
- `node scripts/test-validate-research-claims.mjs`: passed (`validate-research-claims: prohibited claims fail and honest negation passes`).
- `node --experimental-strip-types --check client/src/lib/products.ts` and `client/src/lib/authors.ts`: both passed (valid syntax / commas).
- `git diff --check`: passed (no whitespace errors).

## What was not verified
- `pnpm exec tsc --noEmit` was NOT run: no local `node_modules/typescript` is installed in this worktree, and attempts to run `pnpm exec tsc --noEmit`, `npx -y pnpm@10 exec tsc --noEmit`, and `tsc --noEmit` were blocked with "This command requires approval" / required approval and were not executed. Node's TS syntax check was used as a fallback for the edited `.ts` files; `.tsx` edits were structural text removals reviewed by diff.
- The production build / prerender (`pnpm build`, `node scripts/prerender.mjs`) and other validation scripts were not run (no installed dependencies).
- No live pages or rendered HTML were inspected.
- The local commit was NOT created: `git add ...` and `git commit -am ...` were both blocked by the permission layer with "This command requires approval". Changes remain in the working tree (unstaged); nothing was pushed, merged, or deployed.
  - Denied commands: `git add client/src/components/SiteLayout.tsx client/src/lib/authors.ts client/src/lib/products.ts client/src/pages/About.tsx client/src/pages/HairTypePage.tsx client/src/pages/Home.tsx client/src/pages/HowWeTest.tsx scripts/prerender.mjs scripts/test-validate-research-claims.mjs scripts/validate-research-claims.mjs scripts/weekly-update.mjs` and `git commit -am "Fix NO-SHIP research claim findings ..."`.
  - Denial text: "This command requires approval".

## Risks
- Wording changes in product copy were kept minimal and avoid adding facts, but they do change editorial phrasing; a human copy review may still want to check tone.
- Attribution sentences using "According to the product description" / "described as" / "positioned for" were retained where they already frame benefits as the maker's claims. If the reviewer intended all product-description claims to be removed too, further edits would be needed.
- "owner feedback" still appears in `content/notebook.md` / `content/house-style.md` (pipeline documentation outside `client/` and `scripts/`); left unchanged per task scope.
