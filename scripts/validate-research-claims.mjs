#!/usr/bin/env node
// SilkierStrands.com — Research Claims Validator
// Scans built visible HTML text for unsupported first-hand testing claims and
// retired pen-name reviewers. NON-ENFORCED: intentionally not part of the build
// command; run manually with `node scripts/validate-research-claims.mjs`.
//
// The honest negation "not hands-on testing" is allowed and must pass.
// Usage: node scripts/validate-research-claims.mjs [dist-dir]

import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

const NEGATION_WINDOW_WORDS = 4;
const RULE_LIST_WINDOW_WORDS = 30;

const NEGATOR_REGEX = /\b(?:not|no|never|without|isn['’]t|aren['’]t|don['’]t|doesn['’]t|nor|forbid|forbids|forbidden|prohibit|prohibits|prohibited|ban|bans|banned|avoid|avoids|disallow|disallows)\b/gi;
const RULE_NEGATOR_REGEX = /^(?:forbid|forbids|forbidden|prohibit|prohibits|prohibited|ban|bans|banned|avoid|avoids|disallow|disallows)$/i;
const RULE_LIST_VERB_REGEX = /^(?:claim|claims|use|uses|make|makes|publish|publishes|display|displays|include|includes|repeat|repeats|state|states|say|says|write|writes|invent|invents|present|presents|feature|features|report|reports|suggest|suggests|imply|implies|mention|mentions|add|adds|accept|accepts|allow|allows|permit|permits|assert|asserts|promise|promises|guarantee|guarantees)$/i;
const AFFIRMATIVE_CLAUSE_REGEX = /\b(?:is|are|was|were|be|been|being|has|have|had|delivers?|provides?|offers?|gives?|shows?|works?|feels?|seems?|makes?|leaves?)\b/i;

