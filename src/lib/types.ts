/**
 * Source-based categories derived from original site sections.
 * "All" is a virtual category used only in the UI filter — it is never
 * stored on an article.
 */
export const SOURCE_CATEGORIES = [
  "All",
  "Press Releases",
  "News",
  "Events & Presentations",
] as const;

export type SourceCategory = (typeof SOURCE_CATEGORIES)[number];

/**
 * Content-based categories assigned by meaning rather than origin.
 * An article may belong to more than one content category, but
 * assignments should be restrained and deliberate.
 */
export const CONTENT_CATEGORIES = [
  "Partnerships & Deals",
  "Funding & Grants",
  "Projects & Development",
  "Regulatory & Approvals",
  "Technology & Innovation",
  "Corporate & Leadership",
  "Investors",
  "Media Coverage",
] as const;

export type ContentCategory = (typeof CONTENT_CATEGORIES)[number];

/** Which ABTC web property an article was scraped from. */
export type SourceSite = "investor" | "news";

/** The original section label on the source site. */
export type SourceSection =
  | "Press Releases"
  | "Events & Presentations"
  | "ABTC in the News";

/**
 * Normalized article — the single canonical shape for every item
 * ingested from any ABTC source.
 */
export interface Article {
  /** Stable unique identifier (deterministic hash of `url`). */
  id: string;

  /** Original article or filing title. */
  title: string;

  /** Canonical URL on the source site. */
  url: string;

  /** Which ABTC web property this came from. */
  sourceSite: SourceSite;

  /** Original section label on the source site. */
  sourceSection: SourceSection;

  /** ISO 8601 date string, machine-sortable. */
  publishedAt: string;

  /** One-to-two-sentence factual summary. */
  summary: string;

  /** Mapped source-based category for the browse UI. */
  sourceCategory: Exclude<SourceCategory, "All">;

  /** Meaning-based categories (at least one). */
  contentCategories: ContentCategory[];

  /** Optional classification hints (keywords, metadata, inferred tags). */
  rawTagCandidates?: string[];
}

/**
 * Shape of the raw scraped item before normalization.
 * Scrapers produce these; the normalizer converts them to `Article`.
 */
export interface RawScrapedItem {
  title: string;
  url: string;
  date: string;
  summary?: string;
  sourceSite: SourceSite;
  sourceSection: SourceSection;
  rawTagCandidates?: string[];
}
