#!/usr/bin/env node
// SilkierStrands.com — Research Claims Validator
// Scans built visible HTML text for unsupported first-hand testing claims,
// expert-review/testing claims, and retired pen-name reviewers. ENFORCED: run
// by the Netlify build command after prerendering; run manually with
// `node scripts/validate-research-claims.mjs`.
//
// The honest negation "not hands-on testing" is allowed and must pass.
// Usage: node scripts/validate-research-claims.mjs [dist-dir]

import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

const NEGATION_WINDOW_WORDS = 4;
const RULE_LIST_WINDOW_WORDS = 48;
const DIRECT_NEGATION_FILLERS = /^(?:a|an|the|any|ever|really|actually|truly|simply|just|itself)$/i;

const NEGATOR_REGEX = /\b(?:not|no|never|without|isn['’]t|aren['’]t|don['’]t|doesn['’]t|nor|forbid|forbids|forbidden|prohibit|prohibits|prohibited|ban|bans|banned|avoid|avoids|disallow|disallows)\b/gi;
const RULE_NEGATOR_REGEX = /^(?:forbid|forbids|forbidden|prohibit|prohibits|prohibited|ban|bans|banned|avoid|avoids|disallow|disallows)$/i;
const RULE_LIST_VERB_REGEX = /^(?:claim|claims|use|uses|make|makes|publish|publishes|display|displays|include|includes|repeat|repeats|state|states|say|says|write|writes|invent|invents|present|presents|feature|features|report|reports|suggest|suggests|imply|implies|mention|mentions|add|adds|accept|accepts|allow|allows|permit|permits|assert|asserts|promise|promises|guarantee|guarantees)$/i;
const AFFIRMATIVE_CLAUSE_REGEX = /\b(?:is|are|was|were|be|been|being|has|have|had|delivers?|provides?|offers?|gives?|shows?|works?|feels?|seems?|makes?|leaves?)\b/i;
const RATING_CONTEXT_REGEX = /\b(?:ratings?|rated|scores?|scored|stars?|reviews?)\b/i;
const SLASH_TEN_RATING_REGEX = /\/\s*10$/i;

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
  { label: "clinically shown", regex: /\bclinically[\s-]+shown\b/gi },
  { label: "clinically studied", regex: /\bclinically[\s-]+studied\b/gi },
  { label: "clinically validated", regex: /\bclinically[\s-]+validated\b/gi },
  { label: "scientifically proven", regex: /\bscientifically[\s-]+proven\b/gi },
  { label: "scientifically validated", regex: /\bscientifically[\s-]+validated\b/gi },
  { label: "scientifically advanced", regex: /\bscientifically[\s-]+advanced\b/gi },
  { label: "third-party lab testing", regex: /\bthird[-\s]party\s+(?:lab|laboratory)(?:[-\s]+(?:testing|tested|tests|results))?\b/gi },
  { label: "lab tested", regex: /\blab(?:oratory)?[\s-]+tested\b/gi },
  { label: "dermatologist tested", regex: /\bdermatologist[\s-]+tested\b/gi },
  { label: "proven results", regex: /\bproven[\s-]+results?\b/gi },
  { label: "no sulfates", regex: /\bno[\s-]+sulfates?\b/gi },
  { label: "percentage of users", regex: /\b(?:percentages?[\s-]+of[\s-]+users(?:\s+results)?|\d+(?:\.\d+)?\s*(?:%|percent)\s+of\s+(?:users|participants|customers|respondents)|\d+\s+(?:out of|in)\s+\d+\s+(?:users|participants|customers|respondents))\b/gi },
  { label: "percentage claim", regex: /\b\d+(?:\.\d+)?\s*%\s+(?:more|less|fewer|longer|stronger|smoother|shinier|softer|thicker|fuller|healthier|brighter|faster|greater|higher|lower|increase|reduction)\b/gi },
  { label: "review count", regex: /\b(?:\d[\d,]*(?:\.\d+)?(?:s|[kKmM])?\+?|(?:hundreds|thousands|millions|tens\s+of\s+thousands)|(?:one|two|three|four|five|ten)[-\s]stars?)\s*(?:of\s+)?(?:(?:amazon|customer|verified|global|product|user|buyer|honest|total|overall|genuine)\s+)*(?:(?:\d(?:\.\d+)?|one|two|three|four|five|ten)[-\s]stars?\s+)?(?:reviews|ratings)\b|(?<![\w/-])\d[\d,]*\s*[kKmM]?\+?-(?:amazon\s+)?(?:reviews?|ratings?)\b/gi },
  { label: "star rating", regex: /\b\d(?:\.\d+)?\s*-\s*stars?\b|\b\d(?:\.\d+)?\s+stars?\b|\b(?:rated|rating)\s+\d(?:\.\d+)?(?:\s*(?:out\s+of|\/)\s*\d+(?:\.\d+)?)?\b|\b\d(?:\.\d+)?\s+out\s+of\s+(?:5|10|five|ten)\b|\b\d\.\d+\s*\/\s*5\b(?!\s*\/)|\b\d\.\d+\s*\/\s*10\b(?!\s*\/)/gi },
  { label: "owner reviews", regex: /\bowner\s+reviews?\b/gi },
  { label: "owner reports", regex: /\bowner\s+reports?\b/gi },
  { label: "owner experiences", regex: /\bowner\s+experiences?\b/gi },
  { label: "expert-tested", regex: /\bexpert[-\s]+tested\b/gi },
  { label: "expert reviews", regex: /\bexpert[-\s]+reviews\b/gi },
  { label: "expert picks", regex: /\bexpert[-\s]+picks\b/gi },
  { label: "trusted by count", regex: /\btrusted\s+by\s+(?:over\s+|more\s+than\s+|nearly\s+)?(?:\d[\d,]*(?:\.\d+)?\s*[kKmM]?\+?(?![a-zA-Z])|(?:hundreds|thousands|millions|tens\s+of\s+thousands)\b)/gi },
  { label: "join thousands/millions", regex: /\bjoin\s+(?:over\s+|more\s+than\s+|nearly\s+)?(?:\d[\d,]*(?:\.\d+)?\s*[kKmM]?\+?(?![a-zA-Z])|(?:hundreds|thousands|millions|tens\s+of\s+thousands)\b)/gi },
];