const SIMPLE_PATTERNS = [
  { label: "we've tested", regex: /\bwe['’]ve\s+tested\b/gi },
  { label: "we tested", regex: /\bwe\s+tested\b/gi },
  { label: "we test", regex: /\bwe\s+test\b/gi },
  { label: "after testing", regex: /\bafter\s+testing\b/gi },
  { label: "in our testing", regex: /\bin\s+our\s+testing\b/gi },
  { label: "owner feedback", regex: /\bowner\s+feedback\b/gi },
];

const NEGATABLE_PATTERNS = [
  { label: "hands-on testing", regex: /\bhands[- ]on\s+testing\b/gi },
  { label: "clinically tested", regex: /\bclinically[\s-]+tested\b/gi },
  { label: "clinically proven", regex: /\bclinically[\s-]+proven\b/gi },
  { label: "clinically studied", regex: /\bclinically[\s-]+studied\b/gi },
  { label: "clinically validated", regex: /\bclinically[\s-]+validated\b/gi },
  { label: "scientifically proven", regex: /\bscientifically[\s-]+proven\b/gi },
  { label: "scientifically validated", regex: /\bscientifically[\s-]+validated\b/gi },
  { label: "scientifically advanced", regex: /\bscientifically[\s-]+advanced\b/gi },
  { label: "third-party lab testing", regex: /\bthird[-\s]party\s+(?:lab|laboratory)(?:[-\s]+(?:testing|tested|tests|results))?\b/gi },
  { label: "dermatologist tested", regex: /\bdermatologist[\s-]+tested\b/gi },
  { label: "percentage of users", regex: /\b(?:percentages?[\s-]+of[\s-]+users(?:\s+results)?|\d+(?:\.\d+)?\s*(?:%|percent)\s+of\s+(?:users|participants|customers|respondents)|\d+\s+(?:out of|in)\s+\d+\s+(?:users|participants|customers|respondents))\b/gi },
  { label: "review count", regex: /\b\d[\d,]*(?:\.\d+)?\s*\+?\s*(?:amazon\s+|customer\s+)?(?:reviews?|ratings?)\b|(?<![\w/-])\d[\d,]*\+?-(?:amazon\s+)?(?:reviews?|ratings?)\b/gi },
  { label: "star rating", regex: /\b\d(?:\.\d+)?\s*-\s*stars?\b|\b\d(?:\.\d+)?\s+stars?\b/gi },
  { label: "owner reviews", regex: /\bowner\s+reviews?\b/gi },
  { label: "owner reports", regex: /\bowner\s+reports?\b/gi },
  { label: "owner experiences", regex: /\bowner\s+experiences?\b/gi },
];

const NAME_PATTERNS = [
  { label: "Renata Cole", regex: /\bRenata\s+Cole\b/gi },
  { label: "Jamie Lin", regex: /\bJamie\s+Lin\b/gi },
];

function isNegated(text, index) {
  const prefix = text.slice(Math.max(0, index - 240), index);
  let lastNegator = null;
  let match;
  NEGATOR_REGEX.lastIndex = 0;
  while ((match = NEGATOR_REGEX.exec(prefix)) !== null) {
    lastNegator = match;
  }
  if (!lastNegator) return false;

  const between = prefix.slice(lastNegator.index + lastNegator[0].length);
  // Do not read a negation across sentence or clause boundaries or a contrast conjunction.
  if (/[.!?;]/.test(between)) return false;
  if (/\b(?:but|however|yet|though|although)\b/i.test(between)) return false;

  const words = between.match(/[\p{L}\p{N}'’\/-]+/gu) || [];
  // A rule or prompt that lists forbidden phrases (forbid/prohibit/ban/avoid, or
  // "do not claim/use/publish ...") may bridge a longer comma-separated list.
  const ruleList =
    RULE_NEGATOR_REGEX.test(lastNegator[0]) ||
    (words.length > 0 && RULE_LIST_VERB_REGEX.test(words[0]));
  if (ruleList) return words.length <= RULE_LIST_WINDOW_WORDS;
  if (words.length > NEGATION_WINDOW_WORDS) return false;
  // Reject an independent affirmative clause that follows the negation
  // (e.g. "not cheap, and it is clinically proven").
  if (AFFIRMATIVE_CLAUSE_REGEX.test(between)) return false;
  return true;
}

function excerptAt(text, index, length) {
  const start = Math.max(0, index - 40);
  const end = Math.min(text.length, index + length + 40);
  return text.slice(start, end).replace(/\s+/g, " ").trim();
}

export function findResearchClaimViolations(rawText) {
  const text = String(rawText ?? "").normalize("NFC");
  const violations = [];
  for (const { label, regex } of SIMPLE_PATTERNS) {
    regex.lastIndex = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
      violations.push({ phrase: label, index: match.index, excerpt: excerptAt(text, match.index, match[0].length) });
    }
  }
  for (const { label, regex } of NEGATABLE_PATTERNS) {
    regex.lastIndex = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
      if (isNegated(text, match.index)) continue;
      violations.push({ phrase: label, index: match.index, excerpt: excerptAt(text, match.index, match[0].length) });
    }
  }
  for (const { label, regex } of NAME_PATTERNS) {
    regex.lastIndex = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
      violations.push({ phrase: label, index: match.index, excerpt: excerptAt(text, match.index, match[0].length) });
    }
  }
  violations.sort((a, b) => a.index - b.index);
  return violations;
}

export function htmlToVisibleText(html) {
  return String(html ?? "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<template\b[\s\S]*?<\/template>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/\s+/g, " ")
    .trim();
}

function collectHtmlFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) files.push(...collectHtmlFiles(full));
    else if (entry.toLowerCase().endsWith(".html")) files.push(full);
  }
  return files;
}

export function scanDirectory(dir) {
  const findings = [];
  if (!existsSync(dir)) return { findings, filesScanned: 0 };
  const files = collectHtmlFiles(dir);
  for (const file of files) {
    const visible = htmlToVisibleText(readFileSync(file, "utf8"));
    for (const violation of findResearchClaimViolations(visible)) {
      findings.push({ file, ...violation });
    }
  }
  return { findings, filesScanned: files.length };
}

function main() {
  const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
  const target = resolve(process.argv[2] || join(root, "dist", "public"));
  if (!existsSync(target)) {
    console.error(`Research claims gate failed: built output directory not found: ${target}`);
    process.exitCode = 1;
    return;
  }
  const { findings, filesScanned } = scanDirectory(target);
  if (findings.length > 0) {
    console.error(`RESEARCH_CLAIMS_GATE_FAILED: ${findings.length} violation(s) in ${filesScanned} HTML file(s):`);
    for (const finding of findings) {
      console.error(`- ${relative(process.cwd(), finding.file)}: "${finding.phrase}" — ${finding.excerpt}`);
    }
    process.exitCode = 1;
    return;
  }
  console.log(`Research claims gate passed: ${filesScanned} HTML file(s) contain no unsupported testing claims or retired reviewer names.`);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) main();
