import { createCanvas, loadImage, type CanvasRenderingContext2D } from "canvas";
import sharp from "sharp";
import fs from "fs";
import path from "path";
import { ensureFontsLoaded } from "./fontLoader";
import type { TextPlacement } from "./layoutExtractor";
import type { TemplateAnalysis } from "./templateAnalyzer";

/* ------------------------------------------------------------------ */
/*  Public types                                                       */
/* ------------------------------------------------------------------ */

export interface CompositeRequest {
  templateId: string;
  articleTitle: string;
  articleSubtitle?: string;
  approach: "A" | "B";
}

export interface CompositeResult {
  outputPath: string;
  approach: string;
  templateUsed: string;
  textTruncated: boolean;
}

/* ------------------------------------------------------------------ */
/*  Data loading helpers                                               */
/* ------------------------------------------------------------------ */

function loadPlacements(): TextPlacement[] {
  const filePath = path.join(process.cwd(), "data/templatePlacements.json");
  return JSON.parse(fs.readFileSync(filePath, "utf-8"));
}

function loadAnalyses(): TemplateAnalysis[] {
  const filePath = path.join(process.cwd(), "data/templateAnalysis.json");
  return JSON.parse(fs.readFileSync(filePath, "utf-8"));
}

/* ------------------------------------------------------------------ */
/*  Word-wrap utility                                                  */
/* ------------------------------------------------------------------ */

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): { lines: string[]; truncated: boolean } {
  const words = text.split(" ");
  const lines: string[] = [];
  let currentLine = "";
  let truncated = false;

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const metrics = ctx.measureText(testLine);

    if (metrics.width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;

      if (lines.length >= maxLines) {
        lines[lines.length - 1] += "\u2026";
        truncated = true;
        return { lines, truncated };
      }
    } else {
      currentLine = testLine;
    }
  }

  if (currentLine) {
    if (lines.length >= maxLines) {
      lines[lines.length - 1] += "\u2026";
      truncated = true;
    } else {
      lines.push(currentLine);
    }
  }

  return { lines, truncated };
}

/* ------------------------------------------------------------------ */
/*  Rounded rectangle utility                                          */
/* ------------------------------------------------------------------ */

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/* ------------------------------------------------------------------ */
/*  Shared text drawing                                                */
/* ------------------------------------------------------------------ */

