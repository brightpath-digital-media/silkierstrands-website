#!/usr/bin/env node
/**
 * Warn-only ASIN verification for generated shadow records.
 * A bot block, CAPTCHA, timeout, minimal page, unavailable service, or title
 * mismatch is INCONCLUSIVE/WARN; only HTTP 404 or a rendered product page with
 * no buying options is DEAD. This checker never blocks a shadow branch push.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const batchFile = resolve(process.env.CONTENT_BATCH_FILE || process.argv[2] || "");
if (!batchFile) throw new Error("CONTENT_BATCH_FILE or input path is required");
const outputArg = process.argv.indexOf("--output");
const output = resolve(outputArg >= 0 && process.argv[outputArg + 1]
  ? process.argv[outputArg + 1]
  : process.env.CONTENT_RENDER_DIR
    ? resolve(process.env.CONTENT_RENDER_DIR, "asin-mapping-report.json")
    : ".ops/shadow-render/asin-mapping-report.json");
const batch = JSON.parse(readFileSync(batchFile, "utf8"));
// Removed under the owner's hold of 2026-12-14: no build, workflow or tool may request Amazon pages or Amazon image hosts.
async function lookup() {
  return { verdict: "INCONCLUSIVE", source: "hold", title: null, detail: "public Amazon page lookups are on hold; not requested" };
}

const findings = [];
for (const product of batch.products || []) {
  const result = await lookup(product);
  findings.push({ product: product.name, asin: product.asin, ...result });
  console.log(`${result.verdict.padEnd(12)} | ${product.asin} | ${product.name} | ${result.detail || result.title || "verified"}`);
}
const summary = Object.fromEntries(["MATCH", "DEAD", "INCONCLUSIVE"].map((verdict) => [verdict, findings.filter((finding) => finding.verdict === verdict).length]));
const report = {
  generated_at: new Date().toISOString(),
  validator: "scripts/validate-shadow-asin-mappings.mjs",
  non_blocking: true,
  policy: "Only HTTP 404 or a rendered Amazon page with no buying options is dead; bot blocks, CAPTCHA, minimal HTML, timeouts, service errors, and mismatches are inconclusive.",
  summary,
  findings,
};
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(`ASIN warn-only gate complete: match=${summary.MATCH} dead=${summary.DEAD} inconclusive=${summary.INCONCLUSIVE}; report=${output}`);
