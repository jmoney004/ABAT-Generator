/**
 * Remove baked-in text from all analyzed templates.
 * Run: npx tsx scripts/clean-templates.ts
 *
 * Reads data/templateAnalysis.json, applies text removal per region,
 * writes cleaned images to assets/cleaned/, and saves a manifest
 * to data/cleanedTemplates.json.
 */

import fs from "fs";
import path from "path";
import type { TemplateAnalysis } from "../src/lib/services/templateAnalyzer";
import { removeTextFromTemplate, type RemovalResult } from "../src/lib/services/textRemover";

const ANALYSIS_FILE = path.resolve(process.cwd(), "data/templateAnalysis.json");
const OUT_DIR = path.resolve(process.cwd(), "assets/cleaned");
const MANIFEST_FILE = path.resolve(process.cwd(), "data/cleanedTemplates.json");

async function main() {
  if (!fs.existsSync(ANALYSIS_FILE)) {
    console.error(
      "No analysis file found. Run `npx tsx scripts/analyze-templates.ts` first.",
    );
    process.exit(1);
  }

  const analyses: TemplateAnalysis[] = JSON.parse(
    fs.readFileSync(ANALYSIS_FILE, "utf-8"),
  );

  // Only process templates that have text regions
  const withText = analyses.filter((a) => a.textRegions.length > 0);
  console.log(
    `${analyses.length} templates total, ${withText.length} have text regions to clean.\n`,
  );

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const results: RemovalResult[] = [];

  for (const analysis of withText) {
    const absInput = path.resolve(process.cwd(), analysis.imagePath);
    process.stdout.write(`Cleaning ${analysis.templateId} ... `);

    try {
      const result = await removeTextFromTemplate(absInput, analysis, OUT_DIR);
      results.push(result);
      console.log(
        `${result.regionsRemoved} region(s) removed, ` +
          `quality=${result.qualityAssessment}, ` +
          `${result.processingTimeMs}ms`,
      );
    } catch (err) {
      console.log(`FAILED — ${(err as Error).message}`);
    }
  }

  fs.writeFileSync(MANIFEST_FILE, JSON.stringify(results, null, 2));
  console.log(`\nWrote manifest to ${MANIFEST_FILE}`);

  // Summary
  const clean = results.filter((r) => r.qualityAssessment === "clean").length;
  const acceptable = results.filter(
    (r) => r.qualityAssessment === "acceptable",
  ).length;
  const artifacts = results.filter(
    (r) => r.qualityAssessment === "artifacts_visible",
  ).length;
  console.log(`\nQuality summary: ${clean} clean, ${acceptable} acceptable, ${artifacts} with artifacts`);

  // OCR verification pass
  console.log("\nRunning OCR verification on cleaned images...");
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng");

  for (const result of results) {
    if (result.regionsRemoved === 0) continue;
    const { data } = await worker.recognize(result.cleanImagePath, {}, { blocks: true });
    const remaining = (data.blocks ?? []).filter(
      (b: { confidence: number }) => b.confidence > 40,
    );
    if (remaining.length > 0) {
      const texts = remaining
        .map((b: { text: string }) => b.text.trim().slice(0, 50))
        .join("; ");
      console.log(
        `  ⚠ ${result.templateId}: OCR still detects text — "${texts}" (consider Approach B)`,
      );
    } else {
      console.log(`  ✓ ${result.templateId}: clean`);
    }
  }

  await worker.terminate();
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
