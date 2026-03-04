/**
 * Scraper for the ABTC investor relations site.
 * Target: https://investors.americanbatterytechnology.com
 * Sections: Press Releases (/press-releases/), Events & Presentations (/events-and-presentations/)
 *
 * Both sections are WordPress server-rendered.
 * Press releases paginate with /page/N/.
 * Events are in a single HTML table on one page.
 */

import { writeFile, mkdir } from "fs/promises";
import path from "path";
import * as cheerio from "cheerio";
import type { RawScrapedItem } from "../src/lib/types";

const INVESTOR_BASE = "https://investors.americanbatterytechnology.com";
const RAW_DIR = path.join(process.cwd(), "data", "raw");

async function fetchPage(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

/**
 * Scrape paginated press releases from investor site.
 * Same HTML structure as the main site — both use the same WordPress theme.
 */
async function scrapePressReleases(): Promise<RawScrapedItem[]> {
  const items: RawScrapedItem[] = [];
  let page = 1;

  while (true) {
    const url =
      page === 1
        ? `${INVESTOR_BASE}/press-releases`
        : `${INVESTOR_BASE}/press-releases/page/${page}/`;

    console.log(`[scrape-investors] Fetching press releases page ${page}: ${url}`);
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
          sourceSite: "investor",
          sourceSection: "Press Releases",
        });
      }
    });

    page++;
    if (page > 20) break;
  }

  return items;
}

/**
 * Scrape events & presentations from a single-page HTML table.
 *
 * HTML structure:
 *   <figure class="wp-block-table table events-table">
 *     <table>
 *       <thead><tr><th>Event Type</th><th>Event</th><th>Date</th></tr></thead>
 *       <tbody>
 *         <tr>
 *           <td>Conference</td>
 *           <td><a href="URL">Event Name</a></td>
 *           <td>3/12/2026</td>
 *         </tr>
 *       </tbody>
 *     </table>
 *   </figure>
 */
async function scrapeEvents(): Promise<RawScrapedItem[]> {
  const url = `${INVESTOR_BASE}/events-and-presentations`;
  console.log(`[scrape-investors] Fetching events: ${url}`);
  const html = await fetchPage(url);
  const $ = cheerio.load(html);

  const items: RawScrapedItem[] = [];
  const rows = $("figure.events-table table tbody tr");

  rows.each((_, row) => {
    const cells = $(row).find("td");
    if (cells.length < 3) return;

    const eventType = $(cells[0]).text().trim();
    const eventCell = $(cells[1]);
    const dateText = $(cells[2]).text().trim();

    const titleLink = eventCell.find("a").first();
    const title = eventCell.text().trim().replace(/\s+/g, " ");
    const href = titleLink.attr("href") ?? "";

    const eventUrl =
      href || `${INVESTOR_BASE}/events-and-presentations#${encodeURIComponent(title)}`;

    if (title) {
      items.push({
        title,
        url: eventUrl,
        date: normalizeEventDate(dateText),
        sourceSite: "investor",
        sourceSection: "Events & Presentations",
        rawTagCandidates: [eventType],
      });
    }
  });

  return items;
}

/**
 * Event dates can be ranges like "2/22/2026 – 2/25/2026" or have
 * trailing times like "12/12/2023 1:30pm PT". Extract the first date.
 */
function normalizeEventDate(raw: string): string {
  const cleaned = raw.replace(/\u2013|\u2014/g, "-");
  const match = cleaned.match(/(\d{1,2}\/\d{1,2}\/\d{4})/);
  return match ? match[1] : raw;
}

async function main(): Promise<void> {
  await mkdir(RAW_DIR, { recursive: true });

  const pressReleases = await scrapePressReleases();
  console.log(`[scrape-investors] Collected ${pressReleases.length} press releases`);

  const events = await scrapeEvents();
  console.log(`[scrape-investors] Collected ${events.length} events`);

  const all = [...pressReleases, ...events];
  const outPath = path.join(RAW_DIR, "investor-raw.json");
  await writeFile(outPath, JSON.stringify(all, null, 2));
  console.log(`[scrape-investors] Wrote ${all.length} items to ${outPath}`);
}

main().catch(console.error);
