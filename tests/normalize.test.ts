import { describe, it, expect } from "vitest";
import { readFile } from "fs/promises";
import path from "path";
import type { Article } from "@/lib/types";

const ARTICLES_PATH = path.join(process.cwd(), "data", "articles.json");

let articles: Article[];

async function loadArticles(): Promise<Article[]> {
  if (!articles) {
    const raw = await readFile(ARTICLES_PATH, "utf-8");
    articles = JSON.parse(raw);
  }
  return articles;
}

describe("normalized articles.json", () => {
  it("contains a meaningful number of articles", async () => {
    const data = await loadArticles();
    expect(data.length).toBeGreaterThan(100);
  });

  it("every article has required fields", async () => {
    const data = await loadArticles();
    for (const a of data) {
      expect(a.id).toBeTruthy();
      expect(a.title).toBeTruthy();
      expect(a.url).toBeTruthy();
      expect(a.sourceSite).toMatch(/^(investor|news)$/);
      expect(a.sourceSection).toBeTruthy();
      expect(a.publishedAt).toBeTruthy();
      expect(a.sourceCategory).toBeTruthy();
      expect(a.contentCategories.length).toBeGreaterThan(0);
    }
  });

  it("articles are sorted newest-first", async () => {
    const data = await loadArticles();
    for (let i = 1; i < data.length; i++) {
      const prev = new Date(data[i - 1].publishedAt).getTime();
      const curr = new Date(data[i].publishedAt).getTime();
      expect(prev).toBeGreaterThanOrEqual(curr);
    }
  });

  it("has no duplicate IDs", async () => {
    const data = await loadArticles();
    const ids = data.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has no duplicate URLs", async () => {
    const data = await loadArticles();
    const urls = data.map((a) => a.url.replace(/\/+$/, "").toLowerCase());
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("all publishedAt dates are valid ISO strings", async () => {
    const data = await loadArticles();
    for (const a of data) {
      const d = new Date(a.publishedAt);
      expect(d.getTime()).not.toBeNaN();
      expect(d.getFullYear()).toBeGreaterThanOrEqual(2021);
      expect(d.getFullYear()).toBeLessThanOrEqual(2027);
    }
  });

  it("contains articles from all three source categories", async () => {
    const data = await loadArticles();
    const categories = new Set(data.map((a) => a.sourceCategory));
    expect(categories.has("Press Releases")).toBe(true);
    expect(categories.has("News")).toBe(true);
    expect(categories.has("Events & Presentations")).toBe(true);
  });

  it("every article has at least one content category", async () => {
    const data = await loadArticles();
    for (const a of data) {
      expect(a.contentCategories.length).toBeGreaterThan(0);
    }
  });

  it("press releases are deduplicated across sites (investor PRs removed)", async () => {
    const data = await loadArticles();
    const pressReleases = data.filter((a) => a.sourceCategory === "Press Releases");
    const urls = pressReleases.map((a) => a.url.replace(/\/+$/, "").toLowerCase());
    expect(new Set(urls).size).toBe(urls.length);
  });
});
