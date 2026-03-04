import type { TemplateAnalysis, TextRegion } from "./templateAnalyzer";

export interface TextPlacement {
  templateId: string;
  region: TextRegion;
  overlay: {
    type: "solid" | "gradient" | "blur";
    color: string;
    opacity: number;
    borderRadius: number;
    padding: number;
  };
  newTextStyle: {
    fontFamily: string;
    fontSize: number;
    fontWeight: "normal" | "bold";
    color: string;
    lineHeight: number;
    textAlign: "left" | "center" | "right";
    maxLines: number;
    textShadow?: string;
  };
}

const BRAND_FONT = "Inter";
const MIN_FONT = 24;
const MAX_FONT = 72;

/**
 * Extract text placement configurations from a template analysis.
 * Each detected text region produces one TextPlacement that describes
 * how to overlay + render new text on that region.
 */
export function extractPlacements(
  analysis: TemplateAnalysis,
): TextPlacement[] {
  return analysis.textRegions.map((region) =>
    buildPlacement(analysis.templateId, region),
  );
}

function buildPlacement(
  templateId: string,
  region: TextRegion,
): TextPlacement {
  const { backgroundBehindText, estimatedAlignment, estimatedFontSize } = region;

  // 1. Overlay type based on complexity
  const overlay = buildOverlay(region);

  // 2. Font size: clamped to [MIN_FONT, MAX_FONT]
  const fontSize = Math.max(MIN_FONT, Math.min(MAX_FONT, estimatedFontSize));

  // 3. Text color: light on dark, dark on light
  const isDarkBg = backgroundBehindText.averageBrightness < 128;
  const textColor = isDarkBg ? "#FFFFFF" : "#1a1a1a";

  // 4. Text shadow for readability
  const textShadow = isDarkBg
    ? "0 1px 3px rgba(0,0,0,0.5)"
    : "0 1px 2px rgba(255,255,255,0.3)";

  // 5. Line height
  const lineHeight = 1.3;

  // 6. Max lines: based on region height and computed line metrics
  const regionHeight = region.boundingBox.height - overlay.padding * 2;
  const maxLines = Math.max(1, Math.floor(regionHeight / (fontSize * lineHeight)));

  return {
    templateId,
    region,
    overlay,
    newTextStyle: {
      fontFamily: BRAND_FONT,
      fontSize,
      fontWeight: "bold",
      color: textColor,
      lineHeight,
      textAlign: estimatedAlignment,
      maxLines,
      textShadow,
    },
  };
}

function buildOverlay(region: TextRegion): TextPlacement["overlay"] {
  const { complexity, dominantColor } = region.backgroundBehindText;

  if (complexity === "simple") {
    return {
      type: "solid",
      color: dominantColor,
      opacity: 1.0,
      borderRadius: 0,
      padding: 20,
    };
  }

  if (complexity === "medium") {
    return {
      type: "solid",
      color: dominantColor,
      opacity: 0.92,
      borderRadius: 8,
      padding: 20,
    };
  }

  // complex
  return {
    type: "blur",
    color: dominantColor,
    opacity: 0.85,
    borderRadius: 12,
    padding: 20,
  };
}
