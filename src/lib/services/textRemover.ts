import sharp from "sharp";
import path from "path";
import type { TemplateAnalysis, TextRegion } from "./templateAnalyzer";

export interface RemovalResult {
  cleanImagePath: string;
  templateId: string;
  regionsRemoved: number;
  qualityAssessment: "clean" | "acceptable" | "artifacts_visible";
  processingTimeMs: number;
}

/**
 * Remove baked-in text from a template background image.
 * Strategy varies by the background complexity behind each text region.
 */
export async function removeTextFromTemplate(
  imagePath: string,
  analysis: TemplateAnalysis,
  outputDir: string,
): Promise<RemovalResult> {
  const start = Date.now();
  const absInput = path.isAbsolute(imagePath)
    ? imagePath
    : path.resolve(process.cwd(), imagePath);

  const ext = path.extname(absInput);
  const outFile = path.join(outputDir, `${analysis.templateId}${ext}`);

  if (analysis.textRegions.length === 0) {
    // No text detected -- just copy the original
    await sharp(absInput).toFile(outFile);
    return {
      cleanImagePath: outFile,
      templateId: analysis.templateId,
      regionsRemoved: 0,
      qualityAssessment: "clean",
      processingTimeMs: Date.now() - start,
    };
  }

  const meta = await sharp(absInput).metadata();
  const imgW = meta.width!;
  const imgH = meta.height!;

  // Build composite overlays for each region
  const composites: sharp.OverlayOptions[] = [];
  let worstComplexity: "simple" | "medium" | "complex" = "simple";

  for (const region of analysis.textRegions) {
    const complexity = region.backgroundBehindText.complexity;
    if (complexity === "complex") worstComplexity = "complex";
    else if (complexity === "medium" && worstComplexity !== "complex")
      worstComplexity = "medium";

    if (complexity === "simple") {
      const overlay = await buildSimpleOverlay(region);
      composites.push(overlay);
    } else if (complexity === "medium") {
      const overlay = await buildMediumOverlay(absInput, region, imgW, imgH);
      composites.push(overlay);
    } else {
      // Complex: use heavy blur as best local effort
      const overlay = await buildMediumOverlay(absInput, region, imgW, imgH, 30);
      composites.push(overlay);
    }
  }

  await sharp(absInput).composite(composites).toFile(outFile);

  const qualityAssessment: RemovalResult["qualityAssessment"] =
    worstComplexity === "simple"
      ? "clean"
      : worstComplexity === "medium"
        ? "acceptable"
        : "artifacts_visible";

  return {
    cleanImagePath: outFile,
    templateId: analysis.templateId,
    regionsRemoved: analysis.textRegions.length,
    qualityAssessment,
    processingTimeMs: Date.now() - start,
  };
}

/**
 * Simple backgrounds: fill text region with detected background color.
 * Apply a soft feathered edge via slight blur on the SVG.
 */
async function buildSimpleOverlay(
  region: TextRegion,
): Promise<sharp.OverlayOptions> {
  const { x, y, width, height } = region.boundingBox;
  const bgColor = region.backgroundBehindText.dominantColor;

  // Feathered rectangle: use SVG with blurred edges
  const feather = 4;
  const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="f" x="-5%" y="-5%" width="110%" height="110%">
        <feGaussianBlur stdDeviation="${feather}" />
      </filter>
    </defs>
    <rect width="100%" height="100%" fill="${bgColor}" filter="url(#f)" />
  </svg>`;

  return {
    input: Buffer.from(svg),
    left: Math.round(x),
    top: Math.round(y),
    blend: "over" as const,
  };
}

/**
 * Medium / complex backgrounds: extract the region, apply heavy blur
 * to smear the background pattern across the text, then composite back.
 */
async function buildMediumOverlay(
  imagePath: string,
  region: TextRegion,
  imgW: number,
  imgH: number,
  blurRadius = 20,
): Promise<sharp.OverlayOptions> {
  const { x, y, width, height } = region.boundingBox;
  const padding = 40;

  const extractLeft = Math.max(0, Math.round(x - padding));
  const extractTop = Math.max(0, Math.round(y - padding));
  const extractWidth = Math.min(
    imgW - extractLeft,
    Math.round(width + padding * 2),
  );
  const extractHeight = Math.min(
    imgH - extractTop,
    Math.round(height + padding * 2),
  );

  // Ensure blur sigma is odd and >= 1
  const sigma = Math.max(1, blurRadius);

  const blurredRegion = await sharp(imagePath)
    .extract({
      left: extractLeft,
      top: extractTop,
      width: extractWidth,
      height: extractHeight,
    })
    .blur(sigma)
    .toBuffer();

  return {
    input: blurredRegion,
    left: extractLeft,
    top: extractTop,
    blend: "over" as const,
  };
}
