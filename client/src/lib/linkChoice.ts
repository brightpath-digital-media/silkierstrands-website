/**
 * Maker-sourced product records and the one place that decides where their link goes.
 * Owner decision 2027-01-02: (1) an ASIN confirmed within content-policy `asinMaxAgeDays`,
 * (2) an Amazon search link, only while `amazonSearchLinks` is on, (3) the maker's own page.
 * Products without a `sourceRecord` are not affected by anything in this file.
 */
import policyJson from "../../../content-policy.json";

export interface ContentPolicy {
  /** Off restores the earlier rule: every product needs an ASIN and no maker-sourced record may ship. */
  makerSourcedRecords: boolean;
  /** Off until it is confirmed that Amazon's rules allow tagged search links. */
  amazonSearchLinks: boolean;
  asinMaxAgeDays: number;
}

export const contentPolicy: ContentPolicy = policyJson;

export interface SourceFact {
  key: string;
  value: string;
  /** A page on the maker's own website. */
  sourceUrl: string;
  /** YYYY-MM-DD the page was read. */
  checkedOn: string;
}

export interface SourceRecord {
  makerUrl: string;
  /** Exact model or product name as the maker writes it, without the brand. */
  model: string;
  variant?: string;
  facts: SourceFact[];
  image: { policy: "none" } | { policy: "own" | "maker-permitted"; src: string; permissionNote: string };
  confirmedAsin: string | null;
  confirmedOn: string | null;
  confirmedHow: string | null;
  lastCheckedOn: string;
  /** Use the maker's page even when an Amazon destination would qualify. */
  linkOverride?: "maker";
}

export interface LinkChoice {
  kind: "asin" | "search" | "maker";
  href: string;
  label: string;
  /** True only for links that can earn a commission. */
  sponsored: boolean;
}

export function isFreshConfirmation(confirmedOn: string | null, maxAgeDays: number, now: Date): boolean {
  if (!confirmedOn || !/^\d{4}-\d{2}-\d{2}$/.test(confirmedOn)) return false;
  const confirmed = Date.parse(`${confirmedOn}T00:00:00Z`);
  const today = Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00Z`);
  const ageDays = (today - confirmed) / 86_400_000;
  return ageDays >= 0 && ageDays <= maxAgeDays;
}

export function chooseProductLink(
  brand: string,
  record: SourceRecord,
  tag: string,
  policy: ContentPolicy = contentPolicy,
  now: Date = new Date(),
): LinkChoice {
  if (record.linkOverride !== "maker") {
    const asin = record.confirmedAsin;
    if (asin && /^[A-Z0-9]{10}$/.test(asin) && isFreshConfirmation(record.confirmedOn, policy.asinMaxAgeDays, now)) {
      return { kind: "asin", href: `https://www.amazon.com/dp/${asin}?tag=${tag}`, label: "View on Amazon", sponsored: true };
    }
    if (policy.amazonSearchLinks) {
      const query = `${brand} ${record.model}`;
      return { kind: "search", href: `https://www.amazon.com/s?k=${encodeURIComponent(query)}&tag=${tag}`, label: `Search Amazon for ${query}`, sponsored: true };
    }
  }
  return { kind: "maker", href: record.makerUrl, label: `See it at ${brand}`, sponsored: false };
}