const NAME_PATTERNS = [
  { label: "Renata Cole", regex: /\bRenata\s+Cole\b/gi },
  { label: "Jamie Lin", regex: /\bJamie\s+Lin\b/gi },
];

function hasRatingContext(text, index, length) {
  const before = text.slice(Math.max(0, index - 40), index).split(/[.!?;\n]/).pop();
  const after = text.slice(index + length, Math.min(text.length, index + length + 40)).split(/[.!?;\n]/)[0];
  const matched = text.slice(index, index + length);
  return (
    RATING_CONTEXT_REGEX.test(matched) ||
    RATING_CONTEXT_REGEX.test(before) ||
    RATING_CONTEXT_REGEX.test(after)
  );
}

function isNegated(text, index) {
  const prefix = text.slice(Math.max(0, index - 240), index);
  const negators = [];
  let match;
  NEGATOR_REGEX.lastIndex = 0;
  while ((match = NEGATOR_REGEX.exec(prefix)) !== null) {
    negators.push({ index: match.index, length: match[0].length, word: match[0] });
  }
  if (negators.length === 0) return false;

  // A rule or prompt that lists forbidden phrases (forbid/prohibit/ban/avoid, or
  // "do not claim/use/publish ...") may bridge a longer comma-separated list.
  // Check earlier negators too so an item inside the list (e.g. "No sulfates")
  // does not hide the rule that governs the list.
  for (const negator of negators) {
    const between = prefix.slice(negator.index + negator.length);
    // Do not read a negation across sentence or clause boundaries or a contrast conjunction.
    if (/[.!?;](?=\s|$)/.test(between)) continue;
    if (/\b(?:but|however|yet|though|although)\b/i.test(between)) continue;
    const words = between.match(/[\p{L}\p{N}'’\/-]+/gu) || [];
    const ruleList =
      RULE_NEGATOR_REGEX.test(negator.word) ||
      (words.length > 0 && RULE_LIST_VERB_REGEX.test(words[0]));
    if (ruleList && words.length <= RULE_LIST_WINDOW_WORDS) return true;
  }

  // Otherwise a negation excuses a claim only when it directly negates that
  // claim (e.g. "not hands-on testing"). A negation elsewhere in the sentence
  // ("Never frizzy, clinically proven", "Don't miss this clinically proven oil")
  // must not excuse it.
  const last = negators[negators.length - 1];
  const between = prefix.slice(last.index + last.length);
  if (/,/.test(between) || /[.!?;](?=\s|$)/.test(between)) return false;
  if (/\b(?:but|however|yet|though|although)\b/i.test(between)) return false;
  // Reject an independent affirmative clause that follows the negation
  // (e.g. "not cheap, and it is clinically proven").
  if (AFFIRMATIVE_CLAUSE_REGEX.test(between)) return false;
  const words = between.match(/[\p{L}\p{N}'’\/-]+/gu) || [];
  if (words.length > NEGATION_WINDOW_WORDS) return false;
  return words.every((word) => DIRECT_NEGATION_FILLERS.test(word));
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
      if (
        SLASH_TEN_RATING_REGEX.test(match[0]) &&
        !hasRatingContext(text, match.index, match[0].length)
      ) {
        continue;
      }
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

function decodeEntities(text) {
  return String(text ?? "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

export function htmlToVisibleText(html) {
  return decodeEntities(
    String(html ?? "")
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
      .replace(/<template\b[\s\S]*?<\/template>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();
}

export function htmlToMetaText(html) {
  const source = String(html ?? "");
  const parts = [];
  for (const match of source.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)) {
    parts.push(match[1]);
  }
  for (const match of source.matchAll(/<meta\b[^>]*\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    parts.push(match[1] ?? match[2] ?? "");
  }
  return decodeEntities(parts.join(" ")).replace(/\s+/g, " ").trim();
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
    const html = readFileSync(file, "utf8");
    const texts = [htmlToVisibleText(html), htmlToMetaText(html)];
    for (const text of texts) {
      for (const violation of findResearchClaimViolations(text)) {
        findings.push({ file, ...violation });
      }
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
  console.log(`Research claims gate passed: ${filesScanned} HTML file(s) contain no unsupported testing or expert claims or retired reviewer names.`);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) main();
