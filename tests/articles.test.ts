import { describe, it, expect } from "vitest";
import { filterBySourceCategory, filterByContentCategory } from "@/lib/articles";
import type { Article } from "@/lib/types";

const MOCK_ARTICLES: Article[] = [
  {
    id: "abc123",
    title: "ABTC Announces Partnership",
    url: "https://example.com/1",
    sourceSite: "news",
    sourceSection: "Press Releases",
    publishedAt: "2025-03-01T00:00:00.000Z",
    summary: "ABTC partners with a major automaker.",
    sourceCategory: "Press Releases",
    contentCategories: ["Partnerships & Deals"],
  },
  {
    id: "def456",
    title: "ABTC Featured in Reuters",
    url: "https://example.com/2",
    sourceSite: "news",
    sourceSection: "ABTC in the News",
    publishedAt: "2025-02-15T00:00:00.000Z",
    summary: "Reuters covers ABTC recycling efforts.",
    sourceCategory: "News",
    contentCategories: ["Media Coverage", "Technology & Innovation"],
  },
  {
    id: "ghi789",
    title: "ABTC Investor Day 2025",
    url: "https://example.com/3",
    sourceSite: "investor",
    sourceSection: "Events & Presentations",
    publishedAt: "2025-01-10T00:00:00.000Z",
    summary: "Annual investor day presentations.",
    sourceCategory: "Events & Presentations",
    contentCategories: ["Investors"],
  },
];

describe("filterBySourceCategory", () => {
  it("returns all articles for 'All'", () => {
    expect(filterBySourceCategory(MOCK_ARTICLES, "All")).toHaveLength(3);
  });

  it("filters by Press Releases", () => {
    const result = filterBySourceCategory(MOCK_ARTICLES, "Press Releases");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("abc123");
  });

  it("filters by News", () => {
    const result = filterBySourceCategory(MOCK_ARTICLES, "News");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("def456");
  });

  it("filters by Events & Presentations", () => {
    const result = filterBySourceCategory(MOCK_ARTICLES, "Events & Presentations");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("ghi789");
  });
});

describe("filterByContentCategory", () => {
  it("filters by Partnerships & Deals", () => {
    const result = filterByContentCategory(MOCK_ARTICLES, "Partnerships & Deals");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("abc123");
  });

  it("filters by Media Coverage", () => {
    const result = filterByContentCategory(MOCK_ARTICLES, "Media Coverage");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("def456");
  });

  it("finds articles with multiple categories", () => {
    const techResult = filterByContentCategory(MOCK_ARTICLES, "Technology & Innovation");
    expect(techResult).toHaveLength(1);
    expect(techResult[0].id).toBe("def456");
  });

  it("returns empty for unused category", () => {
    const result = filterByContentCategory(MOCK_ARTICLES, "Funding & Grants");
    expect(result).toHaveLength(0);
  });
});
