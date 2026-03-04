"use client";

import { useState } from "react";
import type { AssetFile, AssetFolder } from "@/lib/assets";

interface AssetLibraryProps {
  assets: Record<AssetFolder, AssetFile[]>;
  onSelect?: (asset: AssetFile) => void;
  selectedPath?: string | null;
}

const FOLDER_LABELS: Record<AssetFolder, { label: string; description: string }> = {
  backgrounds: {
    label: "Backgrounds",
    description: "Sample background designs for AI-assisted generation",
  },
  references: {
    label: "References",
    description: "Design reference images and mood boards",
  },
  logos: {
    label: "Logos",
    description: "ABTC logo files",
  },
};

const FOLDER_ORDER: AssetFolder[] = ["backgrounds", "references", "logos"];

export default function AssetLibrary({
  assets,
  onSelect,
  selectedPath,
}: AssetLibraryProps) {
  const [activeFolder, setActiveFolder] = useState<AssetFolder>("backgrounds");
  const currentAssets = assets[activeFolder];
  const totalCount = Object.values(assets).reduce((s, f) => s + f.length, 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
          Reference Assets
        </h4>
        <span className="text-xs tabular-nums text-gray-400">
          {totalCount} {totalCount === 1 ? "file" : "files"}
        </span>
      </div>

      {/* Folder tabs */}
      <div className="flex gap-1 rounded-lg bg-gray-100 p-0.5">
        {FOLDER_ORDER.map((folder) => {
          const count = assets[folder].length;
          return (
            <button
              key={folder}
              onClick={() => setActiveFolder(folder)}
              className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                activeFolder === folder
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {FOLDER_LABELS[folder].label}
              {count > 0 && (
                <span className="ml-1 tabular-nums text-gray-400">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Asset grid or empty state */}
      {currentAssets.length > 0 ? (
        <div className="grid grid-cols-3 gap-2">
          {currentAssets.map((asset) => (
            <button
              key={asset.path}
              onClick={() => onSelect?.(asset)}
              className={`group relative aspect-square overflow-hidden rounded-md border transition-all ${
                selectedPath === asset.path
                  ? "border-blue-500 ring-2 ring-blue-500/20"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/assets/${asset.path}`}
                alt={asset.name}
                className="h-full w-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-1.5 pb-1 pt-4 opacity-0 transition-opacity group-hover:opacity-100">
                <p className="truncate text-[10px] font-medium text-white">
                  {asset.name}
                </p>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-gray-300 px-4 py-8 text-center">
          <svg
            className="mx-auto h-8 w-8 text-gray-300"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Z"
            />
          </svg>
          <p className="mt-2 text-xs font-medium text-gray-500">
            No {FOLDER_LABELS[activeFolder].label.toLowerCase()} yet
          </p>
          <p className="mt-1 text-[11px] text-gray-400">
            Drop image files into{" "}
            <code className="rounded bg-gray-100 px-1 py-0.5 text-[11px]">
              assets/{activeFolder}/
            </code>
          </p>
        </div>
      )}

      <p className="text-[11px] leading-relaxed text-gray-400">
        {FOLDER_LABELS[activeFolder].description}
      </p>
    </div>
  );
}
