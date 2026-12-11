#!/usr/bin/env node
/**
 * Sync the public facts of the 国藩精听 site (learnen) into a small,
 * committed JSON snapshot used by leix.site at build time.
 *
 * Source of truth:
 *   ../learnen/series/<id>/series.json
 *   ../learnen/series/<id>/manifest.json
 *
 * The sibling checkout is only available locally. CI builds use the
 * committed snapshot, so a missing sibling directory is not an error.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const LEARNEN_DIR = resolve(__dirname, "../../learnen");
const OUT_FILE = resolve(__dirname, "../src/data/learnen.json");

const SHORT_NAMES = {
  "bbc-6min": "BBC 6 Minute English",
  englishpod: "EnglishPod 365",
  "sbs-learn-english": "SBS Learn English",
  cet4: "四级听力",
  cet6: "六级听力",
};

const GROUP_ORDER = ["英语节目", "考试听力"];
const SERIES_ORDER = ["bbc-6min", "englishpod", "sbs-learn-english", "cet4", "cet6"];

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function isoDate(value) {
  return new Date(value).toISOString().slice(0, 10);
}

function latestMtime(paths) {
  let latest = 0;
  for (const path of paths) {
    if (!existsSync(path)) continue;
    const stat = statSync(path);
    if (stat.isDirectory()) {
      for (const entry of readdirSync(path, { withFileTypes: true })) {
        if (entry.isFile()) latest = Math.max(latest, statSync(join(path, entry.name)).mtimeMs);
      }
    } else {
      latest = Math.max(latest, stat.mtimeMs);
    }
  }
  return latest || Date.now();
}

function sync() {
  if (!existsSync(LEARNEN_DIR)) {
    console.log(`[sync-learnen] ${LEARNEN_DIR} not found; keeping the committed snapshot.`);
    return;
  }

  const seriesRoot = join(LEARNEN_DIR, "series");
  const ids = readdirSync(seriesRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((id) => existsSync(join(seriesRoot, id, "series.json")))
    .filter((id) => {
      const config = readJson(join(seriesRoot, id, "series.json"));
      return config.publish !== false;
    })
    .sort((a, b) => {
      const ai = SERIES_ORDER.indexOf(a);
      const bi = SERIES_ORDER.indexOf(b);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi) || a.localeCompare(b);
    });

  const series = ids.map((id) => {
    const dir = join(seriesRoot, id);
    const config = readJson(join(dir, "series.json"));
    const manifestPath = join(dir, "manifest.json");
    const manifest = existsSync(manifestPath) ? readJson(manifestPath) : { episodes: [] };
    const episodes = Array.isArray(manifest.episodes) ? manifest.episodes.length : 0;
    const baseUrl = String(config.site?.base_url || "").replace(/\/$/, "");
    const isExam =
      config.site?.group === "考试听力" ||
      id.startsWith("cet") ||
      ["四级", "六级"].includes(config.accent);
    // The product stores "北美音"; the public UI (both sites) says "美音".
    const sourceAccent = config.accent || "";
    const accent = sourceAccent === "北美音" ? "美音" : sourceAccent;

    return {
      id,
      name: config.name || id,
      shortName: SHORT_NAMES[id] || config.name || id,
      accent,
      sourceAccent,
      group: isExam ? "考试听力" : "英语节目",
      episodes,
      description: config.description || "",
      subtitle: config.subtitle || "",
      url: `${baseUrl}/`,
      updatedAt: isoDate(latestMtime([
        join(dir, "series.json"),
        join(dir, "manifest.json"),
        join(dir, "translations"),
        join(dir, "overrides"),
      ])),
    };
  });

  const totalEpisodes = series.reduce((sum, item) => sum + item.episodes, 0);
  const podcastAccents = [...new Set(
    series.filter((item) => item.group === "英语节目").map((item) => item.accent).filter(Boolean),
  )];
  // Content date, not build time: only moves when the source data changes.
  const generatedAt = series.reduce(
    (latest, item) => (item.updatedAt > latest ? item.updatedAt : latest),
    "1970-01-01",
  );

  const data = {
    generatedAt,
    source: "learnen",
    totalEpisodes,
    seriesCount: series.length,
    podcastAccents,
    series,
  };

  writeFileSync(OUT_FILE, `${JSON.stringify(data, null, 2)}\n`, "utf8");

  console.log(
    `[sync-learnen] wrote ${OUT_FILE}: ${series.length} series, ${totalEpisodes} episodes`,
  );
  for (const item of series) {
    console.log(`  - ${item.id.padEnd(18)} ${String(item.episodes).padStart(4)}  ${item.accent}`);
  }
  console.log(`  accents: ${podcastAccents.join(" / ") || "none"}`);
  console.log(`  groups: ${GROUP_ORDER.join(" / ")}`);
}

sync();
