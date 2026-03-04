import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const SAVED_DIR = path.join(process.cwd(), "public/saved");
const MANIFEST_PATH = path.join(process.cwd(), "data/savedImages.json");

export interface SavedImage {
  id: string;
  articleId: string;
  articleTitle: string;
  filename: string;
  savedAt: string;
}

function readManifest(): SavedImage[] {
  if (!fs.existsSync(MANIFEST_PATH)) return [];
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf-8"));
}

function writeManifest(images: SavedImage[]) {
  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(images, null, 2));
}

export async function GET() {
  const images = readManifest();
  return NextResponse.json({ images });
}

export async function POST(request: NextRequest) {
  let body: { imageDataUrl?: string; articleId?: string; articleTitle?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { imageDataUrl, articleId, articleTitle } = body;
  if (!imageDataUrl || !articleId || !articleTitle) {
    return NextResponse.json(
      { error: "imageDataUrl, articleId, and articleTitle are required" },
      { status: 400 },
    );
  }

  const match = imageDataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
  if (!match) {
    return NextResponse.json(
      { error: "Invalid data URL format" },
      { status: 400 },
    );
  }

  const ext = match[1] === "jpeg" || match[1] === "jpg" ? "jpg" : match[1];
  const base64Data = match[2];
  const buffer = Buffer.from(base64Data, "base64");

  fs.mkdirSync(SAVED_DIR, { recursive: true });

  const id = crypto.randomBytes(8).toString("hex");
  const safeTitle = articleTitle
    .replace(/[^a-z0-9]+/gi, "-")
    .slice(0, 40)
    .toLowerCase();
  const filename = `${safeTitle}-${id}.${ext}`;

  fs.writeFileSync(path.join(SAVED_DIR, filename), buffer);

  const entry: SavedImage = {
    id,
    articleId,
    articleTitle,
    filename,
    savedAt: new Date().toISOString(),
  };

  const manifest = readManifest();
  manifest.unshift(entry);
  writeManifest(manifest);

  return NextResponse.json({ saved: entry });
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  const manifest = readManifest();
  const idx = manifest.findIndex((img) => img.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }

  const [removed] = manifest.splice(idx, 1);
  const filePath = path.join(SAVED_DIR, removed.filename);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

  writeManifest(manifest);

  return NextResponse.json({ deleted: true });
}
