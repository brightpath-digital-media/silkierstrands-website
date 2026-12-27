# Newsletter lint fixtures

Test fixtures for `scripts/lint-staged-newsletter.mjs`. They live outside
`newsletters/` so the lint CLI never treats them as staged newsletters.

- `known-bad.html` / `known-bad.meta.json`: copied verbatim from the files added
  in git commit `69da84b` (`newsletters/2026-12-07-nume-classic-curling-wand-vs-beachwaver-s1-curling-iron.*`).
  Real staged output with the split `S1.25` sentence defect and a preview that
  cuts "tapered" to "taper" without an ellipsis.
- `synthetic-good.html` / `synthetic-good.meta.json`: SYNTHETIC hand-written
  passing example. Not real editorial content.
