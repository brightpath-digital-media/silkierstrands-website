#!/usr/bin/env node
// SilkierStrands.com — Static Prerender Script
// Generates per-route index.html files with correct SEO tags baked in at build time.
// Run AFTER `vite build` as part of the Netlify build command.
//
// Each route gets its own directory with an index.html that contains:
//   - Unique <title> (≤60 chars)
//   - Unique <meta name="description"> (≤155 chars)
//   - Self-referencing <link rel="canonical">
//   - Matching Open Graph and Twitter Card tags
//   - JSON-LD structured data (Organization, WebSite, BreadcrumbList, Product+Review, Article, ItemList)
//   - Visible <noscript> body content stub for crawlers with JS disabled
//
// Priority 1: Solves the "every URL returns the same generic shell" problem.
// Priority 2: Fixes canonicals — every page self-references its own URL.

import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const DIST = resolve(ROOT, "dist/public");
const BASE_URL = "https://silkierstrands.com";
const SITE_NAME = "SilkierStrands";
const OG_IMAGE = `${BASE_URL}/og-image.jpg`;

function isAmazonHostedProductImage(url) {
  try {
    return ["m.media-amazon.com", "images-na.ssl-images-amazon.com"].includes(new URL(url).hostname.toLowerCase());
  } catch {
    return false;
  }
}

function renderableProductImage(product) {
  const url = product?.imageUrl;
  return url && (!isAmazonHostedProductImage(url) || product.imageFresh) ? url : undefined;
}

// ─── Read the built index.html shell ─────────────────────────────────────────
const indexHtml = readFileSync(resolve(DIST, "index.html"), "utf-8");
const BODY_DATA = JSON.parse(readFileSync(resolve(ROOT, "scripts", "static-bodies.json"), "utf-8"));

function rootMarkup(urlPath) {
  const body = BODY_DATA[urlPath];
  if (!body) throw new Error(`Missing rendered body for ${urlPath}`);
  return `<div id="root">${body}</div>`;
}

// ─── Load validated route data ───────────────────────────────────────────────
// The extractor imports the same data used by the client router and rejects
// duplicate review slugs or comparison records with unresolved products.
const routeData = JSON.parse(readFileSync(resolve(ROOT, "scripts/site-data.json"), "utf-8"));
const hairTypesSource = readFileSync(
  resolve(ROOT, "client/src/lib/hairTypes.ts"),
  "utf-8"
);

// ─── Robust extraction helpers ────────────────────────────────────────────────
// Products use backtick template literals for fullReview, which breaks naive
// block-matching regexes. Instead we find each slug position and look backward
// for the nearest occurrence of each field.

function lastMatch(src, re) {
  const all = [...src.matchAll(re)];
  return all.length > 0 ? all[all.length - 1][1] : "";
}

function extractProducts(src) {
  const slugRe = /slug:\s*"([^"]*-review)"/g;
  let m;
  const products = [];
  while ((m = slugRe.exec(src)) !== null) {
    const slug = m[1];
    const pos = m.index;
    const lookback = src.substring(Math.max(0, pos - 6000), pos);
    products.push({
      slug,
      name: lastMatch(lookback, /name:\s*"([^"]+)"/g),
      brand: lastMatch(lookback, /brand:\s*"([^"]+)"/g),
      shortDescription: lastMatch(lookback, /shortDescription:\s*"([^"]+)"/g),
      category: lastMatch(lookback, /category:\s*"([^"]+)"/g),
      categorySlug: lastMatch(lookback, /categorySlug:\s*"([^"]+)"/g),
      publishDate: lastMatch(lookback, /publishDate:\s*"([^"]+)"/g),
      rating: parseFloat(lastMatch(lookback, /rating:\s*([\d.]+)/g) || "0"),
      imageUrl: lastMatch(lookback, /imageUrl:\s*"([^"]+)"/g),
      asin: lastMatch(lookback, /asin:\s*"([^"]+)"/g),
    });
  }
  return products;
}

