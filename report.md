# Claims review fix report

## What changed (file by file)

### client/src/lib/products.ts
- Briogeo Don't Despair, Repair! Deep Conditioning Mask (~L762-768): removed "15x award-winning" from the short description, removed "one of the most decorated hair masks in the clean beauty category — a 15-time award winner" from the review body, and changed the award pro to "Formula with rosehip oil and algae extract".
- COLOR WOW Dream Coat for Curly Hair (~L796-801): removed "humidity-proofs curls for 3–4 shampoos" / "viral humidity-proofing technology" / "lasts through 3–4 shampoos" / "anti-humidity effect lasts through 3–4 shampoos" from the short description, review body and pro. Replaced the pro with "Heat-activated spray for wavy and curly hair". No remaining 3–4 shampoo duration claim.
- tgin Honey Miracle Hair Mask (~L1518): fixed "an popular option product" and rewrote the opening to "a popular deep conditioner option for natural hair enthusiasts", dropping the unsupported "go-to" / "staple in the natural hair community" wording.
- BaBylissPRO Nano Titanium Ultra-Thin (~L1995): removed "are 40% thinner than standard plates".
- SheaMoisture Curl Enhancing Smoothie (~L2241/2244): merged the two near-duplicate coconut-oil/silk-protein pros into one ("Coconut oil and silk protein for moisture and definition"); still four pros, no empty list.
- Mielle Organics Pomegranate & Honey Curl Cream (~L2276): "positioned as a staple for type 4 hair in the natural hair community" → "positioned for type 4 hair".
- Amika Perk Up Talc-Free Dry Shampoo (~L2718): "positioned as a premium dry shampoo for frequent use" → "aimed at shoppers who use dry shampoo regularly".
- PURA D'OR vs. Amika Perk Up comparison (~L3522-3523): removed "most scalp-friendly dry shampoo available" and "most nourishing dry shampoo on the market"; replaced with neutral "positioned for scalp care". Also changed "Amika Perk Up is unmatched" to "Amika Perk Up is a strong option".

### scripts/weekly-update.mjs
- BaBylissPRO entry (~L424): removed the same "are 40% thinner than standard plates" wording.

### scripts/prerender.mjs
- `productWithReviewSchema` (~L230): removed the `reviewRating` object (including `ratingValue: product.rating`) from the Review JSON-LD. The static product rating is no longer placed in structured data. No other structured-data fields, URLs, ASINs or affiliate tags changed.

### scripts/validate-research-claims.mjs
- Added failures for: percentage efficacy claims ("118% more shine", "93% less frizz"), extended review counts ("45,000+ Amazon customer reviews", "45K reviews"), "rated 4.6 out of 5" / "X out of 5" star ratings, "lab tested", "clinically shown", "proven results", and "no sulfates".
- Tightened negation handling: a negation now only excuses a claim when it directly negates that claim (allowing only empty/filler words between). "Never frizzy, clinically proven" and "Don't miss this clinically proven oil" now fail. Rule/list text ("Do not claim ...", "Never publish ...", "Forbid ...") still passes, including lists containing an item such as "No sulfates".
- Sentence-boundary check now ignores decimal points inside numbers (e.g. "4.6", "45,000+" / "4.6 out of 5") so rule lists containing ratings still pass. Rule-list window raised 30 → 48 words.

### scripts/test-validate-research-claims.mjs
- Added prohibited test cases for all listed phrases, including "Clinically proven shine", "Never frizzy, clinically proven", and "Don't miss this clinically proven oil".
- Added allowed test cases for "5-in-1 Shampoo Review", "2.0 Review", and a rule sentence banning all the new phrases.

## Verified
- `node scripts/test-validate-research-claims.mjs` passes.
- `node --check` passes on validate-research-claims.mjs, test-validate-research-claims.mjs, prerender.mjs, and weekly-update.mjs.
- Grep over `client/` and `scripts/` finds no remaining copies of the deleted claims (award/most decorated, humidity-proof / 3–4 shampoos, 40% thinner, most scalp-friendly, most nourishing on the market, staple in the natural hair community, premium dry shampoo for frequent use, "an popular option").
- `scripts/prerender.mjs` has no `reviewRating`, `aggregateRating`, or `ratingValue` references.
- ASINs, ids, URLs, affiliate tags and build steps unchanged; no pros/cons lists emptied.

## Not verified
- No full build (`vite build`, prerender run, or other `validate-*` scripts) was run because `node_modules` is not installed in this worktree.
- Built HTML was not regenerated to run `validate-research-claims.mjs` against `dist/public`.

## Commit status
- Local commit was blocked by the permission check: `git add ...` and `git commit -am "..."` both returned "This command requires approval". Changes remain in the working tree, unstaged. No push, merge or deploy was attempted.

## Risk / notes
- Checked-in historical newsletter files under `newsletters/` still contain the Briogeo "15x award-winning" text; they are outside the requested `client/` and `scripts/` scope and were left unchanged.
- The validator patterns are phrase-based; unusual paraphrases of the same claims could still slip through.
