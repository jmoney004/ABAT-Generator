"use client";

import { useState, useEffect, useCallback } from "react";

interface TemplateInfo {
  templateId: string;
  imagePath: string;
  dimensions: { width: number; height: number };
  regionCount: number;
  backgroundComplexity: string;
  hasCleaned: boolean;
  preference: { preferredApproach: string; notes: string } | null;
}

interface GeneratedResult {
  path: string;
  truncated: boolean;
}

interface GeneratedError {
  error: string;
}

type ApproachResult = GeneratedResult | GeneratedError;

function isSuccess(r: ApproachResult): r is GeneratedResult {
  return "path" in r;
}

export default function TemplateComparePage() {
  const [templates, setTemplates] = useState<TemplateInfo[]>([]);
  const [headline, setHeadline] = useState(
    "Global Markets Surge as Fed Signals Rate Cut in Q2 2025",
  );
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState<string | null>(null);
  const [results, setResults] = useState<
    Record<string, Record<string, ApproachResult>>
  >({});

  useEffect(() => {
    fetch("/api/template-compare")
      .then((r) => r.json())
      .then((data: { templates: TemplateInfo[] }) => {
        setTemplates(data.templates);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const generateForTemplate = useCallback(
    async (templateId: string) => {
      setGenerating(templateId);
      try {
        const res = await fetch("/api/template-compare", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "generate",
            templateId,
            headline,
          }),
        });
        const data = await res.json();
        setResults((prev) => ({
          ...prev,
          [templateId]: data.results,
        }));
      } catch {
        // ignore
      }
      setGenerating(null);
    },
    [headline],
  );

  const generateAll = useCallback(async () => {
    for (const t of templates) {
      await generateForTemplate(t.templateId);
    }
  }, [templates, generateForTemplate]);

  const savePreference = useCallback(
    async (templateId: string, approach: string) => {
      await fetch("/api/template-compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_preference",
          templateId,
          preferredApproach: approach,
        }),
      });
      setTemplates((prev) =>
        prev.map((t) =>
          t.templateId === templateId
            ? { ...t, preference: { preferredApproach: approach, notes: "" } }
            : t,
        ),
      );
    },
    [],
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Headline input */}
      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-400">
          Test Headline
        </label>
        <div className="flex gap-3">
          <input
            type="text"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className="flex-1 rounded-md border border-gray-200 px-3 py-2 text-sm text-gray-900 focus:border-gray-400 focus:outline-none"
            placeholder="Enter a test headline..."
          />
          <button
            onClick={generateAll}
            disabled={!!generating}
            className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {generating ? "Generating..." : "Generate All"}
          </button>
        </div>
      </div>

      {templates.length === 0 && (
        <div className="py-12 text-center text-sm text-gray-400">
          No templates with detected text regions. Run the analysis script first.
        </div>
      )}

      {/* Template cards */}
      {templates.map((t) => (
        <TemplateCard
          key={t.templateId}
          template={t}
          results={results[t.templateId]}
          isGenerating={generating === t.templateId}
          onGenerate={() => generateForTemplate(t.templateId)}
          onSelectWinner={(approach) =>
            savePreference(t.templateId, approach)
          }
        />
      ))}
    </div>
  );
}

function TemplateCard({
  template,
  results,
  isGenerating,
  onGenerate,
  onSelectWinner,
}: {
  template: TemplateInfo;
  results?: Record<string, ApproachResult>;
  isGenerating: boolean;
  onGenerate: () => void;
  onSelectWinner: (approach: string) => void;
}) {
  const preferred = template.preference?.preferredApproach;

  return (
    <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3">
        <div>
          <h3 className="font-semibold text-gray-900">{template.templateId}</h3>
          <div className="mt-0.5 flex items-center gap-3 text-xs text-gray-400">
            <span>
              {template.dimensions.width}&times;{template.dimensions.height}
            </span>
            <span>{template.regionCount} text region(s)</span>
            <span
              className={`rounded px-1.5 py-0.5 font-medium ${
                template.backgroundComplexity === "simple"
                  ? "bg-green-50 text-green-700"
                  : template.backgroundComplexity === "medium"
                    ? "bg-amber-50 text-amber-700"
                    : "bg-red-50 text-red-700"
              }`}
            >
              {template.backgroundComplexity}
            </span>
            {preferred && (
              <span className="rounded bg-blue-50 px-1.5 py-0.5 font-medium text-blue-700">
                Winner: Approach {preferred}
              </span>
            )}
          </div>
        </div>
        <button
          onClick={onGenerate}
          disabled={isGenerating}
          className="rounded-md bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-50"
        >
          {isGenerating ? "Generating..." : "Generate"}
        </button>
      </div>

      {/* Comparison grid */}
      <div className="grid grid-cols-3 gap-px bg-gray-100">
        {/* Original */}
        <div className="bg-white p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Original
            </span>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/assets/${template.imagePath.replace("assets/", "")}`}
            alt={template.templateId}
            className="w-full rounded border border-gray-200 object-contain"
            style={{ maxHeight: 300 }}
          />
        </div>

        {/* Approach A */}
        <div className="bg-white p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
              A: Inpainted
            </span>
            {results?.A && isSuccess(results.A) && (
              <button
                onClick={() => onSelectWinner("A")}
                className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  preferred === "A"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-blue-50 hover:text-blue-600"
                }`}
              >
                {preferred === "A" ? "Selected" : "Select"}
              </button>
            )}
          </div>
          {results?.A ? (
            isSuccess(results.A) ? (
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={results.A.path}
                  alt="Approach A"
                  className="w-full rounded border border-gray-200 object-contain"
                  style={{ maxHeight: 300 }}
                />
                {results.A.truncated && (
                  <p className="mt-1 text-[10px] text-amber-600">
                    Text was truncated to fit
                  </p>
                )}
              </div>
            ) : (
              <div className="flex h-40 items-center justify-center rounded border border-red-100 bg-red-50 text-xs text-red-600">
                {results.A.error}
              </div>
            )
          ) : (
            <div className="flex h-40 items-center justify-center rounded border border-dashed border-gray-200 text-xs text-gray-400">
              Click Generate to see result
            </div>
          )}
        </div>

        {/* Approach B */}
        <div className="bg-white p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-600">
              B: Overlay
            </span>
            {results?.B && isSuccess(results.B) && (
              <button
                onClick={() => onSelectWinner("B")}
                className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  preferred === "B"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-blue-50 hover:text-blue-600"
                }`}
              >
                {preferred === "B" ? "Selected" : "Select"}
              </button>
            )}
          </div>
          {results?.B ? (
            isSuccess(results.B) ? (
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={results.B.path}
                  alt="Approach B"
                  className="w-full rounded border border-gray-200 object-contain"
                  style={{ maxHeight: 300 }}
                />
                {results.B.truncated && (
                  <p className="mt-1 text-[10px] text-amber-600">
                    Text was truncated to fit
                  </p>
                )}
              </div>
            ) : (
              <div className="flex h-40 items-center justify-center rounded border border-red-100 bg-red-50 text-xs text-red-600">
                {results.B.error}
              </div>
            )
          ) : (
            <div className="flex h-40 items-center justify-center rounded border border-dashed border-gray-200 text-xs text-gray-400">
              Click Generate to see result
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