function extractComparisons(src) {
  const slugRe = /slug:\s*"([^"]*-vs-[^"]*)"/g;
  let m;
  const comparisons = [];
  while ((m = slugRe.exec(src)) !== null) {
    const slug = m[1];
    const pos = m.index;
    const lookback = src.substring(Math.max(0, pos - 4000), pos);
    comparisons.push({
      slug,
      title: lastMatch(lookback, /title:\s*"([^"]+)"/g),
      subtitle: lastMatch(lookback, /subtitle:\s*"([^"]+)"/g),
      category: lastMatch(lookback, /category:\s*"([^"]+)"/g),
      categorySlug: lastMatch(lookback, /categorySlug:\s*"([^"]+)"/g),
      publishDate: lastMatch(lookback, /publishDate:\s*"([^"]+)"/g),
      verdict: lastMatch(lookback, /verdict:\s*"([^"]+)"/g),
    });
  }
  return comparisons;
}

function extractHairTypes(src) {
  // Hair type structure: id: "xxx", slug: "xxx" come BEFORE metaTitle/metaDescription
  // So we find each id+slug pair and look FORWARD for the meta fields
  const blockRe = /id:\s*"([^"]+)",\s*\n\s*slug:\s*"([^"]+)"/g;
  let m;
  const types = [];
  while ((m = blockRe.exec(src)) !== null) {
    const id = m[1];
    const slug = m[2];
    const pos = m.index;
    // Look forward 2500 chars for metaTitle and metaDescription
    const lookfwd = src.substring(pos, pos + 2500);
    const titleM = lookfwd.match(/metaTitle:\s*"([^"]+)"/);
    const descM = lookfwd.match(/metaDescription:\s*\n?\s*"([^"]+)"/);
    const nameM = lookfwd.match(/name:\s*"([^"]+)"/);
    if (titleM && descM) {
      types.push({
        id,
        slug,
        name: nameM ? nameM[1] : id,
        metaTitle: titleM[1],
        metaDescription: descM[1],
      });
    }
  }
  return types;
}

const products = routeData.allProducts;
const comparisons = routeData.comparisons;
const hairTypes = extractHairTypes(hairTypesSource);

console.log(`📦 Loaded: ${products.length} products, ${comparisons.length} comparisons, ${hairTypes.length} hair types`);

// ─── Category metadata ────────────────────────────────────────────────────────
const categories = [
  {
    slug: "shampoo-conditioner",
    name: "Shampoo & Conditioner",
    description: "Research-based reviews of shampoos and conditioners for every hair type, built from published specs and ingredient information.",
  },
  {
    slug: "hair-masks",
    name: "Hair Masks & Treatments",
    description: "Deep conditioning treatments and repair masks reviewed by our editorial team. Find the best hair mask for your hair type and concern.",
  },
  {
    slug: "serums-oils",
    name: "Serums & Oils",
    description: "Research-based reviews of finishing serums, treatment oils, and anti-frizz elixirs, compared using published specs and ingredient information.",
  },
  {
    slug: "hair-dryers",
    name: "Hair Dryers",
    description: "From budget-friendly to professional-grade, we review blow dryers based on their published specifications and product details.",
  },
  {
    slug: "flat-irons",
    name: "Flat Irons & Straighteners",
    description: "Research-based reviews of flat irons and hair straighteners across every price point, built from published specs and product details.",
  },
  {
    slug: "curling-irons",
    name: "Curling Irons & Wands",
    description: "Curling irons, wands, and rotating barrels reviewed and compared using published specs and product details for curl types and hair textures.",
  },
];

// ─── JSON-LD schema builders ──────────────────────────────────────────────────

function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: BASE_URL,
    logo: { "@type": "ImageObject", url: OG_IMAGE },
  };
}

function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: BASE_URL,
    description: "Research-based hair product reviews and comparisons for women",
    potentialAction: {
      "@type": "SearchAction",
      target: `${BASE_URL}/reviews?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

function breadcrumbSchema(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${BASE_URL}${item.url}`,
    })),
  };
}

