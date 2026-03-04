/**
 * Scraper for the ABTC main news site.
 * Target: https://americanbatterytechnology.com
 * Sections: Press Releases (/press-releases/), ABTC in the News (/in-the-news/)
 *
 * Both sections are WordPress server-rendered and paginate with /page/N/.
 */

import { writeFile, mkdir } from "fs/promises";
import path from "path";
import * as cheerio from "cheerio";
import type { RawScrapedItem } from "../src/lib/types";

const NEWS_BASE = "https://americanbatterytechnology.com";
const RAW_DIR = path.join(process.cwd(), "data", "raw");

async function fetchPage(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

/**
 * Scrape paginated press releases.
 *
 * HTML structure per item:
 *   <article class="blog-post press-release ...">
 *     <a href="URL" class="blog-post-link press-release-link">
 *       <div class="press-release-post-date">MM/DD/YYYY</div>
 *       <h3 class="blog-post-title press-release-title mb-0">Title</h3>
 *     </a>
 *   </article>
 */
async function scrapePressReleases(): Promise<RawScrapedItem[]> {
  const items: RawScrapedItem[] = [];
  let page = 1;

  while (true) {
    const url =
      page === 1
        ? `${NEWS_BASE}/press-releases/`
        : `${NEWS_BASE}/press-releases/page/${page}/`;

    console.log(`[scrape-news] Fetching press releases page ${page}: ${url}`);
    const html = await fetchPage(url);
    const $ = cheerio.load(html);

    const articles = $("article.press-release");
    if (articles.length === 0) break;

    articles.each((_, el) => {
      const link = $(el).find("a.press-release-link");
      const href = link.attr("href") ?? "";
      const title = link.find("h3.press-release-title").text().trim();
      const dateText = link.find(".press-release-post-date").text().trim();

      if (title && href) {
        items.push({
          title,
          url: href,
          date: dateText,
          sourceSite: "news",
          sourceSection: "Press Releases",
        });
      }
    });

    page++;
    if (page > 20) break; // safety limit
  }

  return items;
}

/**
 * Scrape paginated "ABTC in the News" articles.
 *
 * HTML structure per item:
 *   <a href="URL" class="blog-post blog-post-external ...">
 *     <span class="blog-post-date">MM/DD/YYYY</span>
 *     <h3 class="blog-post-title">Title</h3>
 *   </a>
 */
async function scrapeInTheNews(): Promise<RawScrapedItem[]> {
  const items: RawScrapedItem[] = [];
  let page = 1;

  while (true) {
    const url =
      page === 1
        ? `${NEWS_BASE}/in-the-news/`
        : `${NEWS_BASE}/in-the-news/page/${page}/`;

    console.log(`[scrape-news] Fetching in-the-news page ${page}: ${url}`);

    let html: string;
    try {
      html = await fetchPage(url);
    } catch {
      break; // 404 = no more pages
    }

    const $ = cheerio.load(html);
    const posts = $("a.blog-post-external");
    if (posts.length === 0) break;

    posts.each((_, el) => {
      const href = $(el).attr("href") ?? "";
      const title = $(el).find("h3.blog-post-title").text().trim();
      const dateText = $(el).find(".blog-post-date").text().trim();

      if (title && href) {
        items.push({
          title,
          url: href,
          date: dateText,
          sourceSite: "news",
          sourceSection: "ABTC in the News",
        });
      }
    });

    page++;
    if (page > 20) break;
  }

  return items;
}

async function main(): Promise<void> {
  await mkdir(RAW_DIR, { recursive: true });

  const pressReleases = await scrapePressReleases();
  console.log(`[scrape-news] Collected ${pressReleases.length} press releases`);

  const inTheNews = await scrapeInTheNews();
  console.log(`[scrape-news] Collected ${inTheNews.length} in-the-news articles`);

  const all = [...pressReleases, ...inTheNews];
  const outPath = path.join(RAW_DIR, "news-raw.json");
  await writeFile(outPath, JSON.stringify(all, null, 2));
  console.log(`[scrape-news] Wrote ${all.length} items to ${outPath}`);
}

main().catch(console.error);
