#!/usr/bin/env tsx
/**
 * Build gate for maker-sourced product records (no network).
 * With content-policy `makerSourcedRecords` on, a product may ship without an ASIN only with a complete record.
 * With it off, the earlier rule applies: every product needs an ASIN and no record may ship.
 */
import { pathToFileURL } from "node:url";
import { contentPolicy, type ContentPolicy, type SourceRecord } from "../client/src/lib/linkChoice";

export interface RecordProduct {
  id: string;
  brand: string;
  asin: string;
  price?: unknown;
  priceDisplay?: string;
  rating?: number;
  reviewCount?: number;
  imageUrl?: string;
  amazonImageUrl?: string;
  heroImage?: string;
  score?: number;
  affiliateUrl?: string;
  sourceRecord?: SourceRecord;
}

const ASIN = /^[A-Z0-9]{10}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const AMAZON_HOST = /(^|\.)(amazon\.[a-z.]+|amzn\.to|media-amazon\.com|ssl-images-amazon\.com)$/i;

function httpsHost(url: string | undefined): string | null {
  try {
    const parsed = new URL(url ?? "");
    return parsed.protocol === "https:" ? parsed.hostname.toLowerCase() : null;
  } catch {
    return null;
  }
}

const siteOf = (host: string) => host.split(".").slice(-2).join(".");

export function findRecordProblems(products: RecordProduct[], policy: ContentPolicy = contentPolicy, now: Date = new Date()): string[] {
  const problems: string[] = [];
  const today = now.toISOString().slice(0, 10);
  const badDate = (value: string | null | undefined) => !value || !DATE.test(value) || value > today;

  for (const product of products) {
    const record = product.sourceRecord;
    const fail = (message: string) => problems.push(`${product.id}: ${message}`);
    if (!record) {
      if (!ASIN.test(product.asin)) fail("has no ASIN and no maker-sourced record");
      continue;
    }
    if (!policy.makerSourcedRecords) {
      fail("is a maker-sourced record, and content-policy makerSourcedRecords is off");
      continue;
    }
    if (product.asin !== "") fail("a record keeps asin empty; a confirmed ASIN goes in sourceRecord.confirmedAsin");
    if (Number(product.price || 0) !== 0 || product.priceDisplay) fail("a record carries no price");
    if (product.rating || product.reviewCount) fail("a record carries no rating or review count");
    if (product.score) fail("a record carries no score");
    if (product.affiliateUrl) fail("a record leaves affiliateUrl empty; the link comes from sourceRecord");
    if (product.amazonImageUrl) fail("a record carries no Amazon image");

    const makerHost = httpsHost(record.makerUrl);
    if (!makerHost || AMAZON_HOST.test(makerHost)) fail("makerUrl must be an https page on the maker's own site");
    if (!record.model?.trim()) fail("model is missing");
    if (!record.facts?.length) fail("has no facts");
    for (const fact of record.facts ?? []) {
      const host = httpsHost(fact.sourceUrl);
      if (!fact.key?.trim() || !fact.value?.trim()) fail("has an empty fact");
      if (!host || !makerHost || siteOf(host) !== siteOf(makerHost)) fail(`fact "${fact.key}" must cite the maker's own site`);
      if (badDate(fact.checkedOn)) fail(`fact "${fact.key}" needs a past checkedOn date`);
      if (/[$£€]\s?\d/.test(fact.value ?? "")) fail(`fact "${fact.key}" states a price`);
    }
    if (badDate(record.lastCheckedOn)) fail("lastCheckedOn needs a past date");

    if (record.confirmedAsin !== null) {
      if (!ASIN.test(record.confirmedAsin)) fail("confirmedAsin is not a 10-character ASIN");
      if (badDate(record.confirmedOn) || !record.confirmedHow?.trim()) fail("confirmedAsin needs confirmedOn and confirmedHow");
    }

    const image = record.image;
    const shown = [product.imageUrl, product.heroImage].filter(Boolean) as string[];
    if (!image || image.policy === "none") {
      if (shown.length) fail("image policy is none, so the record shows no image");
    } else {
      if (!image.src?.startsWith("/")) fail("a record image must be a file served by this site");
      if (image.src?.startsWith("/images/products/")) fail("the Amazon-copied photo library cannot illustrate a record");
      if (!image.permissionNote?.trim()) fail("a record image needs a permissionNote");
      if (shown.some((url) => url !== image.src)) fail("the shown image differs from sourceRecord.image.src");
    }
  }

  const confirmed = products.map((p) => p.sourceRecord?.confirmedAsin || p.asin).filter(Boolean);
  for (const asin of new Set(confirmed.filter((a, i) => confirmed.indexOf(a) !== i))) {
    problems.push(`ASIN ${asin} is used by more than one product`);
  }
  return problems;
}

async function main() {
  const { allProducts } = await import("../client/src/lib/products");
  const problems = findRecordProblems(allProducts as unknown as RecordProduct[]);
  const records = allProducts.filter((p) => (p as unknown as RecordProduct).sourceRecord).length;
  if (problems.length) {
    console.error(`validate-product-records: ${problems.length} problem(s)`);
    problems.forEach((problem) => console.error(`  - ${problem}`));
    process.exit(1);
  }
  console.log(`validate-product-records passed: ${allProducts.length} products, ${records} maker-sourced record(s); records ${contentPolicy.makerSourcedRecords ? "on" : "off"}, search links ${contentPolicy.amazonSearchLinks ? "on" : "off"}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) void main();
