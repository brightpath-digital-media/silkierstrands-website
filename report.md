# Task Q-20261211-newsletter-staging-lint — Report

## What changed (file by file)

New files only; no existing file was modified:

- `scripts/lint-staged-newsletter.mjs` — report-only (non-enforced) lint for staged
  newsletter output, with exported pure functions:
  - `extractBody(html)` — pulls the prose excerpt `<p>` rendered immediately before
    the "Read the full ..." CTA anchor (ignores footer paragraphs).
  - `splitSentences(body)` — sentence splitter used by checks 1 and 2.
  - `checkLastProseSentence(body)` — check 1: last prose sentence before the CTA
    must end with `.`, `!` or `?`.
  - `checkBareNumberFragment(body)` — check 2: fails any sentence starting with a
    bare number fragment (`^\d+\s`), catching the known `S1.25` split defect
    (`"25 is cataloged ..."`).
  - `checkPreviewText(previewText, bodyText)` — check 3: at most 160 characters,
    ends on a full word (rejects trailing punctuation/space and mid-word cuts
    against the body prefix), and ends with `…` or `...` when it is a prefix cut
    from a longer excerpt.
  - `lintNewsletter({ html, meta })`, `runLint(target, cwd)` plus a CLI taking a
    stem or directory and printing `PASS`/`FAIL` per file with per-check details.
    Default is report-only (exit 0); `--strict` opts into exit 1 on failure.
- `scripts/test-lint-staged-newsletter.mjs` — `node --test` test file covering the
  real known-bad fixture, the synthetic good fixture, each check's edge cases, the
  fixture-directory runner, and CLI pass/fail output.
- `scripts/fixtures/newsletter-lint/known-bad.html` and `known-bad.meta.json` —
  copied verbatim from git commit `69da84b`
  (`newsletters/2026-12-07-nume-classic-curling-wand-vs-beachwaver-s1-curling-iron.*`),
  stored outside `newsletters/`.
- `scripts/fixtures/newsletter-lint/synthetic-good.html` and
  `synthetic-good.meta.json` — hand-written passing fixture explicitly labelled
  SYNTHETIC (filename and fixture README/note).
- `scripts/fixtures/newsletter-lint/README.md` — fixture provenance/labels.
- `report.md` — this report (left uncommitted/outside the commit).

Not touched: `scripts/prepare-weekly-newsletter.mjs`, `newsletters/`, workflows,
`netlify.toml`, secrets/environment, dependencies, build/CI scripts.

## Format finding

`newsletters/staged/` does not exist in this repo. The real staged output lives
directly under `newsletters/` as `<stem>.html` plus `<stem>.meta.json`, produced by
`scripts/prepare-weekly-newsletter.mjs`. The lint uses only the real fields
(`previewText` from meta; the prose `<p>` before the CTA from HTML) and mirrors
the generator's 160-character `slice(0, 160)` preview behavior.

## What was verified and how

Command: `node --test scripts/test-lint-staged-newsletter.mjs`

```
✔ extractBody reads the prose paragraph before the CTA, not footer paragraphs
✔ known-bad real fixture (commit 69da84b) fails check 2 on its body
✔ known-bad real fixture fails check 3 on previewText (mid-word cut, no ellipsis)
✔ synthetic good fixture passes all three checks
✔ check 1: last sentence must end with . ! or ?
✔ splitSentences splits on sentence punctuation followed by whitespace
✔ check 2: rejects a sentence starting with a bare number fragment
✔ check 3: preview text length, full word, and ellipsis rules
✔ runLint reports known-bad fail and synthetic-good pass in fixture folder
✔ CLI prints pass/fail per file and is report-only unless --strict
ℹ tests 10
ℹ pass 10
ℹ fail 0
```

- Known-bad body fails check 2 (`sentence 3 starts with a bare number fragment:
  "25 is cataloged as a self-rotating 1."`); its previewText is exactly 160 chars,
  ends mid-word (`"a taper"` + next char `"e"`), and lacks an ellipsis, so it fails
  check 3.
- Synthetic good fixture passes all three checks.
- CLI on fixtures prints `PASS .../synthetic-good` and `FAIL .../known-bad`, exits 0
  by default and 1 with `--strict`.

Command: `node scripts/lint-staged-newsletter.mjs newsletters`

