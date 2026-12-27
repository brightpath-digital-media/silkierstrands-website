#!/usr/bin/env node
/**
 * Report-only (non-enforced) lint for staged newsletter output.
 *
 * Reads the real staged format produced by scripts/prepare-weekly-newsletter.mjs:
 * <stem>.html (with the prose excerpt in a <p> immediately before the CTA table)
 * and <stem>.meta.json (with previewText). This script is intentionally NOT wired
 * into any build or CI step and never mutates files or calls any network/API.
 *
 * Checks:
 *   1. last sentence: the body's last prose sentence before the CTA ends in . ! or ?
 *   2. number fragment: no sentence starts with a bare number-dot fragment
 *      (e.g. "S1.25" split so a sentence begins "25 is cataloged ...")
 *   3. preview text: <= 160 characters, ends on a full word, and ends with an
 *      ellipsis if it was cut from a longer excerpt
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

export const PREVIEW_MAX_LENGTH = 160;

const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function normalizeWhitespace(value) {
  return String(value).replace(/\s+/g, " ").trim();
}

function decodeHtmlEntities(value) {
  return String(value).replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity) => {
    const lower = entity.toLowerCase();
    if (lower.startsWith("#x")) return String.fromCodePoint(Number.parseInt(lower.slice(2), 16));
    if (lower.startsWith("#")) return String.fromCodePoint(Number.parseInt(lower.slice(1), 10));
    return Object.hasOwn(NAMED_ENTITIES, lower) ? NAMED_ENTITIES[lower] : match;
  });
}

export function htmlToText(value) {
  return normalizeWhitespace(
    decodeHtmlEntities(
      String(value)
        .replace(/<br\s*\/?>/gi, " ")
        .replace(/<[^>]+>/g, " "),
    ),
  );
}

/**
 * Extract the article prose paragraph rendered before the CTA. The generator
 * renders eyebrow, h1, body <p>, then the CTA table, so the last <p> before the
 * CTA anchor is the body excerpt.
 */
export function extractBody(html) {
  const source = String(html);
  const cta = /<a\b[^>]*>[\s\S]*?Read the full[\s\S]*?<\/a>/i.exec(source);
  if (cta) {
    const beforeCta = source.slice(0, cta.index);
    const paragraphs = [...beforeCta.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)];
    if (paragraphs.length > 0) return htmlToText(paragraphs[paragraphs.length - 1][1]);
  }
  const firstParagraph = /<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(source);
  return firstParagraph ? htmlToText(firstParagraph[1]) : "";
}

