/**
 * Normalization script — merges raw scraped data from both sources
 * into a single `data/articles.json` cache file.
 *
 * Steps:
 * 1. Read raw JSON files from data/raw/
 * 2. Deduplicate items that appear on both sites (URL match)
 * 3. Generate stable IDs (hash of canonical URL)
 * 4. Map source sections to source categories
 * 5. Classify into content categories
 * 6. Sort newest-first
 * 7. Write to data/articles.json
 */

import { writeFile, readFile, mkdir } from "fs/promises";
import path from "path";
import { createHash } from "crypto";
import type { Article, RawScrapedItem } from "../src/lib/types";
import { mapSourceCategory } from "../src/lib/taxonomy";
import { classify } from "../src/lib/classify";

const DATA_DIR = path.join(process.cwd(), "data");
const RAW_DIR = path.join(DATA_DIR, "raw");
const OUTPUT_PATH = path.join(DATA_DIR, "articles.json");

function generateId(url: string): string {
  return createHash("sha256").update(url).digest("hex").slice(0, 12);
}

/**
 * Parse dates in MM/DD/YYYY or M/D/YYYY format to ISO 8601.
 * Falls back to Date constructor for other formats.
 */
function parseDate(raw: string): string {
  const match = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (match) {
    const [, month, day, year] = match;
    return new Date(
      Number(year),
      Number(month) - 1,
      Number(day),
    ).toISOString();
  }
  const parsed = new Date(raw);
  return isNaN(parsed.getTime()) ? new Date(0).toISOString() : parsed.toISOString();
}

function normalizeUrl(url: string): string {
  return url.replace(/\/+$/, "").toLowerCase();
}

function normalizeItem(raw: RawScrapedItem): Article {
  return {
    id: generateId(normalizeUrl(raw.url)),
    title: raw.title,
    url: raw.url,
    sourceSite: raw.sourceSite,
    sourceSection: raw.sourceSection,
    publishedAt: parseDate(raw.date),
    summary: raw.summary ?? "",
    sourceCategory: mapSourceCategory(raw.sourceSection),
    contentCategories: classify(raw),
    rawTagCandidates: raw.rawTagCandidates,
  };
}

async function loadRawFile(filename: string): Promise<RawScrapedItem[]> {
  try {
    const raw = await readFile(path.join(RAW_DIR, filename), "utf-8");
    return JSON.parse(raw);
  } catch {
    console.warn(`[normalize] Could not read ${filename}, skipping`);
    return [];
  }
}

async function normalize(): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });

  const newsRaw = await loadRawFile("news-raw.json");
  const investorRaw = await loadRawFile("investor-raw.json");

  console.log(`[normalize] Loaded ${newsRaw.length} news items, ${investorRaw.length} investor items`);

  // Deduplicate: prefer the news site version when URLs match
  const seen = new Set<string>();
  const deduped: RawScrapedItem[] = [];

  for (const item of newsRaw) {
    const key = normalizeUrl(item.url);
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(item);
    }
  }

  for (const item of investorRaw) {
    const key = normalizeUrl(item.url);
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(item);
    }
  }

  const duplicatesRemoved = newsRaw.length + investorRaw.length - deduped.length;
  console.log(`[normalize] Deduplicated: removed ${duplicatesRemoved} duplicates, ${deduped.length} unique items`);

  const articles = deduped.map(normalizeItem);
  articles.sort(
    (a, b) =>
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  );

  await writeFile(OUTPUT_PATH, JSON.stringify(articles, null, 2));
  console.log(`[normalize] Wrote ${articles.length} articles to ${OUTPUT_PATH}`);

  // Print summary by category
  const bySrc: Record<string, number> = {};
  const byCat: Record<string, number> = {};
  for (const a of articles) {
    bySrc[a.sourceCategory] = (bySrc[a.sourceCategory] ?? 0) + 1;
    for (const c of a.contentCategories) {
      byCat[c] = (byCat[c] ?? 0) + 1;
    }
  }
  console.log("\n[normalize] Source category breakdown:");
  for (const [cat, count] of Object.entries(bySrc).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${cat}: ${count}`);
  }
  console.log("\n[normalize] Content category breakdown:");
  for (const [cat, count] of Object.entries(byCat).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${cat}: ${count}`);
  }
}

normalize().catch(console.error);
