#!/usr/bin/env node
/**
 * Guards HAIR_TYPE_FEATURED_COMPARISON against dead comparison slugs.
 *
 * Parses the source files directly so it runs with plain `node --test`
 * and no installed packages. The comparison route resolves slugs with
 * `comparisons.find(c => c.slug === slug)` in client/src/lib/products.ts,
 * so every featured slug must exist in that file's `comparisons` array.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const hairTypePageSource = fs.readFileSync(
  path.join(root, "client", "src", "pages", "HairTypePage.tsx"),
  "utf8",
);
const productsSource = fs.readFileSync(
  path.join(root, "client", "src", "lib", "products.ts"),
  "utf8",
);

const featuredStart = hairTypePageSource.indexOf("const HAIR_TYPE_FEATURED_COMPARISON");
assert.notEqual(featuredStart, -1, "HAIR_TYPE_FEATURED_COMPARISON declaration not found");
const featuredEnd = hairTypePageSource.indexOf("\n};", featuredStart);
assert.notEqual(featuredEnd, -1, "HAIR_TYPE_FEATURED_COMPARISON block end not found");
const featuredBlock = hairTypePageSource.slice(featuredStart, featuredEnd);

const featuredSlugs = [...featuredBlock.matchAll(/slug:\s*"([^"]+)"/g)].map((m) => m[1]);
assert.ok(featuredSlugs.length > 0, "No featured comparison slugs parsed");

const comparisonsStart = productsSource.indexOf("export const comparisons");
assert.notEqual(comparisonsStart, -1, "comparisons array not found in products.ts");
const comparisonsEndMatch = /^\s*\];/m.exec(productsSource.slice(comparisonsStart));
assert.notEqual(comparisonsEndMatch, null, "comparisons array end not found in products.ts");
const comparisonsEnd = comparisonsStart + comparisonsEndMatch.index;
const comparisonsBlock = productsSource.slice(comparisonsStart, comparisonsEnd);

const comparisonSlugs = new Set(
  [...comparisonsBlock.matchAll(/slug:\s*"([^"]+)"/g)].map((m) => m[1]),
);
assert.ok(comparisonSlugs.size > 0, "No comparison slugs parsed");

test("every HAIR_TYPE_FEATURED_COMPARISON slug resolves to a real comparison", () => {
  const deadSlugs = featuredSlugs.filter((slug) => !comparisonSlugs.has(slug));
  assert.deepEqual(
    deadSlugs,
    [],
    `Featured comparison slug(s) with no matching comparison: ${deadSlugs.join(", ")}`,
  );
});
