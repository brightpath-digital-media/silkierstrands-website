#!/usr/bin/env node
import assert from "node:assert/strict";
import { findResearchClaimViolations, htmlToVisibleText } from "./validate-research-claims.mjs";

// Case 1: prohibited phrases must fail.
const prohibited = [
  ["We test every product so you don't have to.", "we test"],
  ["We tested this on fine hair.", "we tested"],
  ["We've tested it for weeks.", "we've tested"],
  ["After testing, we recommend it.", "after testing"],
  ["In our testing, it performed well.", "in our testing"],
  ["Our hands-on testing covers every hair type.", "hands-on testing"],
  ["Reviewed by Renata Cole.", "Renata Cole"],
  ["Written by Jamie Lin.", "Jamie Lin"],
  ["We weigh owner feedback against our criteria.", "owner feedback"],
  ["Owner Feedback informs every rating.", "owner feedback"],
];

for (const [text, expectedPhrase] of prohibited) {
  const violations = findResearchClaimViolations(text);
  assert.ok(
    violations.some((violation) => violation.phrase === expectedPhrase),
    `expected "${expectedPhrase}" to fail for: ${text}`
  );
}

// Built HTML visible text: script/style content is ignored, visible text is scanned.
const visible = htmlToVisibleText('<html><head><style>.we test{}</style><script>var x = "We tested it";</script></head><body><p>We test every product.</p></body></html>');
assert.ok(!visible.includes("We tested it"), "script text should not be treated as visible");
assert.ok(findResearchClaimViolations(visible).some((v) => v.phrase === "we test"), "visible HTML text should fail");

// Case 2: the honest negation must pass.
const allowed = [
  "These are research-based reviews, not hands-on testing.",
  "We do not claim hands-on testing.",
  "Our reviews are research-based and never hands-on testing.",
  "Research-based methods, without hands-on testing, using published specs.",
  "We compare published specifications and ingredient lists.",
];

for (const text of allowed) {
  const violations = findResearchClaimViolations(text);
  assert.deepEqual(violations, [], `expected pass for: ${text} (got ${JSON.stringify(violations)})`);
}

// HTML wrapping of the honest negation also passes.
const allowedHtml = htmlToVisibleText("<p>Every review is research-based, not hands-on testing.</p>");
assert.deepEqual(findResearchClaimViolations(allowedHtml), [], "negation inside built HTML should pass");

console.log("validate-research-claims: prohibited claims fail and honest negation passes");
