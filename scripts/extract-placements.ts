/**
 * Extract text placement configurations from all analyzed templates.
 * Run: npx tsx scripts/extract-placements.ts
 *
 * Reads data/templateAnalysis.json, produces overlay and text placement
 * metadata, and writes data/templatePlacements.json.
 */

import fs from "fs";
import path from "path";
import type { TemplateAnalysis } from "../src/lib/services/templateAnalyzer";
import { extractPlacements, type TextPlacement } from "../src/lib/services/layoutExtractor";

const ANALYSIS_FILE = path.resolve(process.cwd(), "data/templateAnalysis.json");
const OUT_FILE = path.resolve(process.cwd(), "data/templatePlacements.json");

function main() {
  if (!fs.existsSync(ANALYSIS_FILE)) {
    console.error(
      "No analysis file found. Run `npx tsx scripts/analyze-templates.ts` first.",
    );
    process.exit(1);
  }

  const analyses: TemplateAnalysis[] = JSON.parse(
    fs.readFileSync(ANALYSIS_FILE, "utf-8"),
  );

  const withText = analyses.filter((a) => a.textRegions.length > 0);
  console.log(
    `${analyses.length} templates total, ${withText.length} have text regions.\n`,
  );

  const allPlacements: TextPlacement[] = [];

  for (const analysis of withText) {
    const placements = extractPlacements(analysis);
    allPlacements.push(...placements);

    console.log(`${analysis.templateId}:`);
    for (const p of placements) {
      console.log(
        `  region=${p.region.id}  overlay=${p.overlay.type}/${Math.round(p.overlay.opacity * 100)}%  ` +
          `font=${p.newTextStyle.fontSize}px/${p.newTextStyle.fontWeight}  ` +
          `color=${p.newTextStyle.color}  align=${p.newTextStyle.textAlign}  ` +
          `maxLines=${p.newTextStyle.maxLines}`,
      );
    }
  }

  fs.writeFileSync(OUT_FILE, JSON.stringify(allPlacements, null, 2));
  console.log(`\nWrote ${allPlacements.length} placements to ${OUT_FILE}`);
}

main();
