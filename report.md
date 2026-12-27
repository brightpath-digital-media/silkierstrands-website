# Report

## What changed

### `scripts/prepare-weekly-newsletter.mjs`
- `previewTextFrom`: in the single-long-token hard-cut fallback, after slicing to `budget`, if the last UTF-16 code unit is a high surrogate (`0xD800`–`0xDBFF`) it is dropped so a surrogate pair is never split and no lone surrogate can be left behind. The result still ends with the ellipsis and stays within `maxLength`.

### `scripts/test-newsletter-preview-text.mjs`
- Added test "hard cut for a long token never splits a surrogate pair": places a two-code-unit emoji (😀) so a naive slice ends on its high surrogate, at both a small limit (10) and the default limit (160), and asserts `result.isWellFormed()`, `result.length <= limit`, and the trailing ellipsis.

### `scripts/lint-staged-newsletter.mjs`
- `checkBareNumberFragment`: added a split-decimal signal. When the previous sentence (with trailing closing quotes/brackets stripped) ends in a digit followed by a period (`/\d\.$/`) and the current sentence (after leading quotes/brackets) starts with a number (`/^\d+(?:\.\d+)?\b/`), it is reported as a bare number fragment. Existing `BARE_NUMBER_FRAGMENT` predicate check is unchanged. Independent sentences such as "360 degrees of curl is possible with this wand." still pass.

### `scripts/test-lint-staged-newsletter.mjs`
- Added test "check 2: rejects split decimals followed by units or other verbs" covering: "S1. 25 inch wide", "S1. 25 inches long", "S1. 25 mm barrel", "1. 5 times faster", "49. 99 today" (all fail, sentence 2), plus two passing cases with "360 degrees of curl" (standalone and after a normal sentence).

## Verified
- Ran `node --test scripts/test-newsletter-preview-text.mjs scripts/test-lint-staged-newsletter.mjs` (Node v26.13.0): 17 tests, 17 pass, 0 fail. Includes all pre-existing fixture/CLI tests (known-bad fails, synthetic-good passes, report-only CLI behavior unchanged).

## Not verified
- No other test suite or build was run (the lint remains report-only and is not wired into any build/CI).
- No real staged newsletter HTML other than the existing fixtures was re-linted.

## Risk
- Low. The surrogate fix only affects the hard-cut fallback for a single over-long token and can shorten the kept prefix by one code unit in that edge case. The new lint rule flags a sentence starting with a number only when the preceding sentence ends in digit+period, so a legitimate sentence boundary of that exact shape (e.g. "Version 2. 30 degrees…") would be reported — accepted as the intended heuristic signal; the lint is report-only.
