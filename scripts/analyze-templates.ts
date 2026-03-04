/**
 * Analyze all sample background templates for text regions.
 * Run: npx tsx scripts/analyze-templates.ts
 *
 * Reads every image from assets/backgrounds/ (png, jpg, jpeg),
 * runs OCR + pixel analysis via templateAnalyzer, and writes
 * results to data/templateAnalysis.json.
 */

import fs from "fs";
import path from "path";
import { analyzeTemplate, terminateWorker, type TemplateAnalysis } from "../src/lib/services/templateAnalyzer";

const BG_DIR = path.resolve(process.cwd(), "assets/backgrounds");
const OUT_FILE = path.resolve(process.cwd(), "data/templateAnalysis.json");

const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg"]);

async function main() {
  const files = fs
    .readdirSync(BG_DIR)
    .filter((f) => IMAGE_EXTS.has(path.extname(f).toLowerCase()))
    .sort();

  console.log(`Found ${files.length} background images to analyze.\n`);

  const results: TemplateAnalysis[] = [];

  for (const file of files) {
    const relPath = `assets/backgrounds/${file}`;
    const absPath = path.join(BG_DIR, file);

    process.stdout.write(`Analyzing ${file} ... `);
    const start = Date.now();

    try {
      const analysis = await analyzeTemplate(absPath);
      // Store the relative path (not absolute) for portability
      analysis.imagePath = relPath;
      results.push(analysis);

      const elapsed = ((Date.now() - start) / 1000).toFixed(1);
      console.log(
        `${analysis.textRegions.length} text region(s), ` +
          `bg=${analysis.backgroundComplexity}, ` +
          `${elapsed}s`,
      );

      for (const r of analysis.textRegions) {
        console.log(
          `   ${r.id}: "${r.detectedText.slice(0, 60)}${r.detectedText.length > 60 ? "…" : ""}" ` +
            `(${r.estimatedFontSize}px, ${r.estimatedAlignment}, ${r.backgroundBehindText.complexity} bg)`,
        );
      }
    } catch (err) {
      console.log(`FAILED — ${(err as Error).message}`);
    }
  }

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(results, null, 2));
  console.log(`\nWrote ${results.length} analyses to ${OUT_FILE}`);

  await terminateWorker();
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
