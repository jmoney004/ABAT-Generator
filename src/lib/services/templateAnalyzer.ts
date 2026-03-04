import { createWorker, type Worker } from "tesseract.js";
import sharp from "sharp";
import path from "path";

let _worker: Worker | null = null;
async function getWorker(): Promise<Worker> {
  if (!_worker) {
    _worker = await createWorker("eng");
  }
  return _worker;
}

export async function terminateWorker(): Promise<void> {
  if (_worker) {
    await _worker.terminate();
    _worker = null;
  }
}

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export interface TextRegion {
  id: string;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  relativePosition: {
    xPercent: number;
    yPercent: number;
    widthPercent: number;
    heightPercent: number;
  };
  detectedText: string;
  estimatedFontSize: number;
  estimatedAlignment: "left" | "center" | "right";
  backgroundBehindText: {
    dominantColor: string;
    complexity: "simple" | "medium" | "complex";
    averageBrightness: number;
  };
  textColor: {
    dominant: string;
    isLight: boolean;
  };
}

export interface TemplateAnalysis {
  templateId: string;
  imagePath: string;
  dimensions: { width: number; height: number };
  textRegions: TextRegion[];
  safeZones: TextRegion[];
  backgroundComplexity: "simple" | "medium" | "complex";
  analyzedAt: string;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

function expandBox(
  box: Box,
  imageWidth: number,
  imageHeight: number,
  paddingPercent = 0.15,
): Box {
  const padX = box.width * paddingPercent;
  const padY = box.height * paddingPercent;
  const x = Math.max(0, box.x - padX);
  const y = Math.max(0, box.y - padY);
  return {
    x,
    y,
    width: Math.min(imageWidth - x, box.width + padX * 2),
    height: Math.min(imageHeight - y, box.height + padY * 2),
  };
}

function boxesOverlapOrClose(a: Box, b: Box, gap = 20): boolean {
  const aRight = a.x + a.width;
  const aBottom = a.y + a.height;
  const bRight = b.x + b.width;
  const bBottom = b.y + b.height;

  const hOverlap = a.x <= bRight + gap && bRight >= a.x - gap &&
                   aRight >= b.x - gap && b.x <= aRight + gap;
  const vOverlap = a.y <= bBottom + gap && aBottom >= b.y - gap;

  return hOverlap && vOverlap;
}

function mergeBoxes(a: Box, b: Box): Box {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    width: Math.max(a.x + a.width, b.x + b.width) - x,
    height: Math.max(a.y + a.height, b.y + b.height) - y,
  };
}

function hexFromRGB(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")
  );
}

function brightness(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/* ------------------------------------------------------------------ */
/*  Pixel sampling helpers (raw buffer from sharp)                     */
/* ------------------------------------------------------------------ */

interface RawImage {
  data: Buffer;
  width: number;
  height: number;
  channels: 3 | 4;
}

async function loadRaw(imagePath: string): Promise<RawImage> {
  const img = sharp(imagePath).removeAlpha().toColorspace("srgb");
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height, channels: 3 };
}

function sampleRing(
  raw: RawImage,
  box: Box,
  border: number,
): { avgR: number; avgG: number; avgB: number; stdDev: number } {
  const pixels: { r: number; g: number; b: number }[] = [];

  const left = Math.max(0, Math.round(box.x - border));
  const top = Math.max(0, Math.round(box.y - border));
  const right = Math.min(raw.width, Math.round(box.x + box.width + border));
  const bottom = Math.min(raw.height, Math.round(box.y + box.height + border));
  const innerLeft = Math.round(box.x);
  const innerTop = Math.round(box.y);
  const innerRight = Math.round(box.x + box.width);
  const innerBottom = Math.round(box.y + box.height);

  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const inside =
        x >= innerLeft && x < innerRight && y >= innerTop && y < innerBottom;
      if (inside) continue;
      const idx = (y * raw.width + x) * 3;
      pixels.push({
        r: raw.data[idx],
        g: raw.data[idx + 1],
        b: raw.data[idx + 2],
      });
    }
  }

  if (pixels.length === 0) return { avgR: 128, avgG: 128, avgB: 128, stdDev: 0 };

  const avgR = pixels.reduce((s, p) => s + p.r, 0) / pixels.length;
  const avgG = pixels.reduce((s, p) => s + p.g, 0) / pixels.length;
  const avgB = pixels.reduce((s, p) => s + p.b, 0) / pixels.length;

  const grays = pixels.map((p) => brightness(p.r, p.g, p.b));
  const meanGray = grays.reduce((s, g) => s + g, 0) / grays.length;
  const variance =
    grays.reduce((s, g) => s + (g - meanGray) ** 2, 0) / grays.length;
  const stdDev = Math.sqrt(variance);

  return { avgR, avgG, avgB, stdDev };
}

