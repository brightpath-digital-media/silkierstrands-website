#!/usr/bin/env tsx
/** Run: pnpm exec tsx scripts/test-product-records.ts */
import assert from "node:assert/strict";
import { chooseProductLink, contentPolicy, type ContentPolicy, type SourceRecord } from "../client/src/lib/linkChoice";
import { findRecordProblems, type RecordProduct } from "./validate-product-records";

const now = new Date("2027-01-02T12:00:00Z");
const on: ContentPolicy = { makerSourcedRecords: true, amazonSearchLinks: false, asinMaxAgeDays: 90 };
const record = (over: Partial<SourceRecord> = {}): SourceRecord => ({
  makerUrl: "https://www.example.com/products/widget",
  model: "Widget 2",
  facts: [{ key: "Size", value: "250 ml", sourceUrl: "https://www.example.com/products/widget", checkedOn: "2027-01-02" }],
  image: { policy: "none" },
  confirmedAsin: null,
  confirmedOn: null,
  confirmedHow: null,
  lastCheckedOn: "2027-01-02",
  ...over,
});
const product = (over: Partial<RecordProduct> = {}): RecordProduct => ({ id: "acme-widget-2", brand: "Acme", asin: "", price: 0, priceDisplay: "", rating: 0, reviewCount: 0, imageUrl: "", amazonImageUrl: "", sourceRecord: record(), ...over });

// Committed defaults.
assert.equal(contentPolicy.amazonSearchLinks, false, "search links ship off");
assert.equal(contentPolicy.asinMaxAgeDays, 90);

// Link order.
const tag = "site-20";
const maker = chooseProductLink("Acme", record(), tag, on, now);
assert.deepEqual(maker, { kind: "maker", href: "https://www.example.com/products/widget", label: "See it at Acme", sponsored: false });
const confirmed = (date: string) => record({ confirmedAsin: "B000000001", confirmedOn: date, confirmedHow: "test" });
assert.equal(chooseProductLink("Acme", confirmed("2026-10-04"), tag, on, now).href, "https://www.amazon.com/dp/B000000001?tag=site-20", "90 days old still qualifies");
assert.equal(chooseProductLink("Acme", confirmed("2026-10-03"), tag, on, now).kind, "maker", "91 days old does not");
assert.equal(chooseProductLink("Acme", confirmed("2027-01-03"), tag, on, now).kind, "maker", "a future date does not");
const search = chooseProductLink("Acme", record(), tag, { ...on, amazonSearchLinks: true }, now);
assert.equal(search.href, "https://www.amazon.com/s?k=Acme%20Widget%202&tag=site-20");
assert.equal(search.sponsored, true);
assert.equal(chooseProductLink("Acme", record({ linkOverride: "maker" }), tag, { ...on, amazonSearchLinks: true }, now).kind, "maker");

// Record rules.
const problems = (p: RecordProduct, policy = on) => findRecordProblems([p], policy, now);
assert.deepEqual(problems(product()), []);
const rejects = (p: RecordProduct, pattern: RegExp) => assert.match(problems(p).join("\n"), pattern);
rejects(product({ sourceRecord: undefined }), /no ASIN and no maker-sourced record/);
rejects(product({ asin: "B000000001" }), /keeps asin empty/);
const NONZERO = 1; // fixture value, not a claim
rejects(product({ price: NONZERO }), /no price/);
rejects(product({ rating: NONZERO }), /no rating/);
rejects(product({ score: NONZERO }), /no score/);
rejects(product({ affiliateUrl: "https://example.com/x" }), /affiliateUrl empty/);
rejects(product({ amazonImageUrl: "https://m.media-amazon.com/x.jpg" }), /no Amazon image/);
rejects(product({ imageUrl: "/images/products/B000000001.jpg" }), /shows no image/);
rejects(product({ sourceRecord: record({ makerUrl: "https://www.amazon.com/dp/B000000001" }) }), /maker's own site/);
rejects(product({ sourceRecord: record({ facts: [] }) }), /no facts/);
rejects(product({ sourceRecord: record({ facts: [{ key: "Size", value: "250 ml", sourceUrl: "https://retailer.test/x", checkedOn: "2027-01-02" }] }) }), /cite the maker/);
rejects(product({ sourceRecord: record({ facts: [{ key: "Size", value: "$12", sourceUrl: "https://example.com/x", checkedOn: "2027-01-02" }] }) }), /states a price/);
rejects(product({ sourceRecord: record({ confirmedAsin: "B000000001" }) }), /needs confirmedOn/);

// The switch off restores the earlier rule.
const off = { ...on, makerSourcedRecords: false };
assert.match(problems(product(), off).join("\n"), /makerSourcedRecords is off/);
assert.deepEqual(problems({ id: "old", brand: "Acme", asin: "B000000001" }, off), []);

console.log("test-product-records passed");
