import { registerFont } from "canvas";
import path from "path";
import fs from "fs";

let loaded = false;

/**
 * Register project fonts with node-canvas. Call once before any canvas text operations.
 * Uses Inter (or Arial fallback) stored in the fonts/ directory.
 */
export function ensureFontsLoaded(): void {
  if (loaded) return;

  const fontsDir = path.join(process.cwd(), "fonts");

  const boldPath = path.join(fontsDir, "Inter-Bold.ttf");
  const regularPath = path.join(fontsDir, "Inter-Regular.ttf");

  if (fs.existsSync(boldPath)) {
    registerFont(boldPath, { family: "Inter", weight: "bold" });
  }

  if (fs.existsSync(regularPath)) {
    registerFont(regularPath, { family: "Inter", weight: "normal" });
  }

  loaded = true;
}
