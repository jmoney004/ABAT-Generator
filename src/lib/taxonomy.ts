import type {
  SourceCategory,
  SourceSection,
  ContentCategory,
} from "./types";

/**
 * Maps an original source section to the browse-UI source category.
 *
 * - Press Releases from either site → "Press Releases"
 * - ABTC in the News             → "News"
 * - Events & Presentations       → "Events & Presentations"
 */
export function mapSourceCategory(
  section: SourceSection,
): Exclude<SourceCategory, "All"> {
  switch (section) {
    case "Press Releases":
      return "Press Releases";
    case "ABTC in the News":
      return "News";
    case "Events & Presentations":
      return "Events & Presentations";
  }
}

/**
 * Human-readable descriptions for each content category.
 * Useful for tooltips, classification rules, and future LLM prompts.
 */
export const CONTENT_CATEGORY_DESCRIPTIONS: Record<ContentCategory, string> = {
  "Partnerships & Deals":
    "Collaborations, agreements, strategic relationships, supply arrangements, transactions, or joint efforts.",
  "Funding & Grants":
    "Government awards, grants, loans, incentives, tax-credit-related funding, or other capital support.",
  "Projects & Development":
    "Facility development, project launches, construction milestones, expansions, and operational progress.",
  "Regulatory & Approvals":
    "Permits, approvals, environmental actions, compliance milestones, or legal/regulatory developments.",
  "Technology & Innovation":
    "Recycling process breakthroughs, technical achievements, patents, engineering capabilities, or R&D announcements.",
  "Corporate & Leadership":
    "Management changes, board updates, broader corporate strategy, governance, or company-level announcements.",
  Investors:
    "Investor communications, earnings, quarterly results, and shareholder-facing materials.",
  "Media Coverage":
    "External press coverage of ABTC, not company-issued releases.",
};