function productWithReviewSchema(product) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription,
    brand: { "@type": "Brand", name: product.brand },
    review: {
      "@type": "Review",
      author: {
        "@type": "Organization",
        name: "SilkierStrands Editorial Team",
        url: `${BASE_URL}/about`,
      },
      publisher: { "@type": "Organization", name: SITE_NAME, url: BASE_URL },
      datePublished: product.publishDate,
      reviewBody: product.shortDescription,
    },
  };
  const image = renderableProductImage(product);
  if (image) schema.image = image;
  if (product.priceFresh && product.asin) {
    schema.offers = {
      "@type": "Offer",
      availability: "https://schema.org/InStock",
      url: `https://www.amazon.com/dp/${product.asin}?tag=silkierstrands-20`,
      seller: { "@type": "Organization", name: "Amazon" },
    };
  }
  return schema;
}

function articleSchema(comparison) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: comparison.title,
    description: comparison.subtitle,
    author: {
      "@type": "Organization",
      name: "SilkierStrands Editorial Team",
      url: `${BASE_URL}/about`,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: BASE_URL,
      logo: { "@type": "ImageObject", url: OG_IMAGE },
    },
    datePublished: comparison.publishDate,
    dateModified: comparison.publishDate,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${BASE_URL}/comparison/${comparison.slug}`,
    },
  };
}

function itemListSchema(items, listName, listUrl) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: listName,
    url: `${BASE_URL}${listUrl}`,
    numberOfItems: items.length,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name || item.title,
      url: `${BASE_URL}${item.slug.includes("-vs-") ? "/comparison/" : "/review/"}${item.slug}`,
    })),
  };
}

// ─── HTML injection ───────────────────────────────────────────────────────────

function esc(str) {
  return (str || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function trunc(str, max) {
  const clean = String(str || "")
    .replace(/\s+/g, " ")
    .replace(/\s*\|\s*(?:…|\.\.\.)?\s*$/, "")
    .replace(/(?:…|\.\.\.)\s*$/, "")
    .trim();
  if (clean.length <= max) return clean;
  const bounded = clean.slice(0, max + 1);
  const sentenceEnd = Math.max(
    bounded.lastIndexOf(". "),
    bounded.lastIndexOf("! "),
    bounded.lastIndexOf("? ")
  );
  const candidate = sentenceEnd >= Math.floor(max * 0.72)
    ? bounded.slice(0, sentenceEnd + 1)
    : bounded.slice(0, max + 1).replace(/\s+\S*$/, "");
  return candidate
    .replace(/\s*[|:–—-]+\s*$/, "")
    .replace(/(?:…|\.\.\.)\s*$/, "")
    .trim();
}

function compactProductLabel(product, detailWords) {
  const brand = String(product.brand || "").trim();
  const name = String(product.name || "").trim();
  const remainder = brand && name.toLowerCase().startsWith(brand.toLowerCase())
    ? name.slice(brand.length).trim()
    : name;
  const details = remainder.split(/\s+/).filter(Boolean).slice(0, detailWords).join(" ");
  return [brand, details].filter(Boolean).join(" ").trim() || name;
}

function comparisonMetaTitle(product1, product2, category) {
  for (const detailWords of [3, 2, 1]) {
    const base = `${compactProductLabel(product1, detailWords)} vs ${compactProductLabel(product2, detailWords)}`;
    const withCategory = category ? `${base}: ${category}` : base;
    if (withCategory.length <= 60) return withCategory;
    if (base.length <= 60) return base;
  }
  return trunc(`${product1.brand || product1.name} vs ${product2.brand || product2.name}`, 60);
}

function buildHtml({ title, description, canonical, ogType, ogImage, schemas, bodyHtml }) {
  let html = indexHtml;

  // Replace <title>
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);

  // Replace meta description
  html = html.replace(
    /<meta name="description" content="[^"]*"/,
    `<meta name="description" content="${esc(description)}"`
  );

  // Replace canonical
  html = html.replace(
    /<link rel="canonical" href="[^"]*"/,
    `<link rel="canonical" href="${canonical}"`
  );

  // Replace og:url
  html = html.replace(
    /<meta property="og:url" content="[^"]*"/,
    `<meta property="og:url" content="${canonical}"`
  );

  // Replace og:title
  html = html.replace(
    /<meta property="og:title" content="[^"]*"/,
    `<meta property="og:title" content="${esc(title)}"`
  );

  // Replace og:description
  html = html.replace(
    /<meta property="og:description" content="[^"]*"/,
    `<meta property="og:description" content="${esc(description)}"`
  );

  // Replace og:type
  html = html.replace(
    /<meta property="og:type" content="[^"]*"/,
    `<meta property="og:type" content="${ogType || "website"}"`
  );

  // Replace og:image
  if (ogImage) {
    html = html.replace(
      /<meta property="og:image" content="[^"]*"/,
      `<meta property="og:image" content="${ogImage}"`
    );
  }

  // Replace twitter:title
  html = html.replace(
    /<meta name="twitter:title" content="[^"]*"/,
    `<meta name="twitter:title" content="${esc(title)}"`
  );

  // Replace twitter:description
  html = html.replace(
    /<meta name="twitter:description" content="[^"]*"/,
    `<meta name="twitter:description" content="${esc(description)}"`
  );

  // Replace twitter:image
  if (ogImage) {
    html = html.replace(
      /<meta name="twitter:image" content="[^"]*"/,
      `<meta name="twitter:image" content="${ogImage}"`
    );
  }

  // Remove existing JSON-LD scripts from the shell (we inject fresh ones per page)
  html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "");

  // Build and inject JSON-LD block before </head>
  const schemaBlock = schemas
    .map((s) => `<script type="application/ld+json">\n${JSON.stringify(s, null, 2)}\n</script>`)
    .join("\n");
  html = html.replace("</head>", `${schemaBlock}\n</head>`);

  const completeBody = bodyHtml || rootMarkup(new URL(canonical).pathname);
  const rendered = html.replace(/<div id="root"><\/div>/, completeBody);
  if (rendered === html) throw new Error(`Could not inject body HTML for ${canonical}`);
  return rendered;
}

// ─── Write helper ─────────────────────────────────────────────────────────────
function writeRoute(urlPath, html) {
  if (urlPath === "/") {
    writeFileSync(resolve(DIST, "index.html"), html, "utf-8");
    return;
  }
  const relativePath = urlPath.replace(/^\//, "");
  const outputPath = resolve(DIST, `${relativePath}.html`);
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, html, "utf-8");
}

let count = 0;

// ─── 1. Homepage ─────────────────────────────────────────────────────────────
{
  const title = "SilkierStrands — Research-Based Hair Product Reviews";
  const description = "Research-based hair product reviews and head-to-head comparisons of shampoos, conditioners, hair masks, serums, and styling tools for women.";
  writeRoute("/", buildHtml({
    title,
    description,
    canonical: `${BASE_URL}/`,
    ogType: "website",
    ogImage: OG_IMAGE,
    schemas: [organizationSchema(), websiteSchema()],
    bodyStub: true,
  }));
  count++;
}

// ─── 2. /reviews ─────────────────────────────────────────────────────────────
{
  const title = "All Hair Product Reviews | SilkierStrands";
  const description = "Browse all research-based hair product reviews across shampoos, conditioners, hair masks, serums, hair dryers, flat irons, and curling irons. Filter by price and hair type.";
  writeRoute("/reviews", buildHtml({
    title,
    description,
    canonical: `${BASE_URL}/reviews`,
    ogType: "website",
    ogImage: OG_IMAGE,
    schemas: [
      organizationSchema(),
      breadcrumbSchema([{ name: "Home", url: "/" }, { name: "All Reviews", url: "/reviews" }]),
      itemListSchema(products.slice(0, 20), "Hair Product Reviews", "/reviews"),
    ],
    bodyStub: true,
  }));
  count++;
}

// ─── 3. /comparisons ─────────────────────────────────────────────────────────
{
  const title = "Hair Product Comparisons | SilkierStrands";
  const description = "Research-based head-to-head comparisons of hair products and styling tools, built from published specs and ingredient information.";
  writeRoute("/comparisons", buildHtml({
    title,
    description,
    canonical: `${BASE_URL}/comparisons`,
    ogType: "website",
    ogImage: OG_IMAGE,
    schemas: [
      organizationSchema(),
      breadcrumbSchema([{ name: "Home", url: "/" }, { name: "Comparisons", url: "/comparisons" }]),
      itemListSchema(comparisons.slice(0, 20), "Hair Product Comparisons", "/comparisons"),
    ],
    bodyStub: true,
  }));
  count++;
}

// ─── 4. /about ───────────────────────────────────────────────────────────────
{
  const title = "About SilkierStrands | Research-Based Hair Reviews";
  const description = "SilkierStrands publishes research-based, unbiased hair product reviews for women. Learn about our research methodology using published specs and ingredient information.";
  writeRoute("/about", buildHtml({
    title,
    description,
    canonical: `${BASE_URL}/about`,
    ogType: "website",
    ogImage: OG_IMAGE,
    schemas: [
      organizationSchema(),
      breadcrumbSchema([{ name: "Home", url: "/" }, { name: "About", url: "/about" }]),
    ],
    bodyStub: true,
  }));
  count++;
}

// ─── 5. /hair-quiz ───────────────────────────────────────────────────────────
{
  const title = "Hair Type Quiz — Find Your Perfect Products";
  const description = "Take our 2-minute hair type quiz to get personalized hair product recommendations for your exact hair type, concerns, and goals.";
  writeRoute("/hair-quiz", buildHtml({
    title,
    description,
    canonical: `${BASE_URL}/hair-quiz`,
    ogType: "website",
    ogImage: OG_IMAGE,
    schemas: [
      organizationSchema(),
      breadcrumbSchema([{ name: "Home", url: "/" }, { name: "Hair Quiz", url: "/hair-quiz" }]),
    ],
    bodyStub: true,
  }));
  count++;
}

// ─── 6. /how-we-test ────────────────────────────────────────────────────────
{
  const title = "How We Research Hair Products | SilkierStrands";
  const description = "How SilkierStrands researches hair products using published specs and ingredient information. Research-based reviews, not hands-on testing.";
  writeRoute("/how-we-test", buildHtml({
    title,
    description,
    canonical: `${BASE_URL}/how-we-test`,
    ogType: "website",
    ogImage: OG_IMAGE,
    schemas: [
      organizationSchema(),
      breadcrumbSchema([{ name: "Home", url: "/" }, { name: "How We Research", url: "/how-we-test" }]),
    ],
    bodyStub: true,
  }));
  count++;
}
// --- /privacy ----------------------------------------------------------------
{
  writeRoute("/privacy", buildHtml({
    title: "Privacy Policy | SilkierStrands",
    description: "What SilkierStrands.com does with information: email signup, analytics, browser storage and affiliate links.",
    canonical: `${BASE_URL}/privacy`,
    ogType: "website",
    ogImage: OG_IMAGE,
    schemas: [
      organizationSchema(),
      breadcrumbSchema([{ name: "Home", url: "/" }, { name: "Privacy Policy", url: "/privacy" }]),
    ],
    bodyStub: true,
  }));
  count++;
}

// ─── 7. Category pages ───────────────────────────────────────────────────────
for (const cat of categories) {
  const title = trunc(`Best ${cat.name} Reviews 2026 | SilkierStrands`, 60);
  const description = trunc(cat.description, 155);
  const catProducts = products.filter((p) => p.categorySlug === cat.slug);
  writeRoute(`/category/${cat.slug}`, buildHtml({
    title,
    description,
    canonical: `${BASE_URL}/category/${cat.slug}`,
    ogType: "website",
    ogImage: OG_IMAGE,
    schemas: [
      organizationSchema(),
      breadcrumbSchema([
        { name: "Home", url: "/" },
        { name: "Reviews", url: "/reviews" },
        { name: cat.name, url: `/category/${cat.slug}` },
      ]),
      ...(catProducts.length > 0
        ? [itemListSchema(catProducts, `Best ${cat.name}`, `/category/${cat.slug}`)]
        : []),
    ],
    bodyStub: true,
  }));
  count++;
}

// ─── 7. Individual product review pages ──────────────────────────────────────
for (const product of products) {
  const rawTitle = `${product.name} Review — ${product.brand} | SilkierStrands`;
  const title = trunc(rawTitle, 60);
  const description = trunc(product.editorNote || product.shortDescription || product.fullReview, 155);
  writeRoute(`/review/${product.slug}`, buildHtml({
    title,
    description,
    canonical: `${BASE_URL}/review/${product.slug}`,
    ogType: "article",
    ogImage: renderableProductImage(product) || OG_IMAGE,
    schemas: [
      organizationSchema(),
      breadcrumbSchema([
        { name: "Home", url: "/" },
        { name: "Reviews", url: "/reviews" },
        { name: product.category, url: `/category/${product.categorySlug}` },
        { name: product.name, url: `/review/${product.slug}` },
      ]),
      productWithReviewSchema(product),
    ],
    bodyStub: true,
  }));
  count++;
}

// ─── 8. Comparison pages ─────────────────────────────────────────────────────
for (const comp of comparisons) {
  const product1 = products.find((product) => product.id === comp.product1Id);
  const product2 = products.find((product) => product.id === comp.product2Id);
  if (!product1 || !product2) throw new Error(`Unresolvable comparison products: ${comp.slug}`);
  const title = comparisonMetaTitle(product1, product2, comp.category);
  const description = trunc(comp.verdict || comp.subtitle || comp.summary, 155);
  writeRoute(`/comparison/${comp.slug}`, buildHtml({
    title,
    description,
    canonical: `${BASE_URL}/comparison/${comp.slug}`,
    ogType: "article",
    ogImage: OG_IMAGE,
    schemas: [
      organizationSchema(),
      breadcrumbSchema([
        { name: "Home", url: "/" },
        { name: "Comparisons", url: "/comparisons" },
        { name: comp.title, url: `/comparison/${comp.slug}` },
      ]),
      articleSchema(comp),
    ],
    bodyHtml: rootMarkup(`/comparison/${comp.slug}`),
  }));
  count++;
}

// ─── 9. Hair type pages ───────────────────────────────────────────────────────
for (const ht of hairTypes) {
  const title = trunc(ht.metaTitle, 60);
  const description = trunc(ht.metaDescription, 155);
  writeRoute(`/hair-type/${ht.slug}`, buildHtml({
    title,
    description,
    canonical: `${BASE_URL}/hair-type/${ht.slug}`,
    ogType: "website",
    ogImage: OG_IMAGE,
    schemas: [
      organizationSchema(),
      breadcrumbSchema([
        { name: "Home", url: "/" },
        { name: "Hair Types", url: "/reviews" },
        { name: ht.name, url: `/hair-type/${ht.slug}` },
      ]),
    ],
    bodyStub: true,
  }));
  count++;
}

console.log(`\n✅ Prerendered ${count} routes to ${DIST}`);
console.log(`   Products: ${products.length}`);
console.log(`   Comparisons: ${comparisons.length}`);
console.log(`   Hair types: ${hairTypes.length}`);
console.log(`   Categories: ${categories.length}`);
console.log(`   Static pages: 7 (incl. /how-we-test, /privacy)`);
