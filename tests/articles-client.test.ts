import { describe, it, expect } from "vitest";
import {
  filterBySourceCategory,
  filterByContentCategory,
} from "@/lib/articles-client";
import type { Article } from "@/lib/types";

const MOCK_ARTICLES: Article[] = [
  {
    id: "a1",
    title: "ABTC Announces Partnership",
    url: "https://example.com/1",
    sourceSite: "news",
    sourceSection: "Press Releases",
    publishedAt: "2025-03-01T00:00:00.000Z",
    summary: "",
    sourceCategory: "Press Releases",
    contentCategories: ["Partnerships & Deals"],
  },
  {
    id: "a2",
    title: "ABTC Featured in Reuters",
    url: "https://example.com/2",
    sourceSite: "news",
    sourceSection: "ABTC in the News",
    publishedAt: "2025-02-15T00:00:00.000Z",
    summary: "",
    sourceCategory: "News",
    contentCategories: ["Media Coverage", "Technology & Innovation"],
  },
  {
    id: "a3",
    title: "Battery Show 2025",
    url: "https://example.com/3",
    sourceSite: "investor",
    sourceSection: "Events & Presentations",
    publishedAt: "2025-01-10T00:00:00.000Z",
    summary: "",
    sourceCategory: "Events & Presentations",
    contentCategories: ["Investors"],
  },
  {
    id: "a4",
    title: "ABTC Receives DOE Grant",
    url: "https://example.com/4",
    sourceSite: "news",
    sourceSection: "Press Releases",
    publishedAt: "2025-02-01T00:00:00.000Z",
    summary: "",
    sourceCategory: "Press Releases",
    contentCategories: ["Funding & Grants"],
  },
];

describe("filterBySourceCategory (client)", () => {
  it("'All' returns every article", () => {
    expect(filterBySourceCategory(MOCK_ARTICLES, "All")).toHaveLength(4);
  });

  it("filters Press Releases correctly", () => {
    const result = filterBySourceCategory(MOCK_ARTICLES, "Press Releases");
    expect(result).toHaveLength(2);
    expect(result.every((a) => a.sourceCategory === "Press Releases")).toBe(true);
  });

  it("filters News correctly", () => {
    const result = filterBySourceCategory(MOCK_ARTICLES, "News");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("a2");
  });

  it("filters Events & Presentations correctly", () => {
    const result = filterBySourceCategory(
      MOCK_ARTICLES,
      "Events & Presentations",
    );
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("a3");
  });
});

describe("filterByContentCategory (client)", () => {
  it("filters by Partnerships & Deals", () => {
    const result = filterByContentCategory(
      MOCK_ARTICLES,
      "Partnerships & Deals",
    );
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("a1");
  });

  it("finds articles with multiple content categories", () => {
    const techResult = filterByContentCategory(
      MOCK_ARTICLES,
      "Technology & Innovation",
    );
    expect(techResult).toHaveLength(1);
    expect(techResult[0].id).toBe("a2");
  });

  it("returns empty for unused category", () => {
    const result = filterByContentCategory(
      MOCK_ARTICLES,
      "Regulatory & Approvals",
    );
    expect(result).toHaveLength(0);
  });
});
