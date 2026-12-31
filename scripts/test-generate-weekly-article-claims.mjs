#!/usr/bin/env node
import assert from "node:assert/strict";
import { requestObject, assertGeneratedTextClean } from "./generate-weekly-article.mjs";

// The generation prompt must explicitly ban the gated popularity phrases.
const request = requestObject({
  houseStyle: "version: test",
  siteProfile: "site profile",
  notebook: "notebook",
  topic: { targetKeyword: "test keyword", intendedArchetype: "review" },
  index: { products: [], comparisons: [] },
});
const prompt = request.messages[0].content;
assert.match(prompt, /popularity or social-proof claim/i, "prompt should ban popularity claims");
assert.ok(prompt.includes("Trusted by 12,400+ women"), "prompt should name the gated trusted-by example");
assert.ok(prompt.includes("Join thousands of women"), "prompt should name the gated join-thousands example");
assert.match(prompt, /join thousands/i);
assert.match(prompt, /join millions/i);

// Clean generated output passes the claim gate.
assert.doesNotThrow(
  () => assertGeneratedTextClean('{"articles":[{"body":"Research-based review of published specifications."}]}'),
  "clean generated text should pass"
);
assert.doesNotThrow(
  () => assertGeneratedTextClean("Trusted by stylists worldwide for decades."),
  "non-numeric trusted-by copy should pass"
);

// Generated text with any gated popularity claim fails before it can be written.
const gated = [
  '{"articles":[{"body":"Trusted by 12,400+ women who found their perfect hair routine."}]}',
  '{"articles":[{"body":"Trusted by 500 customers."}]}',
  '{"articles":[{"body":"Trusted by thousands of shoppers."}]}',
  '{"newsletter":{"intro":"Join thousands of women who receive our weekly reviews."}}',
  '{"articles":[{"body":"Join millions of readers."}]}',
  '{"articles":[{"body":"Join 12,400+ women today."}]}',
];
for (const text of gated) {
  assert.throws(
    () => assertGeneratedTextClean(text),
    (error) => /Generated content claim gate failed/.test(error.message),
    `expected generated claim gate to reject: ${text}`
  );
}

console.log("generate-weekly-article: prompt bans gated phrases and claim gate rejects generated popularity claims");
