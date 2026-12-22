import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { analyticsConfigured, transformAnalyticsScriptTag } from "./analytics-script-tag.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const indexHtml = fs.readFileSync(path.join(root, "client", "index.html"), "utf8");

test("analytics script is removed when both variables are unset", () => {
  const output = transformAnalyticsScriptTag(indexHtml, {});
  assert.doesNotMatch(output, /%VITE_ANALYTICS_/);
  assert.doesNotMatch(output, /\/umami/);
  assert.match(output, /<script type="module" src="\/src\/main\.tsx"><\/script>/);
  assert.match(output, /googletagmanager\.com/);
});

test("analytics script is removed when only one variable is set", () => {
  for (const env of [
    { VITE_ANALYTICS_ENDPOINT: "https://analytics.example.com" },
    { VITE_ANALYTICS_WEBSITE_ID: "site-id" },
    { VITE_ANALYTICS_ENDPOINT: "   ", VITE_ANALYTICS_WEBSITE_ID: "site-id" },
  ]) {
    const output = transformAnalyticsScriptTag(indexHtml, env);
    assert.doesNotMatch(output, /%VITE_ANALYTICS_/);
    assert.doesNotMatch(output, /\/umami/);
  }
});

test("analytics script is kept when both variables are set", () => {
  const env = {
    VITE_ANALYTICS_ENDPOINT: "https://analytics.example.com",
    VITE_ANALYTICS_WEBSITE_ID: "site-id",
  };
  assert.equal(analyticsConfigured(env), true);
  const output = transformAnalyticsScriptTag(indexHtml, env);
  assert.match(output, /src="%VITE_ANALYTICS_ENDPOINT%\/umami"/);
  assert.match(output, /data-website-id="%VITE_ANALYTICS_WEBSITE_ID%"/);
});

test("analytics script is removed after placeholders were already resolved", () => {
  const resolved = indexHtml
    .replaceAll("%VITE_ANALYTICS_ENDPOINT%", "https://analytics.example.com")
    .replaceAll("%VITE_ANALYTICS_WEBSITE_ID%", "site-id");
  const output = transformAnalyticsScriptTag(resolved, {});
  assert.doesNotMatch(output, /\/umami/);
  assert.doesNotMatch(output, /data-website-id/);
});
