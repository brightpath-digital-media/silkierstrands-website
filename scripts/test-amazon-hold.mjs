#!/usr/bin/env node
// The owner's hold of 2026-12-14: no build or workflow may request Amazon pages or image hosts.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isAmazonWebUrl } from "./amazon-hold.mjs";

const PRELOAD = "// Records every network attempt and refuses it, so the test can never reach Amazon.\nimport fs from \"node:fs\";\nglobalThis.fetch = async (url) => {\n  fs.appendFileSync(process.env.NET_LOG, String(url) + \"\\n\");\n  throw new Error(\"network disabled in test\");\n};\n";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "amazon-hold-"));
const preload = path.join(tmp, "no-network.mjs");
fs.writeFileSync(preload, PRELOAD);
const run = (args, cwd) => {
  const log = path.join(tmp, "net.log");
  fs.writeFileSync(log, "");
  const r = spawnSync(process.execPath, ["--import", pathToFileURL(preload).href, ...args], { cwd, env: { ...process.env, NET_LOG: log }, encoding: "utf8" });
  return { ...r, requests: fs.readFileSync(log, "utf8").split("\n").filter(Boolean) };
};

// Host predicate: pages and image hosts are held, the Creators API is not.
for (const url of ["https://www.amazon.com/dp/B000000000", "//m.media-amazon.com/images/I/x.jpg", "https://images-na.ssl-images-amazon.com/x.jpg", "https://amzn.to/abc", "https://www.amazon.co.uk/x"]) {
  assert.equal(isAmazonWebUrl(url), true, url);
}
for (const url of ["https://api.amazon.com/auth/o2/token", "https://creatorsapi.amazon/catalog/v1/getItems", "https://notamazon.com/x", "https://images.pexels.com/x.jpg", "/images/products/x.jpg"]) {
  assert.equal(isAmazonWebUrl(url), false, url);
}

// Image coverage gate: Amazon-hosted images are not requested, other remote images still are.
const site = path.join(tmp, "site");
fs.mkdirSync(site);
fs.writeFileSync(path.join(site, "index.html"), '<html><body><img src="https://m.media-amazon.com/images/I/held.jpg"><img src="https://maker.example/ok.jpg"></body></html>');
const cov = run([path.join(root, "scripts/validate-image-coverage.mjs"), "--dir", site, "--remote", "warn"]);
assert.ok(cov.requests.length > 0, "control: a non-Amazon image is still requested\n" + cov.stdout + cov.stderr);
assert.deepEqual(cov.requests.filter(isAmazonWebUrl), [], "image coverage requested an Amazon host");

// Image library: a missing Amazon image is never downloaded, and the build does not fail for it.
const proj = path.join(tmp, "proj");
fs.mkdirSync(path.join(proj, "scripts"), { recursive: true });
fs.mkdirSync(path.join(proj, "client/src/lib"), { recursive: true });
fs.mkdirSync(path.join(proj, "client/public/images/products"), { recursive: true });
for (const f of ["build-product-image-library.mjs", "amazon-hold.mjs"]) fs.copyFileSync(path.join(root, "scripts", f), path.join(proj, "scripts", f));
fs.writeFileSync(path.join(proj, "client/src/lib/products.ts"), 'export const allProducts = [\n  {\n    id: "x",\n    name: "X",\n    asin: "B000000000",\n    imageUrl: "https://m.media-amazon.com/images/I/x._SL1500_.jpg",\n  },\n];\n');
const lib = run([path.join(proj, "scripts/build-product-image-library.mjs")], proj);
assert.equal(lib.status, 0, lib.stdout + lib.stderr);
assert.deepEqual(lib.requests, [], "image library made a request");
assert.match(lib.stdout, /on hold/);

const FILES = ["scripts/validate-asins.mjs", "scripts/validate-asin-mappings.mjs", "scripts/validate-shadow-asin-mappings.mjs"];

// No script may keep code that fetches a public Amazon page (manual tools listed in the PR excepted).
for (const f of FILES) {
  const source = fs.readFileSync(path.join(root, f), "utf8");
  assert.doesNotMatch(source, /fetch\(\s*[`"']https?:\/\/(www\.)?amazon\./, f);
}

// Shadow ASIN check: reports every product as inconclusive without a request.
const batch = path.join(tmp, "batch.json");
fs.writeFileSync(batch, JSON.stringify({ products: [{ name: "X", asin: "B000000000" }] }));
const shadow = run([path.join(root, "scripts/validate-shadow-asin-mappings.mjs"), batch, "--output", path.join(tmp, "report.json")], root);
assert.equal(shadow.status, 0, shadow.stderr);
assert.deepEqual(shadow.requests, []);
assert.match(fs.readFileSync(path.join(root, "scripts/generate-weekly-article.mjs"), "utf8"), /blocked_domains: \["amazon\.com", "media-amazon\.com", "amzn\.to"\]/);

fs.rmSync(tmp, { recursive: true, force: true });
console.log("amazon hold: all checks passed");