```
PASS newsletters/2026-08-31-briogeo-dont-despair-repair-mask-review
PASS newsletters/2026-09-07-olaplex-no4-bond-maintenance-shampoo-review
FAIL newsletters/2026-09-21-dyson-airstrait-vs-ghd-platinum-plus-styler
  [preview-text] cut from longer excerpt without ellipsis; ends on non-word; cuts mid-token
FAIL newsletters/2026-10-05-amika-soulfood-nourishing-mask-vs-moroccanoil-intense-hydrating-mask
  [preview-text] cut from longer excerpt without ellipsis; ends on non-word; cuts mid-token
FAIL newsletters/2026-10-19-moroccanoil-intense-hydrating-mask-vs-tgin-honey-miracle-hair-mask
  [preview-text] cut from longer excerpt without ellipsis; cuts mid-token
FAIL newsletters/2026-10-30-dyson-supersonic-vs-ghd-helios-hair-dryer
  [preview-text] cut from longer excerpt without ellipsis; ends on non-word; cuts mid-token
FAIL newsletters/2026-11-16-amika-kure-vs-briogeo-dont-despair-repair-mask
  [preview-text] cut from longer excerpt without ellipsis; cuts mid-token
FAIL newsletters/2026-11-23-sheamoisture-manuka-honey-vs-amika-soulfood-mask
  [preview-text] cut from longer excerpt without ellipsis; ends on non-word; cuts mid-token
FAIL newsletters/2026-11-30-ghd-helios-vs-shark-hyperair-hair-dryer
  [preview-text] cut from longer excerpt without ellipsis; cuts mid-token
FAIL newsletters/2026-12-07-nume-classic-curling-wand-vs-beachwaver-s1-curling-iron
  [number-fragment] sentence 3 starts with "25 is cataloged as a self-rotating 1."
  [preview-text] cut from longer excerpt without ellipsis; cuts mid-token ("a taper" + "e")
FAIL newsletters/2026-12-14-bio-ionic-powerlight-pro-vs-parlux-385-power-light-hair-dryer
  [preview-text] cut from longer excerpt without ellipsis; ends on non-word; cuts mid-token
SUMMARY: 2 passed, 9 failed (report-only)
```

(Exact CLI stderr/stdout detail was printed during the run; the summary lines above
are condensed per file. Check 1 passed for every existing staged body; the
2026-12-07 body is the only check-2 failure.)

## Pass/fail per staged file (in `newsletters/`)

| File stem | Result | Failing checks |
| --- | --- | --- |
| 2026-08-31-briogeo-dont-despair-repair-mask-review | PASS | — |
| 2026-09-07-olaplex-no4-bond-maintenance-shampoo-review | PASS | — |
| 2026-09-21-dyson-airstrait-vs-ghd-platinum-plus-styler | FAIL | 3 (preview) |
| 2026-10-05-amika-soulfood-nourishing-mask-vs-moroccanoil-intense-hydrating-mask | FAIL | 3 (preview) |
| 2026-10-19-moroccanoil-intense-hydrating-mask-vs-tgin-honey-miracle-hair-mask | FAIL | 3 (preview) |
| 2026-10-30-dyson-supersonic-vs-ghd-helios-hair-dryer | FAIL | 3 (preview) |
| 2026-11-16-amika-kure-vs-briogeo-dont-despair-repair-mask | FAIL | 3 (preview) |
| 2026-11-23-sheamoisture-manuka-honey-vs-amika-soulfood-mask | FAIL | 3 (preview) |
| 2026-11-30-ghd-helios-vs-shark-hyperair-hair-dryer | FAIL | 3 (preview) |
| 2026-12-07-nume-classic-curling-wand-vs-beachwaver-s1-curling-iron | FAIL | 2 (number fragment), 3 (preview) |
| 2026-12-14-bio-ionic-powerlight-pro-vs-parlux-385-power-light-hair-dryer | FAIL | 3 (preview) |

## What was not verified

- No end-to-end run of `prepare-weekly-newsletter.mjs` (not modified; no need and
  it would write into `newsletters/`).
- No external build/deploy/workflow was run, by design (lint is not wired into any
  of them).
- The synthetic fixture is not real editorial content; it verifies behavior only.

## Risk / left open

- **Local commit not made:** staging the new files was blocked by a permission
  check. Exact result text for both commands:
  - `git add -- scripts/lint-staged-newsletter.mjs scripts/test-lint-staged-newsletter.mjs scripts/fixtures/newsletter-lint`
    → `This command requires approval`
  - `git add -- ...` (single-command form) → `This command requires approval`
  No workaround attempted; nothing was pushed. Files remain untracked in the
  worktree, and `report.md` is also uncommitted as requested.
- **Risk:** check 2's heuristic `^\d+\s` on sentence starts could flag legitimate
  sentences that begin with a bare number (e.g. a year or list item). This is
  intentional for the known defect and acceptable for a report-only lint, but it is
  heuristic.
- **Open:** 9 of 11 existing staged newsletters fail check 3 (the generator slices
  the excerpt at 160 characters with no word-boundary or ellipsis handling). The
  lint only reports this; fixing `prepare-weekly-newsletter.mjs` was out of scope.
