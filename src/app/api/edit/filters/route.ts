import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";

export interface FilterValues {
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  saturation: number; // -100 to 100
  sharpness: number; // 0 to 100
  blur: number; // 0 to 20
  grayscale: boolean;
  tint: string | null; // hex color or null
}

export const DEFAULT_FILTERS: FilterValues = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  sharpness: 0,
  blur: 0,
  grayscale: false,
  tint: null,
};

function parseDataUrl(dataUrl: string): { buffer: Buffer; mimeType: string } | null {
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
  if (!match) return null;
  return {
    buffer: Buffer.from(match[2], "base64"),
    mimeType: `image/${match[1]}`,
  };
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = hex.replace("#", "").match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return null;
  return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) };
}

export async function POST(request: NextRequest) {
  let body: { imageDataUrl?: string; filters?: Partial<FilterValues> };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { imageDataUrl, filters } = body;
  if (!imageDataUrl) {
    return NextResponse.json({ error: "imageDataUrl is required" }, { status: 400 });
  }

  const parsed = parseDataUrl(imageDataUrl);
  if (!parsed) {
    return NextResponse.json({ error: "Invalid data URL format" }, { status: 400 });
  }

  const f: FilterValues = { ...DEFAULT_FILTERS, ...filters };

  try {
    let pipeline = sharp(parsed.buffer);

    // Brightness and contrast via linear transform: output = a * input + b
    // brightness: map -100..100 to multiplier 0.5..1.5
    // contrast: map -100..100 to multiplier 0.5..1.5
    const brightnessMultiplier = 1 + f.brightness / 200;
    const contrastMultiplier = 1 + f.contrast / 200;
    const a = brightnessMultiplier * contrastMultiplier;
    const b = (brightnessMultiplier - 1) * 128;
    if (a !== 1 || b !== 0) {
      pipeline = pipeline.linear(a, b);
    }

    // Saturation via modulate
    if (f.saturation !== 0) {
      const satFactor = 1 + f.saturation / 100;
      pipeline = pipeline.modulate({ saturation: Math.max(0, satFactor) });
    }

    // Grayscale
    if (f.grayscale) {
      pipeline = pipeline.grayscale();
    }

    // Blur (sigma-based)
    if (f.blur > 0) {
      const sigma = f.blur * 0.5 + 0.3;
      pipeline = pipeline.blur(sigma);
    }

    // Sharpen
    if (f.sharpness > 0) {
      const sigma = 1 + (f.sharpness / 100) * 3;
      pipeline = pipeline.sharpen({ sigma });
    }

    // Tint overlay: composite a semi-transparent color layer
    if (f.tint) {
      const rgb = hexToRgb(f.tint);
      if (rgb) {
        const meta = await sharp(parsed.buffer).metadata();
        const w = meta.width ?? 1200;
        const h = meta.height ?? 630;
        const overlay = await sharp({
          create: {
            width: w,
            height: h,
            channels: 4,
            background: { r: rgb.r, g: rgb.g, b: rgb.b, alpha: 0.3 },
          },
        })
          .png()
          .toBuffer();

        pipeline = pipeline.composite([{ input: overlay, blend: "over" }]);
      }
    }

    const outputBuffer = await pipeline.png().toBuffer();
    const base64 = outputBuffer.toString("base64");

    return NextResponse.json({
      imageDataUrl: `data:image/png;base64,${base64}`,
    });
  } catch (err) {
    console.error("[edit/filters] Error:", err);
    return NextResponse.json(
      { error: "Filter processing failed" },
      { status: 500 },
    );
  }
}