export function splitSentences(body) {
  const text = normalizeWhitespace(body);
  if (!text) return [];
  return text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

/** Check 1: last prose sentence before the CTA ends with . ! or ? */
export function checkLastProseSentence(body) {
  const sentences = splitSentences(body);
  if (sentences.length === 0) {
    return { pass: false, issues: ["no prose sentence found before the call to action"] };
  }
  const last = sentences[sentences.length - 1];
  const pass = /[.!?][)"'”’\]]*$/.test(last);
  return {
    pass,
    issues: pass
      ? []
      : [`last sentence before CTA does not end with . ! or ?: ${JSON.stringify(last.slice(-60))}`],
  };
}

/**
 * Check 2: no sentence starts with a bare number-dot fragment (e.g. "25 is ...").
 * Only a leading number followed by a predicate word is treated as a split
 * decimal artifact; ordinary phrases such as "360 degrees of curl" are fine.
 */
const BARE_NUMBER_FRAGMENT =
  /^\d+(?:\.\d+)?\s+(?:is|are|was|were|has|have|had|does|do|did|can|could|will|would|should|may|might|must|offers?|features?|provides?|includes?|comes?|works?|measures?|weighs?|costs?|uses?|delivers?|gives?|makes?|keeps?|takes?|runs?)\b/i;

// A sentence produced by splitting a decimal at the point ("S1. 25 inch wide",
// "1. 5 times faster") follows a sentence ending in a digit and a period and
// itself starts with a number. That pairing is the signal; a standalone
// "360 degrees of curl" has no such preceding sentence and stays clean.
const PREVIOUS_ENDS_WITH_SPLIT_POINT = /\d\.$/;
const LEADING_NUMBER = /^\d+(?:\.\d+)?\b/;

export function checkBareNumberFragment(body) {
  const sentences = splitSentences(body);
  const issues = [];
  sentences.forEach((sentence, index) => {
    const stripped = sentence.replace(/^["'“‘(\[]+/, "");
    const previous = index > 0 ? sentences[index - 1].replace(/["'”’)\]]+$/, "") : "";
    const splitDecimal = PREVIOUS_ENDS_WITH_SPLIT_POINT.test(previous) && LEADING_NUMBER.test(stripped);
    if (BARE_NUMBER_FRAGMENT.test(stripped) || splitDecimal) {
      issues.push(`sentence ${index + 1} starts with a bare number fragment: ${JSON.stringify(stripped.slice(0, 60))}`);
    }
  });
  return { pass: issues.length === 0, issues };
}

/** Check 3: previewText length, full-word ending, and ellipsis when truncated. */
export function checkPreviewText(previewText, bodyText = null) {
  const issues = [];
  if (typeof previewText !== "string" || previewText.trim() === "") {
    return { pass: false, issues: ["previewText is missing or empty"] };
  }
  const length = [...previewText].length;
  if (length > PREVIEW_MAX_LENGTH) {
    issues.push(`previewText is ${length} characters (max ${PREVIEW_MAX_LENGTH})`);
  }

  const hasEllipsis = /(?:\.\.\.|…)$/.test(previewText);
  const core = previewText.replace(/(?:\.\.\.|…)$/, "");
  const normalizedBody = bodyText == null ? null : normalizeWhitespace(bodyText);
  const isPrefix = normalizedBody != null && core.length > 0 && normalizedBody.startsWith(core);
  const truncated = isPrefix && core.length < normalizedBody.length;

  if (truncated && !hasEllipsis) {
    issues.push("previewText was cut from a longer excerpt but does not end with an ellipsis");
  }

  const wordCore = core.replace(/[.!?]+$/, "").replace(/["'”’)\]]+$/, "");
  if (wordCore === "" || !/[\p{L}\p{N}]$/u.test(wordCore)) {
    issues.push(`previewText does not end on a full word: ${JSON.stringify(previewText.slice(-30))}`);
  }

  if (isPrefix) {
    const nextChar = normalizedBody[core.length] ?? "";
    if (/[\p{L}\p{N}]/u.test(nextChar)) {
      issues.push(
        `previewText cuts a word mid-token: ${JSON.stringify(core.slice(-20))} + ${JSON.stringify(nextChar)}...`,
      );
    }
  }

  return { pass: issues.length === 0, issues };
}

/** Run all three checks against one staged newsletter's HTML and meta object. */
export function lintNewsletter({ html, meta }) {
  const body = extractBody(html);
  const lastSentence = checkLastProseSentence(body);
  const numberFragment = checkBareNumberFragment(body);
  const previewText = checkPreviewText(meta?.previewText, body);
  return {
    pass: lastSentence.pass && numberFragment.pass && previewText.pass,
    body,
    checks: {
      lastSentence,
      numberFragment,
      previewText,
    },
  };
}

function discoverStems(directory) {
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  const stems = new Set();
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (entry.name.endsWith(".meta.json")) stems.add(entry.name.slice(0, -".meta.json".length));
    else if (entry.name.endsWith(".html")) stems.add(entry.name.slice(0, -".html".length));
  }
  return [...stems].sort();
}

function resolveStemBase(target, cwd) {
  const resolved = path.resolve(cwd, target);
  if (target.endsWith(".meta.json")) return resolved.slice(0, -".meta.json".length);
  if (target.endsWith(".html")) return resolved.slice(0, -".html".length);
  const directMeta = `${resolved}.meta.json`;
  const directHtml = `${resolved}.html`;
  if (fs.existsSync(directMeta) || fs.existsSync(directHtml)) return resolved;
  const defaultMeta = path.resolve(cwd, "newsletters", `${target}.meta.json`);
  if (fs.existsSync(defaultMeta)) return path.resolve(cwd, "newsletters", target);
  return resolved;
}

function lintStemBase(base, cwd) {
  const stem = path.basename(base);
  const htmlPath = `${base}.html`;
  const metaPath = `${base}.meta.json`;
  const display = path.relative(cwd, base) || stem;
  const issues = [];
  let html = "";
  let meta = null;

  if (!fs.existsSync(htmlPath)) issues.push(`missing ${path.basename(htmlPath)}`);
  else html = fs.readFileSync(htmlPath, "utf8");

  if (!fs.existsSync(metaPath)) issues.push(`missing ${path.basename(metaPath)}`);
  else {
    try {
      meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    } catch (error) {
      issues.push(`invalid meta JSON: ${error.message}`);
    }
  }

  if (issues.length > 0) {
    return { stem: display, pass: false, missingIssues: issues, checks: null };
  }
  return { stem: display, ...lintNewsletter({ html, meta }) };
}

export function runLint(target, cwd = process.cwd()) {
  const resolved = path.resolve(cwd, target);
  let bases;
  if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
    bases = discoverStems(resolved).map((stem) => path.join(resolved, stem));
  } else {
    bases = [resolveStemBase(target, cwd)];
  }
  return bases.map((base) => lintStemBase(base, cwd));
}

function formatResult(result) {
  if (result.pass) return [`PASS ${result.stem}`];
  const lines = [`FAIL ${result.stem}`];
  if (result.missingIssues) {
    for (const issue of result.missingIssues) lines.push(`  [files] ${issue}`);
    return lines;
  }
  const labels = {
    lastSentence: "last-sentence",
    numberFragment: "number-fragment",
    previewText: "preview-text",
  };
  for (const [key, check] of Object.entries(result.checks)) {
    for (const issue of check.issues) lines.push(`  [${labels[key] ?? key}] ${issue}`);
  }
  return lines;
}

function printUsage() {
  console.log("Usage: node scripts/lint-staged-newsletter.mjs <stem-or-directory> [--strict]");
  console.log("");
  console.log("Report-only lint for staged newsletter HTML + meta.json pairs.");
  console.log("  <stem-or-directory>  A directory of staged newsletters, a stem path, or a stem name in newsletters/.");
  console.log("  --strict             Exit 1 when any file fails (default: exit 0, report-only).");
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h") || args.length === 0) {
    printUsage();
    process.exitCode = args.length === 0 ? 2 : 0;
    return;
  }
  const strict = args.includes("--strict");
  const target = args.find((arg) => !arg.startsWith("--"));
  if (!target) {
    printUsage();
    process.exitCode = 2;
    return;
  }
  const results = runLint(target, process.cwd());
  for (const result of results) {
    for (const line of formatResult(result)) console.log(line);
  }
  const failed = results.filter((result) => !result.pass).length;
  console.log(`SUMMARY: ${results.length - failed} passed, ${failed} failed (report-only)`);
  if (strict && failed > 0) process.exitCode = 1;
}

const invokedDirectly =
  process.argv[1] != null && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (invokedDirectly) main();