function sampleRegionDominantColor(
  raw: RawImage,
  box: Box,
  bgR: number,
  bgG: number,
  bgB: number,
): { dominant: string; isLight: boolean } {
  const pixels: { r: number; g: number; b: number; dist: number }[] = [];
  const x0 = Math.max(0, Math.round(box.x));
  const y0 = Math.max(0, Math.round(box.y));
  const x1 = Math.min(raw.width, Math.round(box.x + box.width));
  const y1 = Math.min(raw.height, Math.round(box.y + box.height));

  for (let y = y0; y < y1; y += 2) {
    for (let x = x0; x < x1; x += 2) {
      const idx = (y * raw.width + x) * 3;
      const r = raw.data[idx];
      const g = raw.data[idx + 1];
      const b = raw.data[idx + 2];
      const dist = Math.sqrt((r - bgR) ** 2 + (g - bgG) ** 2 + (b - bgB) ** 2);
      pixels.push({ r, g, b, dist });
    }
  }

  // The most-different-from-background pixels are likely text
  pixels.sort((a, b) => b.dist - a.dist);
  const topN = pixels.slice(0, Math.max(1, Math.floor(pixels.length * 0.15)));
  const avgR = topN.reduce((s, p) => s + p.r, 0) / topN.length;
  const avgG = topN.reduce((s, p) => s + p.g, 0) / topN.length;
  const avgB = topN.reduce((s, p) => s + p.b, 0) / topN.length;

  return {
    dominant: hexFromRGB(avgR, avgG, avgB),
    isLight: brightness(avgR, avgG, avgB) > 128,
  };
}

/* ------------------------------------------------------------------ */
/*  Main analysis function                                             */
/* ------------------------------------------------------------------ */

