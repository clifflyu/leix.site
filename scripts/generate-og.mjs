#!/usr/bin/env node
/**
 * Generate the site's social cards and app icons. Run `npm run og` after
 * changing the visual system or page titles. Outputs are committed, so the
 * build itself never needs image processing.
 */
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const OUT_DIR = join(ROOT, "public", "og");
const GF_MARK = join(ROOT, "public", "brand", "gf-mark.png");
const learnen = JSON.parse(readFileSync(join(ROOT, "src", "data", "learnen.json"), "utf8"));
const { guides } = await import("../src/data/guides.js");
const stats = `${learnen.totalEpisodes} 集英语听力档案 · ${learnen.seriesCount} 个栏目`;

const NAVY = "#0B2340";
const NAVY_2 = "#123A5E";
const CREAM = "#F8F2E5";
const GOLD = "#E8C87A";
const GOLD_2 = "#D9B36C";
const MUTED = "rgba(248,242,229,0.66)";

const escapeXml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function splitLongSegment(text, maxChars) {
  const chunks = [];
  let rest = text;
  while (rest.length > maxChars) {
    const window = rest.slice(0, maxChars + 1);
    const candidates = [" ", "，", "。", "：", "、", "；", "！", "？", ",", ":", ";", "!", "?"];
    let cut = maxChars;
    for (const mark of candidates) {
      const index = window.lastIndexOf(mark);
      if (index >= Math.floor(maxChars * 0.55) && index + 1 > cut - 4) cut = index + 1;
    }
    chunks.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

function wrapText(text, maxChars) {
  const raw = String(text);
  const segments = raw.match(/[^，。：、；！？,.:;!?]+[，。：、；！？,.:;!?]?/g) || [raw];
  const lines = [];
  let line = "";
  for (const segment of segments) {
    const candidate = line + segment;
    if (candidate.length <= maxChars) {
      line = candidate;
      continue;
    }
    if (line.trim()) lines.push(line.trim());
    line = "";
    if (segment.length > maxChars) {
      const chunks = splitLongSegment(segment, maxChars);
      for (const chunk of chunks.slice(0, -1)) lines.push(chunk);
      line = chunks.at(-1) || "";
    } else {
      line = segment;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines.slice(0, 3);
}

function titleSize(title) {
  if (title.length <= 12) return 78;
  if (title.length <= 20) return 68;
  if (title.length <= 30) return 58;
  return 50;
}

function cardSvg({ kicker, title, subtitle, hasMark = false, category = "", lines: fixedLines, size: fixedSize }) {
  const size = fixedSize || titleSize(title);
  const maxChars = size >= 68 ? 15 : size >= 58 ? 17 : 19;
  const lines = fixedLines || wrapText(title, maxChars);
  const lineHeight = Math.round(size * 1.22);
  const kickerY = hasMark ? 224 : 104;
  const titleY = hasMark ? 318 : 232;
  const subtitleY = titleY + lines.length * lineHeight + 26;
  const accentY = titleY - size * 0.86;
  const accentHeight = lines.length * lineHeight + 8;

  const titleTspans = lines
    .map((line, index) => `<tspan x="108" dy="${index === 0 ? 0 : lineHeight}">${escapeXml(line)}</tspan>`)
    .join("");

  return `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${NAVY}"/>
      <stop offset="100%" stop-color="${NAVY_2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="88%" cy="0%" r="72%">
      <stop offset="0%" stop-color="${GOLD_2}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${GOLD_2}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <rect x="32" y="32" width="1136" height="566" rx="24" fill="none" stroke="${CREAM}" stroke-opacity="0.12"/>
  <rect x="80" y="${Math.round(accentY)}" width="4" height="${Math.round(accentHeight)}" rx="2" fill="${GOLD_2}"/>
  <circle cx="92" cy="${kickerY - 8}" r="5" fill="${GOLD}"/>
  <text x="108" y="${kickerY}" font-family="Microsoft YaHei, sans-serif" font-size="22" font-weight="600" letter-spacing="3" fill="${GOLD}">${escapeXml(kicker)}</text>
  <text x="108" y="${titleY}" font-family="SimSun, Songti SC, Noto Serif CJK SC, serif" font-size="${size}" font-weight="600" fill="${CREAM}">${titleTspans}</text>
  <text x="108" y="${subtitleY}" font-family="Microsoft YaHei, sans-serif" font-size="25" fill="${MUTED}">${escapeXml(subtitle)}</text>
  ${category ? `<text x="108" y="556" font-family="Microsoft YaHei, sans-serif" font-size="20" letter-spacing="2" fill="${GOLD_2}">${escapeXml(category)}</text>` : ""}
  <text x="1120" y="556" text-anchor="end" font-family="Microsoft YaHei, sans-serif" font-size="20" letter-spacing="3" fill="${MUTED}">leix.site</text>
</svg>`;
}

const cards = [
  {
    file: "home.png",
    kicker: "LEIX / 国藩精听作者",
    title: "我用工程思维学英语，也把学习过程做成产品。",
    subtitle: `${stats} · 网页 + 小程序`,
    category: "工程化英语 / 独立开发",
    lines: ["我用工程思维学英语，", "也把学习过程做成产品。"],
    size: 66,
  },
  {
    file: "project.png",
    kicker: "PROJECT / 国藩精听",
    title: "国藩精听",
    subtitle: `${stats} · 逐句中英对照`,
    hasMark: true,
    category: "learnen.leix.site",
  },
  {
    file: "about.png",
    kicker: "ABOUT / LEIX",
    title: "程序员，雅思 8 分，国藩精听作者。",
    subtitle: "用工程思维学英语，也把学习过程做成产品。",
    category: "Leix",
  },
  {
    file: "writing.png",
    kicker: "WRITING / LEIX",
    title: "把方法写下来，把过程留下来。",
    subtitle: "工程化英语学习 · 独立开发 · 长期项目",
    category: "全部文章",
  },
  {
    file: "programmer-ielts-8.png",
    kicker: "工程化英语",
    title: "一个程序员的雅思 8 分复盘：哪些方法真的有用",
    subtitle: "Leix · 2026.12 · 9 min read",
    category: "写作",
  },
  {
    file: "english-listening-data-pipeline.png",
    kicker: "构建日志",
    title: "把英语听力做成一条数据管道",
    subtitle: "Leix · 2026.12 · 12 min read",
    category: "写作",
  },
  {
    file: "guofan-english-build-log.png",
    kicker: "项目复盘",
    title: "从 0 到 985 集：国藩精听构建日志",
    subtitle: "Leix · 2026.12 · 10 min read",
    category: "写作",
  },
];

const guideCards = [
  {
    file: "guides.png",
    kicker: "GUIDES / 精听指南",
    title: "把精听拆成可以执行的步骤。",
    subtitle: `${guides.length} 篇指南 · 方法 / 节目 / 考试`,
    category: "leix.site/guides",
    lines: ["把精听拆成", "可以执行的步骤。"],
    size: 68,
  },
  ...guides.map((guide) => ({
    file: `guides/${guide.slug}.png`,
    kicker: `${guide.category} / 精听指南`,
    title: guide.title,
    subtitle: `${guide.level} · ${guide.readingTime} · leix.site`,
    category: "精听指南",
  })),
];

function iconSvg(size) {
  const rx = Math.round(size * 0.22);
  const scale = size / 64;
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
  <rect width="64" height="64" rx="${(rx / scale).toFixed(2)}" fill="${NAVY}"/>
  <path d="M15.75 50.0V20.0H19.5V46.875H43.25V50.0Z" fill="${CREAM}"/>
  <circle cx="48" cy="45.5" r="4.2" fill="${GOLD_2}"/>
</svg>`;
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });

  for (const card of [...cards, ...guideCards]) {
    const svg = cardSvg(card);
    let image = sharp(Buffer.from(svg));
    if (card.hasMark) {
      const mark = await sharp(GF_MARK).resize({ height: 84 }).toBuffer();
      image = sharp(await image.png().toBuffer()).composite([{ input: mark, left: 80, top: 64 }]);
    }
    const output = join(OUT_DIR, card.file);
    mkdirSync(dirname(output), { recursive: true });
    await image.png({ compressionLevel: 9, effort: 10 }).toFile(output);
    console.log(`[og] ${card.file}`);
  }

  copyFileSync(join(OUT_DIR, "home.png"), join(ROOT, "public", "og.png"));

  await sharp(Buffer.from(iconSvg(512))).png({ compressionLevel: 9 }).toFile(join(ROOT, "public", "brand", "leix-logo-512.png"));
  await sharp(Buffer.from(iconSvg(180))).png({ compressionLevel: 9 }).toFile(join(ROOT, "public", "apple-touch-icon.png"));
  console.log("[og] apple-touch-icon.png, brand/leix-logo-512.png");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
