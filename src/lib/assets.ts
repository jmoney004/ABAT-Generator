import { readdir, stat } from "fs/promises";
import path from "path";

const ASSETS_ROOT = path.join(process.cwd(), "assets");

const IMAGE_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".svg",
]);

export interface AssetFile {
  name: string;
  path: string;
  folder: string;
  extension: string;
  sizeBytes: number;
}

export type AssetFolder = "backgrounds" | "references" | "logos";

const ASSET_FOLDERS: AssetFolder[] = ["backgrounds", "references", "logos"];

/**
 * Scan a single asset subfolder for image files.
 */
async function scanFolder(folder: AssetFolder): Promise<AssetFile[]> {
  const dir = path.join(ASSETS_ROOT, folder);
  const files: AssetFile[] = [];

  try {
    const entries = await readdir(dir);
    for (const entry of entries) {
      const ext = path.extname(entry).toLowerCase();
      if (!IMAGE_EXTENSIONS.has(ext)) continue;

      const filePath = path.join(dir, entry);
      const fileStat = await stat(filePath);
      if (!fileStat.isFile()) continue;

      files.push({
        name: entry,
        path: `${folder}/${entry}`,
        folder,
        extension: ext,
        sizeBytes: fileStat.size,
      });
    }
  } catch {
    // Folder doesn't exist or can't be read
  }

  return files.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Load all image assets from every asset subfolder.
 */
export async function loadAllAssets(): Promise<Record<AssetFolder, AssetFile[]>> {
  const result = {} as Record<AssetFolder, AssetFile[]>;
  for (const folder of ASSET_FOLDERS) {
    result[folder] = await scanFolder(folder);
  }
  return result;
}

/**
 * Resolve an asset path to an absolute file path.
 * Returns null if the path escapes the assets directory.
 */
export function resolveAssetPath(relativePath: string): string | null {
  const resolved = path.resolve(ASSETS_ROOT, relativePath);
  if (!resolved.startsWith(ASSETS_ROOT)) return null;
  return resolved;
}
