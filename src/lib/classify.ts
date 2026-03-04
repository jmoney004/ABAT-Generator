import type { ContentCategory, RawScrapedItem } from "./types";

type CategoryRule = {
  category: ContentCategory;
  keywords: string[];
};

const RULES: CategoryRule[] = [
  {
    category: "Partnerships & Deals",
    keywords: [
      "partnership",
      "agreement",
      "deal",
      "collaboration",
      "joint venture",
      "supply",
      "strategic",
      "mou",
      "memorandum",
      "partner",
    ],
  },
  {
    category: "Funding & Grants",
    keywords: [
      "grant",
      "loan",
      "funding",
      "incentive",
      "tax credit",
      "department of energy",
      "$",
      "million",
      "billion",
      "financing",
    ],
  },
  {
    category: "Projects & Development",
    keywords: [
      "facility",
      "construction",
      "expansion",
      "project",
      "milestone",
      "commissioning",
      "plant",
      "drill",
      "tonopah",
      "lithium project",
      "production",
    ],
  },
  {
    category: "Regulatory & Approvals",
    keywords: [
      "permit",
      "approval",
      "regulatory",
      "compliance",
      "environmental",
      "eis",
      "rod",
      "record of decision",
      "nepa",
      "permitting",
      "fast-track",
    ],
  },
  {
    category: "Technology & Innovation",
    keywords: [
      "technology",
      "innovation",
      "recycling",
      "patent",
      "r&d",
      "research",
      "breakthrough",
      "battery recycling",
      "lithium-ion",
      "recell",
      "hydrometallurgical",
      "black mass",
      "recycled",
    ],
  },
  {
    category: "Corporate & Leadership",
    keywords: [
      "appoints",
      "board",
      "ceo",
      "cfo",
      "coo",
      "executive",
      "governance",
      "leadership",
      "director",
      "russell",
      "index",
      "nasdaq",
    ],
  },
  {
    category: "Investors",
    keywords: [
      "investor",
      "quarterly",
      "earnings",
      "shareholder",
      "fiscal",
      "revenue",
      "financial results",
      "financial report",
      "earnings call",
    ],
  },
  {
    category: "Media Coverage",
    keywords: [],
  },
];

/** Event-type tags that map directly to the Investors category. */
const INVESTOR_EVENT_TAGS = [
  "ir events and conferences",
  "ir events & conferences",
  "investor event",
  "shareholder meeting",
];

/**
 * Classify a scraped item into one or more content categories.
 *
 * Strategy:
 * 1. Match keywords in title + summary
 * 2. Use rawTagCandidates (event type labels) to refine Events
 * 3. "ABTC in the News" items with no match → Media Coverage
 * 4. Events with IR-type tags → Investors
 * 5. Fallback → Corporate & Leadership
 */
export function classify(item: RawScrapedItem): ContentCategory[] {
  const text = `${item.title} ${item.summary ?? ""}`.toLowerCase();
  const tags = (item.rawTagCandidates ?? []).map((t) => t.toLowerCase());
  const matched: ContentCategory[] = [];

  for (const rule of RULES) {
    if (rule.keywords.length === 0) continue;
    if (rule.keywords.some((kw) => text.includes(kw))) {
      matched.push(rule.category);
    }
  }

  if (tags.some((t) => INVESTOR_EVENT_TAGS.some((it) => t.includes(it)))) {
    if (!matched.includes("Investors")) {
      matched.push("Investors");
    }
  }

  if (item.sourceSection === "ABTC in the News") {
    if (!matched.includes("Media Coverage")) {
      matched.push("Media Coverage");
    }
  }

  if (matched.length === 0) {
    matched.push("Corporate & Leadership");
  }

  return matched;
}
