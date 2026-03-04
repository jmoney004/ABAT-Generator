import { readFile } from "fs/promises";
import path from "path";
import type { Article, SourceCategory, ContentCategory } from "./types";

const DATA_PATH = path.join(process.cwd(), "data", "articles.json");

/**
 * Load every normalized article from the local JSON cache.
 * Returns articles sorted newest-first by `publishedAt`.
 */
export async function loadArticles(): Promise<Article[]> {
  try {
    const raw = await readFile(DATA_PATH, "utf-8");
    const articles: Article[] = JSON.parse(raw);
    return articles.sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
    );
  } catch {
    return [];
  }
}

/**
 * Find a single article by its stable ID.
 * Returns null if not found.
 */
export async function getArticleById(id: string): Promise<Article | null> {
  const articles = await loadArticles();
  return articles.find((a) => a.id === id) ?? null;
}

/**
 * Filter articles by source-based category.
 * "All" returns the full set.
 */
export function filterBySourceCategory(
  articles: Article[],
  category: SourceCategory,
): Article[] {
  if (category === "All") return articles;
  return articles.filter((a) => a.sourceCategory === category);
}

/**
 * Filter articles by content-based category.
 * Returns articles that include the given category in their
 * `contentCategories` array.
 */
export function filterByContentCategory(
  articles: Article[],
  category: ContentCategory,
): Article[] {
  return articles.filter((a) => a.contentCategories.includes(category));
}
