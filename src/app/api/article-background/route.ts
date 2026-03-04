import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import type { TemplateAnalysis } from "@/lib/services/templateAnalyzer";
import type { TextPlacement } from "@/lib/services/layoutExtractor";
import { compositeArticleBackground } from "@/lib/services/textCompositor";

const GENERATED_DIR = path.join(process.cwd(), "public/generated");

function getAnalyses(): TemplateAnalysis[] {
  const p = path.join(process.cwd(), "data/templateAnalysis.json");
  if (!fs.existsSync(p)) return [];
  return JSON.parse(fs.readFileSync(p, "utf-8"));
}

function getPlacements(): TextPlacement[] {
  const p = path.join(process.cwd(), "data/templatePlacements.json");
  if (!fs.existsSync(p)) return [];
  return JSON.parse(fs.readFileSync(p, "utf-8"));
}

function getPreferences(): Record<
  string,
  { preferredApproach: string; notes: string }
> {
  const p = path.join(process.cwd(), "data/templatePreferences.json");
  if (!fs.existsSync(p)) return {};
  return JSON.parse(fs.readFileSync(p, "utf-8"));
}

function getAvailableTemplates(): string[] {
  const placements = getPlacements();
  return [...new Set(placements.map((p) => p.templateId))];
}

function selectTemplate(
  templates: string[],
  articleId: string,
): string | null {
  if (templates.length === 0) return null;
  // Deterministic selection based on article ID hash
  let hash = 0;
  for (let i = 0; i < articleId.length; i++) {
    hash = (hash * 31 + articleId.charCodeAt(i)) & 0x7fffffff;
  }
  return templates[hash % templates.length];
}

/**
 * GET /api/article-background?articleId=xxx&templateId=yyy
 *
 * Returns { imageUrl, approach, cached } for the article.
 * Generates on-demand if not yet cached.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const articleId = searchParams.get("articleId");
  const requestedTemplate = searchParams.get("templateId");
  const articleTitle = searchParams.get("title");

  if (!articleId || !articleTitle) {
    return NextResponse.json(
      { error: "articleId and title are required" },
      { status: 400 },
    );
  }

  const templates = getAvailableTemplates();
  if (templates.length === 0) {
    return NextResponse.json(
      { error: "No templates available. Run analysis and extraction scripts first." },
      { status: 503 },
    );
  }

  const templateId =
    requestedTemplate && templates.includes(requestedTemplate)
      ? requestedTemplate
      : selectTemplate(templates, articleId);

  if (!templateId) {
    return NextResponse.json(
      { error: "No template selected" },
      { status: 500 },
    );
  }

  const prefs = getPreferences();
  const preferred = prefs[templateId]?.preferredApproach || "A";
  const fallback = preferred === "A" ? "B" : "A";

  // Check cache first
  const safeTitle = articleTitle
    .replace(/[^a-z0-9]+/gi, "-")
    .slice(0, 50)
    .toLowerCase();

  for (const approach of [preferred, fallback] as const) {
    const cachedFile = path.join(
      GENERATED_DIR,
      `${safeTitle}-${templateId}-${approach}.png`,
    );
    if (fs.existsSync(cachedFile)) {
      return NextResponse.json({
        imageUrl: `/generated/${path.basename(cachedFile)}`,
        approach,
        templateId,
        cached: true,
      });
    }
  }

  // Generate on demand with fallback chain
  fs.mkdirSync(GENERATED_DIR, { recursive: true });

  for (const approach of [preferred, fallback] as ("A" | "B")[]) {
    try {
      const result = await compositeArticleBackground({
        templateId,
        articleTitle,
        approach,
      });

      const imageUrl = `/generated/${path.basename(result.outputPath)}`;

      return NextResponse.json({
        imageUrl,
        approach,
        templateId,
        cached: false,
        textTruncated: result.textTruncated,
      });
    } catch (err) {
      console.error(
        `[article-background] Approach ${approach} failed for ${templateId}:`,
        err instanceof Error ? err.message : err,
      );
      continue;
    }
  }

  // Both approaches failed -- fallback to original template
  const analyses = getAnalyses();
  const analysis = analyses.find((a) => a.templateId === templateId);
  if (analysis) {
    return NextResponse.json({
      imageUrl: `/api/assets/${analysis.imagePath.replace("assets/", "")}`,
      approach: "fallback",
      templateId,
      cached: false,
    });
  }

  return NextResponse.json(
    { error: "Generation failed for all approaches" },
    { status: 500 },
  );
}
