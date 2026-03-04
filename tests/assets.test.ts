import { describe, it, expect } from "vitest";
import { loadAllAssets, resolveAssetPath } from "@/lib/assets";

describe("loadAllAssets", () => {
  it("returns an object with backgrounds, references, and logos keys", async () => {
    const assets = await loadAllAssets();
    expect(assets).toHaveProperty("backgrounds");
    expect(assets).toHaveProperty("references");
    expect(assets).toHaveProperty("logos");
  });

  it("finds the sample gradient SVG in backgrounds", async () => {
    const assets = await loadAllAssets();
    const bg = assets.backgrounds.find((a) => a.name === "sample-gradient.svg");
    expect(bg).toBeDefined();
    expect(bg!.extension).toBe(".svg");
    expect(bg!.folder).toBe("backgrounds");
    expect(bg!.path).toBe("backgrounds/sample-gradient.svg");
  });

  it("ignores .gitkeep files", async () => {
    const assets = await loadAllAssets();
    const allFiles = [
      ...assets.backgrounds,
      ...assets.references,
      ...assets.logos,
    ];
    expect(allFiles.every((f) => f.name !== ".gitkeep")).toBe(true);
  });
});

describe("resolveAssetPath", () => {
  it("resolves valid paths", () => {
    const result = resolveAssetPath("backgrounds/test.png");
    expect(result).toContain("assets");
    expect(result).toContain("backgrounds/test.png");
  });

  it("rejects path traversal attempts", () => {
    expect(resolveAssetPath("../../etc/passwd")).toBeNull();
    expect(resolveAssetPath("../secret.txt")).toBeNull();
  });
});
