#!/usr/bin/env node
/**
 * Tests for scripts/lint-staged-newsletter.mjs (report-only newsletter lint).
 * Run with: node --test scripts/test-lint-staged-newsletter.mjs
 *
 * Fixtures:
 *   - scripts/fixtures/newsletter-lint/known-bad.* is copied verbatim from git
 *     commit 69da84b (the real staged newsletter with the split S1.25 defect and
 *     a mid-word preview cut).
 *   - scripts/fixtures/newsletter-lint/synthetic-good.* is a SYNTHETIC,
 *     hand-written passing fixture.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  checkBareNumberFragment,
  checkLastProseSentence,
  checkPreviewText,
  extractBody,
  lintNewsletter,
  runLint,
  splitSentences,
} from "./lint-staged-newsletter.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const script = path.join(root, "scripts", "lint-staged-newsletter.mjs");
const fixtures = path.join(root, "scripts", "fixtures", "newsletter-lint");

function loadFixture(name) {
  return {
    html: fs.readFileSync(path.join(fixtures, `${name}.html`), "utf8"),
    meta: JSON.parse(fs.readFileSync(path.join(fixtures, `${name}.meta.json`), "utf8")),
  };
}

test("extractBody reads the prose paragraph before the CTA, not footer paragraphs", () => {
  const { html } = loadFixture("known-bad");
  const body = extractBody(html);
  assert.match(body, /^The choice comes down to how much of the curling/);
  assert.ok(body.endsWith("25 is cataloged as a self-rotating 1."));
  assert.doesNotMatch(body, /Unsubscribe|SenderInfo/);
});

test("known-bad real fixture (commit 69da84b) fails check 2 on its body", () => {
  const result = lintNewsletter(loadFixture("known-bad"));
  assert.equal(result.pass, false);
  assert.equal(result.checks.numberFragment.pass, false, "body fails the number-fragment check");
  assert.ok(result.checks.numberFragment.issues.some((issue) => issue.includes("25 is cataloged")));
  assert.ok(
    !result.checks.lastSentence.pass || !result.checks.numberFragment.pass,
    "body fails check 1 or check 2",
  );
});

test("known-bad real fixture fails check 3 on previewText (mid-word cut, no ellipsis)", () => {
  const result = lintNewsletter(loadFixture("known-bad"));
  assert.equal(result.checks.previewText.pass, false);
  assert.equal([...loadFixture("known-bad").meta.previewText].length, 160);
  assert.ok(result.checks.previewText.issues.some((issue) => issue.includes("ellipsis")));
  assert.ok(result.checks.previewText.issues.some((issue) => issue.includes("mid-token")));
});

test("synthetic good fixture passes all three checks", () => {
  const fixture = loadFixture("synthetic-good");
  const result = lintNewsletter(fixture);
  assert.equal(result.pass, true, `expected pass, got ${JSON.stringify(result.checks)}`);
  assert.equal(result.checks.lastSentence.pass, true);
  assert.equal(result.checks.numberFragment.pass, true);
  assert.equal(result.checks.previewText.pass, true);
});

test("check 1: last sentence must end with . ! or ?", () => {
  assert.equal(checkLastProseSentence("One full sentence.").pass, true);
  assert.equal(checkLastProseSentence("Is this a question?").pass, true);
  assert.equal(checkLastProseSentence("This is emphatic!").pass, true);
  assert.equal(checkLastProseSentence("One sentence. Then a dangling clause").pass, false);
  assert.equal(checkLastProseSentence("Ends with a comma,").pass, false);
  assert.equal(checkLastProseSentence("").pass, false);
});

test("splitSentences splits on sentence punctuation followed by whitespace", () => {
  assert.deepEqual(splitSentences("First one. Second one! Third?"), [
    "First one.",
    "Second one!",
    "Third?",
  ]);
});

test("check 2: rejects a sentence starting with a bare number fragment", () => {
  const result = checkBareNumberFragment(
    "The wand is listed under S1.25. 25 is cataloged as a self-rotating 1.",
  );
  assert.equal(result.pass, false);
  assert.equal(result.issues.length, 1);
  assert.match(result.issues[0], /sentence 2.*25 is cataloged/);

  assert.equal(checkBareNumberFragment("The model is S1.25 and it rotates itself.").pass, true);
  assert.equal(checkBareNumberFragment("Model 25 is cataloged as a self-rotating iron.").pass, true);
  assert.equal(checkBareNumberFragment("It costs 25 dollars in stores.").pass, true);
  assert.equal(checkBareNumberFragment("360 degrees of curl is possible with this wand.").pass, true);
  assert.equal(checkBareNumberFragment("30 minutes of heat styling is enough.").pass, true);
});

test("check 2: rejects split decimals followed by units or other verbs", () => {
  const cases = [
    "The barrel is about S1. 25 inch wide at the tip.",
    "The rod is S1. 25 inches long overall.",
    "It uses a S1. 25 mm barrel for volume.",
    "It heats in 1. 5 times faster than the older model.",
    "The sale price is 49. 99 today only.",
  ];
  for (const body of cases) {
    const result = checkBareNumberFragment(body);
    assert.equal(result.pass, false, `expected split decimal to fail: ${JSON.stringify(body)}`);
    assert.equal(result.issues.length, 1);
    assert.match(result.issues[0], /sentence 2 starts with a bare number fragment/);
  }

  // A sentence beginning with a number after a normal sentence still passes.
  assert.equal(
    checkBareNumberFragment("This wand gives smooth volume. 360 degrees of curl is possible with it.").pass,
    true,
  );
  assert.equal(checkBareNumberFragment("360 degrees of curl is possible with this wand.").pass, true);
});

test("check 3: preview text length, full word, and ellipsis rules", () => {
  const body = "Alpha beta gamma delta epsilon.";

  // Full excerpt, not cut: no ellipsis required.
  assert.equal(checkPreviewText("Alpha beta gamma delta epsilon.", body).pass, true);

  // Cut at a word boundary with no ellipsis: fails.
  const cutNoEllipsis = checkPreviewText("Alpha beta gamma", body);
  assert.equal(cutNoEllipsis.pass, false);
  assert.ok(cutNoEllipsis.issues.some((issue) => issue.includes("ellipsis")));

  // Cut at a word boundary with an ellipsis: passes.
  assert.equal(checkPreviewText("Alpha beta gamma…", body).pass, true);
  assert.equal(checkPreviewText("Alpha beta gamma...", body).pass, true);

  // Cut mid-word even with an ellipsis: fails.
  const midWord = checkPreviewText("Alpha beta gam…", body);
  assert.equal(midWord.pass, false);
  assert.ok(midWord.issues.some((issue) => issue.includes("mid-token")));

  // Ends on punctuation/space rather than a full word: fails.
  const trailingSpace = checkPreviewText("Alpha beta gamma ", body);
  assert.equal(trailingSpace.pass, false);
  assert.ok(trailingSpace.issues.some((issue) => issue.includes("full word")));

  // Over 160 characters: fails.
  const tooLong = checkPreviewText(`${"word ".repeat(40)}end.`, null);
  assert.equal(tooLong.pass, false);
  assert.ok(tooLong.issues.some((issue) => issue.includes("160")));
});

test("runLint reports known-bad fail and synthetic-good pass in fixture folder", () => {
  const results = runLint(fixtures, root);
  const byStem = new Map(results.map((result) => [path.basename(result.stem), result]));
  assert.equal(byStem.get("known-bad").pass, false);
  assert.equal(byStem.get("synthetic-good").pass, true);
});

test("CLI prints pass/fail per file and is report-only unless --strict", () => {
  const run = spawnSync(process.execPath, [script, fixtures], { cwd: root, encoding: "utf8" });
  assert.equal(run.status, 0, `report-only default must exit 0: ${run.stderr}`);
  assert.match(run.stdout, /^PASS .*synthetic-good$/m);
  assert.match(run.stdout, /^FAIL .*known-bad$/m);
  assert.match(run.stdout, /SUMMARY: 1 passed, 1 failed/);

  const strict = spawnSync(process.execPath, [script, fixtures, "--strict"], { cwd: root, encoding: "utf8" });
  assert.equal(strict.status, 1);

  const single = spawnSync(process.execPath, [script, path.join(fixtures, "known-bad")], {
    cwd: root,
    encoding: "utf8",
  });
  assert.equal(single.status, 0);
  assert.match(single.stdout, /^FAIL .*known-bad$/m);
  assert.match(single.stdout, /\[number-fragment\]/);

  const singleGood = spawnSync(process.execPath, [script, path.join(fixtures, "synthetic-good")], {
    cwd: root,
    encoding: "utf8",
  });
  assert.equal(singleGood.status, 0);
  assert.match(singleGood.stdout, /^PASS .*synthetic-good$/m);
});
