import { describe, it, expect } from "vitest";
import { mapSourceCategory } from "@/lib/taxonomy";
import { classify } from "@/lib/classify";
import type { RawScrapedItem } from "@/lib/types";
import { SOURCE_CATEGORIES, CONTENT_CATEGORIES } from "@/lib/types";

describe("mapSourceCategory", () => {
  it("maps Press Releases to Press Releases", () => {
    expect(mapSourceCategory("Press Releases")).toBe("Press Releases");
  });

  it("maps ABTC in the News to News", () => {
    expect(mapSourceCategory("ABTC in the News")).toBe("News");
  });

  it("maps Events & Presentations to Events & Presentations", () => {
    expect(mapSourceCategory("Events & Presentations")).toBe(
      "Events & Presentations",
    );
  });
});

describe("classify", () => {
  const baseItem: RawScrapedItem = {
    title: "",
    url: "https://example.com/test",
    date: "2025-01-01",
    sourceSite: "news",
    sourceSection: "Press Releases",
  };

  it("assigns Partnerships & Deals for partnership keywords", () => {
    const item = { ...baseItem, title: "ABTC Announces Strategic Partnership" };
    expect(classify(item)).toContain("Partnerships & Deals");
  });

  it("assigns Funding & Grants for grant keywords", () => {
    const item = { ...baseItem, title: "ABTC Receives DOE Grant Award" };
    expect(classify(item)).toContain("Funding & Grants");
  });

  it("falls back to Media Coverage for ABTC in the News items with no keyword match", () => {
    const item = {
      ...baseItem,
      sourceSection: "ABTC in the News" as const,
      title: "Something unrelated to any keyword",
    };
    expect(classify(item)).toContain("Media Coverage");
  });

  it("falls back to Corporate & Leadership when no keywords match (non-news)", () => {
    const item = { ...baseItem, title: "Something entirely generic" };
    expect(classify(item)).toContain("Corporate & Leadership");
  });

  it("can assign multiple categories when multiple keywords match", () => {
    const item = {
      ...baseItem,
      title: "ABTC Partnership Receives Federal Grant for Facility Expansion",
    };
    const cats = classify(item);
    expect(cats.length).toBeGreaterThanOrEqual(2);
    expect(cats).toContain("Partnerships & Deals");
    expect(cats).toContain("Funding & Grants");
  });

  it("assigns Investors to IR events via rawTagCandidates", () => {
    const item = {
      ...baseItem,
      sourceSection: "Events & Presentations" as const,
      title: "BMO Capital Markets Conference",
      rawTagCandidates: ["IR Events and Conferences"],
    };
    expect(classify(item)).toContain("Investors");
  });

  it("always assigns Media Coverage to ABTC in the News items", () => {
    const item = {
      ...baseItem,
      sourceSection: "ABTC in the News" as const,
      title: "ABTC Featured in Battery Technology Recycling Article",
    };
    const cats = classify(item);
    expect(cats).toContain("Media Coverage");
    expect(cats).toContain("Technology & Innovation");
  });

  it("assigns Technology & Innovation for recycling keywords", () => {
    const item = {
      ...baseItem,
      title: "Lithium-Ion Battery Recycling Reaches New Scale",
    };
    expect(classify(item)).toContain("Technology & Innovation");
  });

  it("assigns Projects & Development for production keywords", () => {
    const item = {
      ...baseItem,
      title: "ABTC Doubles Production at Tonopah Flats",
    };
    const cats = classify(item);
    expect(cats).toContain("Projects & Development");
  });
});

describe("constants", () => {
  it("SOURCE_CATEGORIES includes All as first entry", () => {
    expect(SOURCE_CATEGORIES[0]).toBe("All");
    expect(SOURCE_CATEGORIES.length).toBe(4);
  });

  it("CONTENT_CATEGORIES has 8 entries", () => {
    expect(CONTENT_CATEGORIES.length).toBe(8);
  });
});
