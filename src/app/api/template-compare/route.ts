import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import type { TemplateAnalysis } from "@/lib/services/templateAnalyzer";
import { compositeArticleBackground } from "@/lib/services/textCompositor";

function getAnalyses(): TemplateAnalysis[] {
  const p = path.join(process.cwd(), "data/templateAnalysis.json");
  if (!fs.existsSync(p)) return [];
  return JSON.parse(fs.readFileSync(p, "utf-8"));
}

function getPreferences(): Record<string, { preferredApproach: string; notes: string }> {
  const p = path.join(process.cwd(), "data/templatePreferences.json");
  if (!fs.existsSync(p)) return {};
  return JSON.parse(fs.readFileSync(p, "utf-8"));
}

/**
 * GET: Return all template analyses with their cleaned status and preferences.
 * POST: Generate comparison images for a specific template and headline,
 *       or save a preference selection.
 */
export async function GET() {
  const analyses = getAnalyses().filter((a) => a.textRegions.length > 0);
  const prefs = getPreferences();

  const cleanedDir = path.join(process.cwd(), "assets/cleaned");
  const templates = analyses.map((a) => ({
    templateId: a.templateId,
    imagePath: a.imagePath,
    dimensions: a.dimensions,
    regionCount: a.textRegions.length,
    backgroundComplexity: a.backgroundComplexity,
    hasCleaned: fs.existsSync(
      path.join(cleanedDir, `${a.templateId}${path.extname(a.imagePath)}`),
    ),
    preference: prefs[a.templateId] ?? null,
  }));

  return NextResponse.json({ templates });
}

export async function POST(request: NextRequest) {
  let body: {
    action: "generate" | "save_preference";
    templateId: string;
    headline?: string;
    preferredApproach?: string;
    notes?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (body.action === "save_preference") {
    const prefs = getPreferences();
    prefs[body.templateId] = {
      preferredApproach: body.preferredApproach || "A",
      notes: body.notes || "",
    };
    fs.writeFileSync(
      path.join(process.cwd(), "data/templatePreferences.json"),
      JSON.stringify(prefs, null, 2),
    );
    return NextResponse.json({ ok: true });
  }

  if (body.action === "generate") {
    const headline =
      body.headline || "Global Markets Surge as Fed Signals Rate Cut in Q2 2025";

    const results: Record<string, { path: string; truncated: boolean } | { error: string }> = {};

    for (const approach of ["A", "B"] as const) {
      try {
        const result = await compositeArticleBackground({
          templateId: body.templateId,
          articleTitle: headline,
          approach,
        });
        results[approach] = {
          path: result.outputPath
            .replace(process.cwd(), "")
            .replace(/^\/public\//, "/"),
          truncated: result.textTruncated,
        };
      } catch (err) {
        results[approach] = {
          error: err instanceof Error ? err.message : "Unknown error",
        };
      }
    }

    return NextResponse.json({ results });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
