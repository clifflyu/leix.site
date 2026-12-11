#!/usr/bin/env node
/**
 * Local visual QA helper. Requires a running preview server:
 *   npm run preview -- --host 127.0.0.1 --port 4321
 *   node scripts/screenshots.mjs
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL || "http://127.0.0.1:4321";
const CHROME =
  process.env.CHROME_PATH ||
  "C:/Program Files/Google/Chrome/Application/chrome.exe";

const shots = [
  { name: "home-desktop", path: "/", width: 1440, height: 1000 },
  { name: "home-mobile", path: "/", width: 390, height: 844 },
  { name: "project-desktop", path: "/projects/guofan-english/", width: 1440, height: 1000 },
  { name: "article-desktop", path: "/writing/programmer-ielts-8/", width: 1440, height: 1000 },
  { name: "writing-desktop", path: "/writing/", width: 1440, height: 1000 },
  { name: "guides-desktop", path: "/guides/", width: 1440, height: 1000 },
  { name: "guide-mobile", path: "/guides/english-listening/", width: 390, height: 844 },
  { name: "about-mobile", path: "/about/", width: 390, height: 844 },
  { name: "home-dark", path: "/", width: 1440, height: 1000, colorScheme: "dark" },
  { name: "article-mobile", path: "/writing/programmer-ielts-8/", width: 390, height: 844 },
];

mkdirSync(".shots", { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, headless: true });

for (const shot of shots) {
  const context = await browser.newContext({
    viewport: { width: shot.width, height: shot.height },
    deviceScaleFactor: 1,
    colorScheme: shot.colorScheme || "light",
  });
  const page = await context.newPage();
  await page.goto(`${BASE}${shot.path}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `.shots/${shot.name}.png`, fullPage: true });
  console.log(`[shot] ${shot.name}`);
  await context.close();
}

await browser.close();
