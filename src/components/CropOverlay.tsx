"use client";

import { useState, useCallback } from "react";
import Cropper from "react-easy-crop";
import type { Area, Point } from "react-easy-crop";

interface CropOverlayProps {
  imageUrl: string;
  onConfirm: (croppedArea: Area) => void;
  onCancel: () => void;
}

const ASPECT_PRESETS: { label: string; value: number | null }[] = [
  { label: "Free", value: null },
  { label: "16:9", value: 16 / 9 },
  { label: "1:1", value: 1 },
  { label: "4:3", value: 4 / 3 },
  { label: "9:16", value: 9 / 16 },
];

export default function CropOverlay({ imageUrl, onConfirm, onCancel }: CropOverlayProps) {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [aspect, setAspect] = useState<number | undefined>(16 / 9);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  const onCropComplete = useCallback((_croppedArea: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleConfirm = () => {
    if (croppedAreaPixels) {
      onConfirm(croppedAreaPixels);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gray-900">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3">
        <button
          onClick={onCancel}
          className="rounded-md px-3 py-1.5 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          Cancel
        </button>
        <h3 className="text-sm font-semibold text-white">Crop Image</h3>
        <button
          onClick={handleConfirm}
          className="rounded-md bg-white px-3 py-1.5 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-100"
        >
          Apply
        </button>
      </div>

      {/* Crop area */}
      <div className="relative flex-1">
        <Cropper
          image={imageUrl}
          crop={crop}
          zoom={zoom}
          aspect={aspect}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={onCropComplete}
          showGrid
        />
      </div>

      {/* Controls */}
      <div className="shrink-0 border-t border-white/10 px-4 py-3">
        <div className="mx-auto flex max-w-lg flex-col gap-3">
          {/* Aspect ratio presets */}
          <div className="flex items-center justify-center gap-2">
            {ASPECT_PRESETS.map((preset) => (
              <button
                key={preset.label}
                onClick={() => setAspect(preset.value ?? undefined)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  (aspect === undefined && preset.value === null) ||
                  aspect === preset.value
                    ? "bg-white text-gray-900"
                    : "bg-white/10 text-white/70 hover:bg-white/20"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Zoom slider */}
          <div className="flex items-center gap-3">
            <span className="text-xs text-white/50">Zoom</span>
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="h-1 flex-1 cursor-pointer appearance-none rounded-full bg-white/20 accent-white"
            />
            <span className="w-8 text-right text-xs tabular-nums text-white/50">
              {zoom.toFixed(1)}x
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
