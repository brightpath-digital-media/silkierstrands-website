#!/usr/bin/env node
import assert from "node:assert/strict";
import { findResearchClaimViolations, htmlToMetaText, htmlToVisibleText } from "./validate-research-claims.mjs";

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
  ["A clinically tested formula for thinning hair.", "clinically tested"],
  ["Clinically proven shine in one use.", "clinically proven"],
  ["Clinically studied botanicals support density.", "clinically studied"],
  ["Scientifically proven bond-building technology.", "scientifically proven"],
  ["Backed by third-party lab testing.", "third-party lab testing"],
  ["Dermatologist tested and gentle.", "dermatologist tested"],
  ["93% of users saw less frizz.", "percentage of users"],
  ["Percentage-of-users results show improvement.", "percentage of users"],
  ["Over 45,000+ reviews validate efficacy.", "review count"],
  ["Rated 4.6 stars by shoppers.", "star rating"],
  ["Owner reviews praise the texture.", "owner reviews"],
  ["Owner reports show smoother hair.", "owner reports"],
  ["Owner experiences are positive.", "owner experiences"],
  ["The product is not cheap, and it is clinically proven.", "clinically proven"],
  ["118% more shine in one wash.", "percentage claim"],
  ["93% less frizz after one use.", "percentage claim"],
  ["Over 45,000+ Amazon customer reviews.", "review count"],
  ["45K reviews agree.", "review count"],
  ["Rated 4.6 out of 5 by shoppers.", "star rating"],
  ["Lab tested formula.", "lab tested"],
  ["Clinically shown to reduce breakage.", "clinically shown"],
  ["Proven results you can see.", "proven results"],
  ["No sulfates, no parabens.", "no sulfates"],
  ["Clinically proven shine in one use.", "clinically proven"],
  ["Never frizzy, clinically proven.", "clinically proven"],
  ["Don't miss this clinically proven oil.", "clinically proven"],
  ["4.6/5", "star rating"],
  ["4.8 / 5 stars", "star rating"],
  ["45,000 five-star reviews", "review count"],
  ["thousands of reviews", "review count"],
  ["thousands of 5-star reviews", "review count"],
  ["45,000+ verified reviews", "review count"],
  ["45,000 global ratings", "review count"],
  ["1000s of reviews", "review count"],
  ["five-star reviews", "review count"],
  ["4.6 out of five", "star rating"],
  ["Rated 4.6/10 by shoppers.", "star rating"],
  ["4.6/10 rating", "star rating"],
  ["1.5/10 stars", "star rating"],
  ["Customer score: 1.5/10", "star rating"],
  ["Expert-tested formula for every hair type.", "expert-tested"],
  ["Expert tested on all hair types.", "expert-tested"],
  ["Our expert reviews cover every shampoo.", "expert reviews"],
  ["Expert reviews of flat irons.", "expert reviews"],
  ["Expert picks for curly hair.", "expert picks"],
  ["Expert picks for every hair texture.", "expert picks"],
  ["Trusted by 12,400+ women who found their perfect hair routine", "trusted by count"],
  ["Trusted by 500 customers.", "trusted by count"],
  ["Trusted by 2.5k readers.", "trusted by count"],
  ["Trusted by thousands of shoppers.", "trusted by count"],
  ["Trusted by millions.", "trusted by count"],
  ["Join thousands of women who receive our newsletter.", "join thousands/millions"],
  ["Join millions of readers.", "join thousands/millions"],
  ["Join 12,400+ women today.", "join thousands/millions"],
  ["Join over 50,000 subscribers.", "join thousands/millions"],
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

// Metadata (title and meta content) is scanned too, since meta descriptions are
// not part of the visible text.
const metaHtml = '<html><head><title>Expert reviews of flat irons</title><meta name="description" content="Expert picks for every hair type." /></head><body><p>Clean research-based copy.</p></body></html>';
const metaText = htmlToMetaText(metaHtml);
assert.ok(metaText.includes("Expert reviews of flat irons"), "title text should be scanned");
assert.ok(findResearchClaimViolations(metaText).some((v) => v.phrase === "expert reviews"), "meta title should fail");
assert.ok(findResearchClaimViolations(metaText).some((v) => v.phrase === "expert picks"), "meta description should fail");
assert.ok(!htmlToVisibleText(metaHtml).includes("Expert picks"), "meta description content is not visible text");

// Case 2: the honest negation must pass.
const allowed = [
  "These are research-based reviews, not hands-on testing.",
  "We do not claim hands-on testing.",
  "Our reviews are research-based and never hands-on testing.",
  "Research-based methods, without hands-on testing, using published specs.",
  "We compare published specifications and ingredient lists.",
  "Do not use clinically tested, clinically proven, or scientifically proven claims.",
  "Never publish third-party lab testing, dermatologist tested, percentage-of-users results, or review counts such as 45,000+ reviews.",
  "Forbid owner reviews, owner reports, and owner experiences.",
  "We do not make dermatologist tested claims.",
  "5-in-1 Shampoo Review",
  "2.0 Review",
  "24/5 support",
  "4/5/2026",
  "1/5 cup",
  "1.5/10 dilution",
  "Mixed at a 1.5/10 ratio.",
  "Use 1.5/10 in the test batch.",
  "1.5/10",
  "not hands-on testing",
  "Do not claim 4.6/5, 4.8 / 5 stars, 45,000 five-star reviews, thousands of reviews, or thousands of 5-star reviews.",
  "Do not claim 4.6/5, 1.5/10 stars, 45,000+ verified reviews, 45,000 global ratings, 1000s of reviews, five-star reviews, or 4.6 out of five.",
  "Do not claim 118% more shine, 93% less frizz, 45,000+ Amazon customer reviews, 45K reviews, rated 4.6 out of 5, lab tested, clinically shown, Proven results, No sulfates, clinically proven shine, never frizzy, or clinically proven oil.",
  "Our reviews are research-based, not expert-tested.",
  "We do not publish expert reviews, expert picks, or expert-tested claims.",
  "CHI Air Expert Classic Tourmaline Ceramic Flat Iron",
  "Trusted by stylists worldwide for decades.",
  "Trusted by salon professionals.",
  "Join the Community",
  "Join us for weekly hair tips.",
  "Receive our curated product reviews every week.",
  "Do not claim 'trusted by 12,400+ women' or 'join thousands of women'.",
];

for (const text of allowed) {
  const violations = findResearchClaimViolations(text);
  assert.deepEqual(violations, [], `expected pass for: ${text} (got ${JSON.stringify(violations)})`);
}

// HTML wrapping of the honest negation also passes.
const allowedHtml = htmlToVisibleText("<p>Every review is research-based, not hands-on testing.</p>");
assert.deepEqual(findResearchClaimViolations(allowedHtml), [], "negation inside built HTML should pass");

console.log("validate-research-claims: prohibited claims fail and honest negation passes");