export async function analyzeTemplate(
  imagePath: string,
): Promise<TemplateAnalysis> {
  const absPath = path.isAbsolute(imagePath)
    ? imagePath
    : path.resolve(process.cwd(), imagePath);

  const templateId = path.basename(absPath, path.extname(absPath));

  // Get dimensions
  const meta = await sharp(absPath).metadata();
  const imgW = meta.width!;
  const imgH = meta.height!;

  // Step 1a: OCR with Tesseract.js (worker API, blocks output)
  const worker = await getWorker();
  const ocrResult = await worker.recognize(absPath, {}, { blocks: true });

  type OcrBlock = { text: string; box: Box; confidence: number; lineCount: number };
  const rawBlocks: OcrBlock[] = [];

  for (const block of ocrResult.data.blocks ?? []) {
    if (block.confidence < 60) continue;
    const text = (block.text ?? "").trim();
    if (!text || text.length < 2) continue;

    const { x0, y0, x1, y1 } = block.bbox;

    let lineCount = 0;
    for (const para of block.paragraphs ?? []) {
      lineCount += para.lines?.length ?? 1;
    }

    rawBlocks.push({
      text,
      box: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 },
      confidence: block.confidence,
      lineCount: Math.max(1, lineCount),
    });
  }

  // Step 1b: Expand bounding boxes
  const expanded = rawBlocks.map((b) => ({
    ...b,
    box: expandBox(b.box, imgW, imgH),
  }));

  // Step 1c: Merge overlapping / close regions
  const merged: OcrBlock[] = [];
  const used = new Set<number>();

  for (let i = 0; i < expanded.length; i++) {
    if (used.has(i)) continue;
    let current = expanded[i];
    used.add(i);

    for (let j = i + 1; j < expanded.length; j++) {
      if (used.has(j)) continue;
      if (boxesOverlapOrClose(current.box, expanded[j].box, 20)) {
        current = {
          text: current.text + " " + expanded[j].text,
          box: mergeBoxes(current.box, expanded[j].box),
          confidence: Math.min(current.confidence, expanded[j].confidence),
          lineCount: current.lineCount + expanded[j].lineCount,
        };
        used.add(j);
      }
    }
    merged.push(current);
  }

  // Load raw pixels for color analysis
  const raw = await loadRaw(absPath);

  // Build TextRegion array
  const textRegions: TextRegion[] = merged.map((block, idx) => {
    const { box } = block;

    // Step 1d: Background analysis
    const ring = sampleRing(raw, box, 10);
    const complexity: "simple" | "medium" | "complex" =
      ring.stdDev < 15 ? "simple" : ring.stdDev < 50 ? "medium" : "complex";

    // Step 1e: Text color
    const textCol = sampleRegionDominantColor(
      raw,
      box,
      ring.avgR,
      ring.avgG,
      ring.avgB,
    );

    // Step 1f: Alignment
    const boxCenterX = box.x + box.width / 2;
    const imgCenterX = imgW / 2;
    let alignment: "left" | "center" | "right" = "left";
    if (Math.abs(boxCenterX - imgCenterX) / imgW < 0.1) {
      alignment = "center";
    } else if (box.x / imgW < 0.15) {
      alignment = "left";
    } else if ((imgW - (box.x + box.width)) / imgW < 0.15) {
      alignment = "right";
    }

    // Step 1g: Font size
    const estimatedFontSize = Math.round(box.height / block.lineCount);

    // Step 1h: Relative positions
    const relativePosition = {
      xPercent: +((box.x / imgW) * 100).toFixed(1),
      yPercent: +((box.y / imgH) * 100).toFixed(1),
      widthPercent: +((box.width / imgW) * 100).toFixed(1),
      heightPercent: +((box.height / imgH) * 100).toFixed(1),
    };

    return {
      id: `region-${idx}`,
      boundingBox: {
        x: Math.round(box.x),
        y: Math.round(box.y),
        width: Math.round(box.width),
        height: Math.round(box.height),
      },
      relativePosition,
      detectedText: block.text,
      estimatedFontSize,
      estimatedAlignment: alignment,
      backgroundBehindText: {
        dominantColor: hexFromRGB(ring.avgR, ring.avgG, ring.avgB),
        complexity,
        averageBrightness: Math.round(brightness(ring.avgR, ring.avgG, ring.avgB)),
      },
      textColor: textCol,
    };
  });

  // Safe zones = the largest regions (most likely primary headline areas)
  const safeZones = [...textRegions]
    .sort(
      (a, b) =>
        b.boundingBox.width * b.boundingBox.height -
        a.boundingBox.width * a.boundingBox.height,
    )
    .slice(0, 2);

  // Overall background complexity: sample corners + center (outside text)
  const cornerSamples = [
    sampleRing(raw, { x: 0, y: 0, width: 40, height: 40 }, 0),
    sampleRing(raw, { x: imgW - 40, y: 0, width: 40, height: 40 }, 0),
    sampleRing(raw, { x: 0, y: imgH - 40, width: 40, height: 40 }, 0),
    sampleRing(raw, { x: imgW - 40, y: imgH - 40, width: 40, height: 40 }, 0),
  ];
  const avgStdDev =
    cornerSamples.reduce((s, c) => s + c.stdDev, 0) / cornerSamples.length;
  const backgroundComplexity: "simple" | "medium" | "complex" =
    avgStdDev < 15 ? "simple" : avgStdDev < 50 ? "medium" : "complex";

  return {
    templateId,
    imagePath,
    dimensions: { width: imgW, height: imgH },
    textRegions,
    safeZones,
    backgroundComplexity,
    analyzedAt: new Date().toISOString(),
  };
}