function drawText(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  placement: TextPlacement,
): void {
  const style = placement.newTextStyle;
  const region = placement.region.boundingBox;
  const lineHeightPx = style.fontSize * style.lineHeight;
  const totalTextHeight = lines.length * lineHeightPx;
  const regionCenterY = region.y + region.height / 2;
  let startY = regionCenterY - totalTextHeight / 2 + style.fontSize;

  let textX: number;
  if (style.textAlign === "center") {
    textX = region.x + region.width / 2;
  } else if (style.textAlign === "right") {
    textX = region.x + region.width - placement.overlay.padding;
  } else {
    textX = region.x + placement.overlay.padding;
  }

  ctx.font = `${style.fontWeight} ${style.fontSize}px ${style.fontFamily}`;
  ctx.fillStyle = style.color;
  ctx.textAlign = style.textAlign;
  ctx.textBaseline = "alphabetic";

  if (style.textShadow) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 3;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 1;
    for (const line of lines) {
      ctx.fillText(line, textX, startY);
      startY += lineHeightPx;
    }
    ctx.restore();
  } else {
    for (const line of lines) {
      ctx.fillText(line, textX, startY);
      startY += lineHeightPx;
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Approach A: Cleaned background + new text                          */
/* ------------------------------------------------------------------ */

async function compositeApproachA(
  cleanedImagePath: string,
  placement: TextPlacement,
  articleTitle: string,
  outputPath: string,
): Promise<boolean> {
  ensureFontsLoaded();

  const bg = await loadImage(cleanedImagePath);
  const canvas = createCanvas(bg.width, bg.height);
  const ctx = canvas.getContext("2d");

  ctx.drawImage(bg, 0, 0);

  const style = placement.newTextStyle;
  ctx.font = `${style.fontWeight} ${style.fontSize}px ${style.fontFamily}`;

  const maxWidth =
    placement.region.boundingBox.width - placement.overlay.padding * 2;

  const { lines, truncated } = wrapText(
    ctx,
    articleTitle,
    maxWidth,
    style.maxLines,
  );
  drawText(ctx, lines, placement);

  const buffer = canvas.toBuffer("image/png");
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, buffer);
  return truncated;
}

/* ------------------------------------------------------------------ */
/*  Approach B: Original background + overlay + new text               */
/* ------------------------------------------------------------------ */

async function compositeApproachB(
  originalImagePath: string,
  placement: TextPlacement,
  articleTitle: string,
  outputPath: string,
): Promise<boolean> {
  ensureFontsLoaded();

  const bg = await loadImage(originalImagePath);
  const canvas = createCanvas(bg.width, bg.height);
  const ctx = canvas.getContext("2d");

  ctx.drawImage(bg, 0, 0);

  const region = placement.region.boundingBox;
  const overlay = placement.overlay;
  const pad = overlay.padding;

  if (overlay.type === "solid" || overlay.type === "gradient") {
    ctx.save();
    ctx.fillStyle = overlay.color;
    ctx.globalAlpha = overlay.opacity;
    roundRect(
      ctx,
      region.x - pad,
      region.y - pad,
      region.width + pad * 2,
      region.height + pad * 2,
      overlay.borderRadius,
    );
    ctx.fill();
    ctx.globalAlpha = 1.0;
    ctx.restore();
  } else if (overlay.type === "blur") {
    // Pre-blur the region with Sharp, then composite onto canvas
    const extractLeft = Math.max(0, Math.round(region.x - pad));
    const extractTop = Math.max(0, Math.round(region.y - pad));
    const extractWidth = Math.min(
      bg.width - extractLeft,
      Math.round(region.width + pad * 2),
    );
    const extractHeight = Math.min(
      bg.height - extractTop,
      Math.round(region.height + pad * 2),
    );

    const blurred = await sharp(originalImagePath)
      .extract({
        left: extractLeft,
        top: extractTop,
        width: extractWidth,
        height: extractHeight,
      })
      .blur(20)
      .png()
      .toBuffer();

    const blurImg = await loadImage(blurred);
    ctx.save();
    roundRect(
      ctx,
      extractLeft,
      extractTop,
      extractWidth,
      extractHeight,
      overlay.borderRadius,
    );
    ctx.clip();
    ctx.drawImage(blurImg, extractLeft, extractTop);
    // Add tint for readability
    ctx.fillStyle = overlay.color;
    ctx.globalAlpha = 0.3;
    ctx.fillRect(extractLeft, extractTop, extractWidth, extractHeight);
    ctx.globalAlpha = 1.0;
    ctx.restore();
  }

  const style = placement.newTextStyle;
  ctx.font = `${style.fontWeight} ${style.fontSize}px ${style.fontFamily}`;

  const maxWidth = region.width - pad * 2;
  const { lines, truncated } = wrapText(
    ctx,
    articleTitle,
    maxWidth,
    style.maxLines,
  );
  drawText(ctx, lines, placement);

  const buffer = canvas.toBuffer("image/png");
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, buffer);
  return truncated;
}

/* ------------------------------------------------------------------ */
/*  Main entry point                                                   */
/* ------------------------------------------------------------------ */

export async function compositeArticleBackground(
  request: CompositeRequest,
): Promise<CompositeResult> {
  const placements = loadPlacements();
  const analyses = loadAnalyses();

  const placement = placements.find(
    (p) => p.templateId === request.templateId,
  );
  if (!placement) {
    throw new Error(
      `No placement data for template "${request.templateId}". Run extract-placements first.`,
    );
  }

  const analysis = analyses.find(
    (a) => a.templateId === request.templateId,
  );
  if (!analysis) {
    throw new Error(`No analysis for template "${request.templateId}".`);
  }

  const outputDir = path.join(process.cwd(), "public/generated");
  const safeTitle = request.articleTitle
    .replace(/[^a-z0-9]+/gi, "-")
    .slice(0, 50)
    .toLowerCase();
  const outputPath = path.join(
    outputDir,
    `${safeTitle}-${request.templateId}-${request.approach}.png`,
  );

  let truncated: boolean;

  if (request.approach === "A") {
    const cleanedPath = path.join(
      process.cwd(),
      "assets/cleaned",
      `${request.templateId}${path.extname(analysis.imagePath)}`,
    );
    if (!fs.existsSync(cleanedPath)) {
      throw new Error(
        `Cleaned image not found at ${cleanedPath}. Run clean-templates first.`,
      );
    }
    truncated = await compositeApproachA(
      cleanedPath,
      placement,
      request.articleTitle,
      outputPath,
    );
  } else {
    const originalPath = path.resolve(process.cwd(), analysis.imagePath);
    truncated = await compositeApproachB(
      originalPath,
      placement,
      request.articleTitle,
      outputPath,
    );
  }

  return {
    outputPath,
    approach: request.approach,
    templateUsed: request.templateId,
    textTruncated: truncated,
  };
}
