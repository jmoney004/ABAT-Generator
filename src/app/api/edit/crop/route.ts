import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";

export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

function parseDataUrl(dataUrl: string): { buffer: Buffer } | null {
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
  if (!match) return null;
  return { buffer: Buffer.from(match[2], "base64") };
}

export async function POST(request: NextRequest) {
  let body: {
    imageDataUrl?: string;
    crop?: CropArea;
    outputWidth?: number;
    outputHeight?: number;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { imageDataUrl, crop, outputWidth, outputHeight } = body;
  if (!imageDataUrl || !crop) {
    return NextResponse.json(
      { error: "imageDataUrl and crop are required" },
      { status: 400 },
    );
  }

  const parsed = parseDataUrl(imageDataUrl);
  if (!parsed) {
    return NextResponse.json({ error: "Invalid data URL format" }, { status: 400 });
  }

  try {
    const meta = await sharp(parsed.buffer).metadata();
    const imgW = meta.width ?? 1200;
    const imgH = meta.height ?? 630;

    // Clamp crop region to image bounds
    const left = Math.max(0, Math.round(crop.x));
    const top = Math.max(0, Math.round(crop.y));
    const width = Math.min(Math.round(crop.width), imgW - left);
    const height = Math.min(Math.round(crop.height), imgH - top);

    if (width < 1 || height < 1) {
      return NextResponse.json({ error: "Crop area too small" }, { status: 400 });
    }

    let pipeline = sharp(parsed.buffer).extract({ left, top, width, height });

    if (outputWidth && outputHeight) {
      pipeline = pipeline.resize(outputWidth, outputHeight, { fit: "fill" });
    }

    const outputBuffer = await pipeline.png().toBuffer();
    const base64 = outputBuffer.toString("base64");

    return NextResponse.json({
      imageDataUrl: `data:image/png;base64,${base64}`,
      croppedSize: { width, height },
    });
  } catch (err) {
    console.error("[edit/crop] Error:", err);
    return NextResponse.json(
      { error: "Crop processing failed" },
      { status: 500 },
    );
  }
}
