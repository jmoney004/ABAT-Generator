import type { Article, SourceCategory, ContentCategory } from "./types";

/**
 * Client-safe filtering functions.
 * These operate on an already-loaded Article array (no fs access).
 */

export function filterBySourceCategory(
  articles: Article[],
  category: SourceCategory,
): Article[] {
  if (category === "All") return articles;
  return articles.filter((a) => a.sourceCategory === category);
}

export function filterByContentCategory(
  articles: Article[],
  category: ContentCategory,
): Article[] {
  return articles.filter((a) => a.contentCategories.includes(category));
}
