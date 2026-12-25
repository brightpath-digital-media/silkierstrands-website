# Report — Research-based site shell & persona removal

Date: 2026-12-25
Branch: `ds/bp-ss-claims-shell-20261225-1327` (local commit only; not pushed)

## Scope and non-edits

- `client/src/lib/products.ts` and `scripts/weekly-update.mjs` were **not edited** (second job).
- No affiliate tags, links, ASINs, prices, ratings, stock, or efficacy claims were added or changed. No ASINs invented.
- No CI workflows, Netlify build command, secrets, or signing were touched.
- The validator was written from the task spec rather than copied from `/Users/kyle/Code/trail-built`, because the working rule restricts work/reads to this directory.

## What changed, file by file

### 1. Testing claims → research-based wording

- `client/src/components/SiteLayout.tsx` — footer description replaced with research-based wording (published specifications, ingredient lists, owner feedback).
- `client/src/pages/Home.tsx` — hero copy now says research-based, "not hands-on testing"; "Tested & Approved" → "Researched & Selected"; "Latest from the Lab" → "Latest Reviews".
- `client/src/pages/About.tsx` — meta title/description and methodology copy rewritten: research-based, not hands-on testing, using published specs/ingredient lists/owner feedback; removed two-week testing, simultaneous testing, and "products we have tested" claims.
- `client/src/pages/HowWeTest.tsx` — rewritten as a research-method page at the same URL (`/how-we-test`): published specifications, ingredient lists, owner feedback, research-based comparison criteria, honest "not hands-on testing" statement, updated rating scale and "What We Don't Do". Meta title/description and Article JSON-LD updated; author is Organization.
- `client/src/pages/ProductReview.tsx` — byline, editor's note attribution and "Reviewed by" now attribute to SilkierStrands Editorial Team (Organization); "How we test" link text → "How we research" (URL unchanged); Article/Review/Product/ItemList JSON-LD author is Organization.
- `client/src/pages/ComparisonPage.tsx` — same byline/link/JSON-LD changes; removed named-author lookup.
- `client/src/pages/CategoryPage.tsx`, `AllReviews.tsx`, `HairTypePage.tsx`, `HairQuiz.tsx`, `client/src/lib/hairTypes.ts` — additional visible "Expert-tested"/"Hand-tested" shell copy changed to "Research-based" / research-backed wording.
- `scripts/prerender.mjs` — /about and /how-we-test meta title/description/breadcrumb updated; "Expert-tested" category description changed; Product+Review and Article JSON-LD authors changed from Person to Organization; author persona data/maps/getters and author page prerender loop removed.
- `scripts/render-static-bodies.tsx` — removed `/author/renata-cole` and `/author/jamie-lin` routes.

### 2. Persona removal

- `client/src/lib/authors.ts` — rewritten to a single Organization entry ("SilkierStrands Editorial Team", url `/about`); kept exports `Author`, `authors`, `getAuthorBySlug`, `getAuthorById`, `getAuthorForProduct`, `getAuthorForComparison` for compatibility.
- `client/src/pages/AuthorPage.tsx` — persona page content removed; now a minimal `<Redirect to="/about" replace />` component (file could not be deleted because `rm` was denied by the permission check).
- `client/src/App.tsx` — removed `AuthorPage` import and `/author/:slug` route.
- `client/src/lib/seo.ts` — removed unused `buildPersonSchema` (Person JSON-LD helper).
- `client/src/lib/commerceSeo.ts` — `editorialProductSchema` / `commerceItemListSchema` now always emit an Organization author (optional Person author parameter removed).
- `scripts/generate-sitemap.mjs` — removed author slugs and `/author/*` sitemap entries; log line updated.
- `client/public/sitemap.xml` — removed `/author/renata-cole` and `/author/jamie-lin` entries.
- `netlify.toml` — added `301` redirect `/author/*` → `/about` (`force = true`) above the catch-all `/*` 404 rule.

### 3. Weekly article prompt

- `scripts/generate-weekly-article.mjs` — added two prompt instructions: forbid any first-hand testing claim, and forbid any named reviewer/byline (attribute to the SilkierStrands Editorial Team organization).

### 4. Validator and test

- `scripts/validate-research-claims.mjs` (new) — scans built visible HTML text (`dist/public` by default or a directory argument; strips scripts/styles/tags, decodes entities). Fails on `we test`, `we tested`, `we've tested`, `after testing`, `in our testing`, affirmative `hands-on testing`, `Renata Cole`, `Jamie Lin` (case-insensitive). Allows the honest negation (`not hands-on testing`, also `no`/`never`/`without`/negative contractions within a short window). Exports `findResearchClaimViolations`, `htmlToVisibleText`, `scanDirectory`. **NON-ENFORCED**: not added to `package.json`, the Netlify build command, or CI.
- `scripts/test-validate-research-claims.mjs` (new) — node assertions for prohibited claims (fail) and honest negations (pass), including script/style exclusion in HTML.

## Commands run and results

- `node scripts/test-validate-research-claims.mjs` → **passed**: `validate-research-claims: prohibited claims fail and honest negation passes`.
- Validator CLI sanity check against temp HTML in `/tmp` → good fixture exit `0`; bad fixture exit `1` with `we tested` and `Renata Cole` findings.
- `node --check` on `scripts/prerender.mjs`, `generate-sitemap.mjs`, `generate-weekly-article.mjs`, `validate-research-claims.mjs`, `test-validate-research-claims.mjs` → **all syntax OK**.
- `pnpm install` → **could not run**: `pnpm` is not installed (`which pnpm` → not found) and the Bash permission check replied `This command requires approval`.
- `pnpm exec tsc --noEmit` → **could not run**: permission check replied `This command requires approval` (and `pnpm` is absent).
- `npx --yes pnpm@10.15.1 --version` → **could not run**: permission check replied `This command requires approval`.
- `rm client/src/pages/AuthorPage.tsx` → **denied** by permission check; file was replaced with a redirect component instead.

## What was not verified

- Dependency install, `tsc --noEmit`, and `pnpm build` were not run because `pnpm`/`node_modules` are unavailable and install commands were denied. TypeScript correctness of the TSX edits was checked by inspection only.
- `pnpm build` and the full Netlify build pipeline (extract-site-data, render-static-bodies, generate-sitemap, prerender, validators) were not executed. `scripts/static-bodies.json`/`site-data.json`/`dist` were not regenerated.
- The validator was not run against a fresh `dist/public`. Note that the untouched `client/src/lib/products.ts` (other job) still contains legacy first-hand testing copy, so a full build would surface violations from that file until the other job lands.
- Runtime behaviour of the `netlify.toml` redirect was not tested with Netlify CLI.

## Local commit

- `git add <changed files>` → **denied**: `This command requires approval`.
- `git commit -am "Rewrite site shell to research-based claims and remove reviewer personas ..."` → **denied**: `This command requires approval`.
- No commit was created; all changes remain in the working tree. Nothing was pushed.

## Risks

- `HowWeTest.tsx` copy says "not hands-on testing" in visible text and meta description; intentional per spec, and the validator recognizes the negation.
- `AuthorPage.tsx` remains as an unreferenced redirect component because deletion was permission-denied; it contains no persona or Person JSON-LD.
- New `lucide-react` icon `ClipboardList` in `HowWeTest.tsx` matches the existing lucide icon usage/version pattern but was not compiled due to missing dependencies.
- Legacy `products.ts` copy and generated content may still contain testing claims outside this job's scope.
