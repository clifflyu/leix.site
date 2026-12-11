#!/usr/bin/env node
/**
 * Small, dependency-free SEO regression check for the built site.
 * Run after `npm run build`:
 *   node scripts/audit-seo.mjs
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = resolve(__dirname, "../dist");
const SITE = "https://leix.site";
const errors = [];
const warnings = [];

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else if (entry.name.endsWith(".html")) files.push(full);
  }
  return files;
}

function attr(tag, name) {
  const match = tag.match(new RegExp(`${name}\\s*=\\s*"([^"]*)"`, "i"));
  return match ? match[1] : "";
}

function matchOne(html, regex) {
  const match = html.match(regex);
  if (!match) return "";
  return match[1] ?? match[0] ?? "";
}

function pageUrl(rel) {
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html")) return `/${rel.slice(0, -"index.html".length)}`;
  return `/${rel}`;
}

function resolveInternal(href) {
  const clean = href.split("#")[0].split("?")[0];
  if (!clean.startsWith("/")) return true;
  const path = clean.slice(1);
  const candidates = path.endsWith("/")
    ? [join(DIST, path, "index.html")]
    : [
        join(DIST, path),
        join(DIST, path, "index.html"),
        join(DIST, `${path}.html`),
      ];
  return candidates.some((candidate) => existsSync(candidate) && statSync(candidate).isFile());
}

if (!existsSync(DIST)) {
  console.error("dist/ not found. Run `npm run build` first.");
  process.exit(1);
}

const htmlFiles = walk(DIST);
const sitemapPath = join(DIST, "sitemap-0.xml");
const sitemapUrls = existsSync(sitemapPath)
  ? [...readFileSync(sitemapPath, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  : [];
const indexedPages = [];
const seenTitles = new Map();
const seenDescriptions = new Map();

for (const file of htmlFiles) {
  const rel = relative(DIST, file).replaceAll("\\", "/");
  if (/^(baidu_verify_|google[^/]*\.html$)/.test(rel) || rel.startsWith("baidu_verify_")) {
    console.log(`${rel.padEnd(52)} (verification file, skipped)`);
    continue;
  }
  const html = readFileSync(file, "utf8");
  const url = pageUrl(rel);
  const is404 = rel === "404.html";
  const title = matchOne(html, /<title>([\s\S]*?)<\/title>/);
  const description = attr(matchOne(html, /<meta name="description"[^>]*>/i), "content");
  const robots = attr(matchOne(html, /<meta name="robots"[^>]*>/i), "content");
  const canonical = attr(matchOne(html, /<link rel="canonical"[^>]*>/i), "href");
  const ogImage = attr(matchOne(html, /<meta property="og:image"[^>]*>/i), "content");
  const h1Count = (html.match(/<h1\b/gi) || []).length;
  const jsonLd = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];

  if (!title) errors.push(`${rel}: missing <title>`);
  if (!description) errors.push(`${rel}: missing meta description`);
  if (h1Count !== 1) errors.push(`${rel}: expected 1 <h1>, found ${h1Count}`);
  if (!is404 && !canonical) errors.push(`${rel}: missing canonical`);
  if (canonical && !canonical.startsWith(SITE)) errors.push(`${rel}: canonical is not on ${SITE}`);
  if (canonical && new URL(canonical).pathname !== url) {
    errors.push(`${rel}: canonical path ${new URL(canonical).pathname} != ${url}`);
  }
  if (!is404 && robots.includes("noindex")) errors.push(`${rel}: indexable page is noindex`);
  if (is404 && !robots.includes("noindex")) errors.push(`${rel}: 404 should be noindex`);
  if (!ogImage) errors.push(`${rel}: missing og:image`);
  if (ogImage && ogImage.startsWith(SITE)) {
    const imagePath = new URL(ogImage).pathname;
    if (!existsSync(join(DIST, imagePath))) errors.push(`${rel}: og:image ${imagePath} not found in dist`);
  }

  for (const block of jsonLd) {
    try {
      JSON.parse(block[1]);
    } catch (error) {
      errors.push(`${rel}: invalid JSON-LD (${error.message})`);
    }
  }

  for (const img of html.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\balt\s*=/i.test(img[0])) errors.push(`${rel}: <img> without alt`);
  }

  for (const link of html.matchAll(/<a\b[^>]*href="#([^"]+)"/gi)) {
    const id = link[1];
    if (!html.includes(`id="${id}"`)) errors.push(`${rel}: missing anchor #${id}`);
  }

  for (const link of html.matchAll(/<a\b[^>]*href="([^"]+)"/gi)) {
    const href = link[1];
    if (!href.startsWith("/") || href.startsWith("//")) continue;
    if (href.startsWith("/cdn-cgi/")) continue;
    if (!resolveInternal(href)) errors.push(`${rel}: broken internal link ${href}`);
  }

  if (title) {
    if (title.length > 70) warnings.push(`${rel}: title is ${title.length} chars (long)`);
    if (seenTitles.has(title)) warnings.push(`${rel}: duplicate title with ${seenTitles.get(title)}`);
    else seenTitles.set(title, rel);
  }
  if (description) {
    if (description.length < 40) warnings.push(`${rel}: meta description is short (${description.length})`);
    if (description.length > 180) warnings.push(`${rel}: meta description is long (${description.length})`);
    if (seenDescriptions.has(description)) {
      warnings.push(`${rel}: duplicate description with ${seenDescriptions.get(description)}`);
    } else {
      seenDescriptions.set(description, rel);
    }
  }

  if (!is404 && rel !== "rss.xml") indexedPages.push(url);

  console.log(`${rel.padEnd(52)} h1:${h1Count} canonical:${canonical ? "yes" : "no"} jsonld:${jsonLd.length}`);
}

if (sitemapUrls.length === 0) {
  errors.push("sitemap-0.xml missing or empty");
} else {
  for (const url of indexedPages) {
    if (!sitemapUrls.includes(`${SITE}${url}`)) errors.push(`sitemap: missing ${url}`);
  }
  for (const url of sitemapUrls) {
    const path = new URL(url).pathname;
    if (!indexedPages.includes(path)) errors.push(`sitemap: ${path} has no built page`);
  }
}

for (const warning of warnings) console.warn(`WARN  ${warning}`);
for (const error of errors) console.error(`ERROR ${error}`);

console.log(`\n${htmlFiles.length} HTML files, ${sitemapUrls.length} sitemap URLs, ${errors.length} errors, ${warnings.length} warnings`);
if (errors.length) process.exit(1);
