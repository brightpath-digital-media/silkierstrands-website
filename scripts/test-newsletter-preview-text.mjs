import assert from "node:assert/strict";
import test from "node:test";
import { previewTextFrom } from "./prepare-weekly-newsletter.mjs";

test("short excerpt is returned unchanged", () => {
  const excerpt = "A short teaser that needs no truncation.";
  assert.equal(previewTextFrom(excerpt), excerpt);
});

test("long excerpt is cut on a word boundary within 160 characters with an ellipsis", () => {
  const excerpt = Array.from({ length: 40 }, (_, index) => `word${index}`).join(" ");
  const preview = previewTextFrom(excerpt);
  assert.ok(preview.length <= 160, `expected <= 160 chars, got ${preview.length}`);
  assert.ok(preview.endsWith("…"));
  assert.ok(preview.length < excerpt.length);
  const words = preview.slice(0, -1).split(" ");
  assert.ok(words.length > 0);
  for (const word of words) assert.match(word, /^word\d+$/);
  assert.equal(preview.slice(0, -1), excerpt.slice(0, preview.length - 1));
  assert.equal(excerpt[preview.length - 1], " ", "cut must land between words");
});

test("model number S1.25 is kept whole when it fits", () => {
  const prefix = Array.from({ length: 24 }, () => "alpha").join(" ");
  const excerpt = `${prefix} longer S1.25 and the rest of this long sentence continues past the limit for sure.`;
  assert.ok(excerpt.length > 160);
  const preview = previewTextFrom(excerpt);
  assert.ok(preview.length <= 160);
  assert.equal(preview.length, 157);
  assert.ok(preview.endsWith(" longer S1.25…"), `expected whole S1.25, got: ${preview}`);
  assert.doesNotMatch(preview, /S1\.?…$/);
});

test("model number S1.25 is dropped whole when it does not fit", () => {
  const prefix = Array.from({ length: 25 }, () => "alpha").join(" ");
  const excerpt = `${prefix} beta S1.25 and more words after the model name.`;
  assert.ok(excerpt.length > 160);
  const preview = previewTextFrom(excerpt);
  assert.ok(preview.length <= 160);
  assert.ok(preview.endsWith(" beta…"), `expected S1.25 to be dropped, got: ${preview}`);
  assert.doesNotMatch(preview, /S1/);
  assert.doesNotMatch(preview, /\.25/);
});

test("long text with no spaces falls back to a hard cut with real characters", () => {
  const excerpt = "a".repeat(300);
  const preview = previewTextFrom(excerpt);
  assert.equal(preview.length, 160);
  assert.equal(preview, `${"a".repeat(159)}…`);

  const shortLimit = previewTextFrom("b".repeat(50), 10);
  assert.equal(shortLimit, `${"b".repeat(9)}…`);
});

test("hard cut for a long token never splits a surrogate pair", () => {
  // The hard-cut budget is limit - 1. Place an emoji (two UTF-16 code units)
  // so that a naive slice ends on its high surrogate.
  const cases = [
    { limit: 10, excerpt: `${"a".repeat(8)}😀${"b".repeat(20)}` },
    { limit: 160, excerpt: `${"a".repeat(158)}😀${"b".repeat(20)}` },
  ];
  for (const { limit, excerpt } of cases) {
    const result = previewTextFrom(excerpt, limit);
    assert.ok(result.isWellFormed(), `preview must not contain a lone surrogate: ${JSON.stringify(result)}`);
    assert.ok(result.length <= limit, `expected <= ${limit} chars, got ${result.length}`);
    assert.ok(result.endsWith("…"));
  }
});
