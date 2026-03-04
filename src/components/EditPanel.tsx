"use client";

import { useState, useCallback, useRef, useEffect } from "react";

export interface FilterValues {
  brightness: number;
  contrast: number;
  saturation: number;
  sharpness: number;
  blur: number;
  grayscale: boolean;
  tint: string | null;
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

export type EditOperation = "idle" | "filters" | "crop" | "bg-remove" | "upscale";

interface EditPanelProps {
  hasBackground: boolean;
  isApiConfigured: boolean | null;
  onApplyFilters: (filters: FilterValues) => Promise<void>;
  onStartCrop: () => void;
  onRemoveBackground: () => void;
  onUpscale: () => void;
  activeOperation: EditOperation;
  operationProgress: string | null;
}

const TINT_PRESETS = [
  { color: null, label: "None" },
  { color: "#1a2744", label: "Navy" },
  { color: "#3d7a8a", label: "Teal" },
  { color: "#6b8f5e", label: "Sage" },
  { color: "#d4737a", label: "Coral" },
  { color: "#f5c542", label: "Gold" },
  { color: "#7c3aed", label: "Violet" },
];

export default function EditPanel({
  hasBackground,
  isApiConfigured,
  onApplyFilters,
  onStartCrop,
  onRemoveBackground,
  onUpscale,
  activeOperation,
  operationProgress,
}: EditPanelProps) {
  const [filters, setFilters] = useState<FilterValues>(DEFAULT_FILTERS);
  const [filtersApplying, setFiltersApplying] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isEditing = activeOperation !== "idle";
  const isBusy = isEditing || filtersApplying;

  const handleFilterChange = useCallback(
    (key: keyof FilterValues, value: number | boolean | string | null) => {
      setFilters((prev) => {
        const next = { ...prev, [key]: value };
        return next;
      });
    },
    [],
  );

  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const applyFiltersRef = useRef(onApplyFilters);
  applyFiltersRef.current = onApplyFilters;

  const scheduleApply = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setFiltersApplying(true);
      try {
        await applyFiltersRef.current(filtersRef.current);
      } finally {
        setFiltersApplying(false);
      }
    }, 400);
  }, []);

  const handleSliderChange = useCallback(
    (key: keyof FilterValues, value: number) => {
      handleFilterChange(key, value);
      scheduleApply();
    },
    [handleFilterChange, scheduleApply],
  );

  const handleToggle = useCallback(
    (key: "grayscale", value: boolean) => {
      handleFilterChange(key, value);
      scheduleApply();
    },
    [handleFilterChange, scheduleApply],
  );

  const handleTintChange = useCallback(
    (color: string | null) => {
      handleFilterChange("tint", color);
      scheduleApply();
    },
    [handleFilterChange, scheduleApply],
  );

  const handleResetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setFiltersApplying(true);
    applyFiltersRef.current(DEFAULT_FILTERS).finally(() => setFiltersApplying(false));
  }, []);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const filtersChanged =
    filters.brightness !== 0 ||
    filters.contrast !== 0 ||
    filters.saturation !== 0 ||
    filters.sharpness !== 0 ||
    filters.blur !== 0 ||
    filters.grayscale ||
    filters.tint !== null;

  if (!hasBackground) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="mb-3 rounded-full bg-gray-100 p-3">
          <svg className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
          </svg>
        </div>
        <p className="text-sm font-medium text-gray-500">Generate a background first</p>
        <p className="mt-1 text-xs text-gray-400">Editing tools become available after AI generation</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Progress indicator */}
      {operationProgress && (
        <div className="flex items-center gap-2 rounded-md bg-blue-50 px-3 py-2">
          <svg className="h-4 w-4 animate-spin text-blue-600" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
            <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="currentColor" className="opacity-75" />
          </svg>
          <span className="text-xs font-medium text-blue-700">{operationProgress}</span>
        </div>
      )}

      {/* Quick Actions */}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
          Quick Actions
        </h4>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onStartCrop}
            disabled={isBusy}
            className="flex items-center gap-1.5 rounded-md border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-40"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 3.75H6A2.25 2.25 0 0 0 3.75 6v1.5M16.5 3.75H18A2.25 2.25 0 0 1 20.25 6v1.5m0 9V18A2.25 2.25 0 0 1 18 20.25h-1.5m-9 0H6A2.25 2.25 0 0 1 3.75 18v-1.5" />
            </svg>
            Crop
          </button>
          <button
            onClick={onRemoveBackground}
            disabled={isBusy}
            className="flex items-center gap-1.5 rounded-md border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-40"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Remove BG
          </button>
          <button
            onClick={onUpscale}
            disabled={isBusy || isApiConfigured === false}
            className="col-span-2 flex items-center justify-center gap-1.5 rounded-md border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-40"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
            </svg>
            AI Enhance Quality
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3 border-t border-gray-100 pt-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Adjustments
          </h4>
          {filtersChanged && (
            <button
              onClick={handleResetFilters}
              disabled={filtersApplying}
              className="text-[11px] font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50"
            >
              Reset
            </button>
          )}
        </div>

        <FilterSlider
          label="Brightness"
          value={filters.brightness}
          min={-100}
          max={100}
          onChange={(v) => handleSliderChange("brightness", v)}
          disabled={isBusy}
        />
        <FilterSlider
          label="Contrast"
          value={filters.contrast}
          min={-100}
          max={100}
          onChange={(v) => handleSliderChange("contrast", v)}
          disabled={isBusy}
        />
        <FilterSlider
          label="Saturation"
          value={filters.saturation}
          min={-100}
          max={100}
          onChange={(v) => handleSliderChange("saturation", v)}
          disabled={isBusy}
        />
        <FilterSlider
          label="Sharpness"
          value={filters.sharpness}
          min={0}
          max={100}
          onChange={(v) => handleSliderChange("sharpness", v)}
          disabled={isBusy}
        />
        <FilterSlider
          label="Blur"
          value={filters.blur}
          min={0}
          max={20}
          onChange={(v) => handleSliderChange("blur", v)}
          disabled={isBusy}
        />

        {/* Grayscale toggle */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-gray-600">Grayscale</span>
          <button
            onClick={() => handleToggle("grayscale", !filters.grayscale)}
            disabled={isBusy}
            className={`relative h-5 w-9 rounded-full transition-colors ${
              filters.grayscale ? "bg-gray-900" : "bg-gray-300"
            } disabled:opacity-50`}
          >
            <span
              className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${
                filters.grayscale ? "translate-x-4" : ""
              }`}
            />
          </button>
        </div>

        {/* Tint presets */}
        <div>
          <span className="mb-1.5 block text-xs font-medium text-gray-600">Color Tint</span>
          <div className="flex flex-wrap gap-1.5">
            {TINT_PRESETS.map((preset) => (
              <button
                key={preset.label}
                onClick={() => handleTintChange(preset.color)}
                disabled={isBusy}
                className={`flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors disabled:opacity-50 ${
                  filters.tint === preset.color
                    ? "border-gray-900 bg-gray-900 text-white"
                    : "border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                {preset.color && (
                  <span
                    className="inline-block h-3 w-3 rounded-full border border-white/20"
                    style={{ backgroundColor: preset.color }}
                  />
                )}
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function FilterSlider({
  label,
  value,
  min,
  max,
  onChange,
  disabled,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  disabled: boolean;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-medium text-gray-600">{label}</span>
        <span className="text-xs tabular-nums text-gray-400">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        disabled={disabled}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-gray-200 accent-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
      />
    </div>
  );
}
