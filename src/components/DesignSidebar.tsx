"use client";

import { useState } from "react";
import type { Article } from "@/lib/types";
import type {
  DesignState,
  GenerationState,
  ChatState,
  TextPosition,
} from "./DesignWorkspace";
import ChatPanel from "./ChatPanel";
import EditPanel from "./EditPanel";
import type { FilterValues, EditOperation } from "./EditPanel";

interface DesignSidebarProps {
  article: Article;
  design: DesignState;
  generation: GenerationState;
  chat: ChatState;
  onDesignChange: <K extends keyof DesignState>(
    key: K,
    value: DesignState[K],
  ) => void;
  onClearBackground: () => void;
  onResetText: () => void;
  onGenerate: () => void;
  onDownload: () => void;
  onChatSend: (message: string) => void;
  onApplyFilters: (filters: FilterValues) => Promise<void>;
  onStartCrop: () => void;
  onRemoveBackground: () => void;
  onUpscale: () => void;
  editOperation: EditOperation;
  editProgress: string | null;
}

type Tab = "design" | "edit" | "chat";

const POSITION_OPTIONS: { value: TextPosition; label: string }[] = [
  { value: "bottom-left", label: "Bottom" },
  { value: "center", label: "Center" },
  { value: "top-left", label: "Top" },
];

export default function DesignSidebar({
  article,
  design,
  generation,
  chat,
  onDesignChange,
  onClearBackground,
  onResetText,
  onGenerate,
  onDownload,
  onChatSend,
  onApplyFilters,
  onStartCrop,
  onRemoveBackground,
  onUpscale,
  editOperation,
  editProgress,
}: DesignSidebarProps) {
  const [tab, setTab] = useState<Tab>("design");

  const textIsEdited =
    design.editedTitle !== article.title ||
    design.editedSummary !== (article.summary ?? "");

  return (
    <aside className="flex max-h-[calc(100vh-8rem)] flex-col rounded-lg border border-gray-200 bg-white">
      {/* Tab header */}
      <div className="flex shrink-0 border-b border-gray-200">
        {(
          [
            { key: "design" as Tab, label: "Design" },
            { key: "edit" as Tab, label: "Edit" },
            { key: "chat" as Tab, label: "AI Chat" },
          ]
        ).map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
              tab === key
                ? "border-b-2 border-gray-900 text-gray-900"
                : "text-gray-400 hover:text-gray-600"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto p-5">
        {tab === "design" && (
          <div className="space-y-5">
            {/* AI Generation */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                AI Designer
              </h4>

              <p className="text-xs text-gray-500 leading-relaxed">
                The AI analyzes your article and creates an original background
                inspired by the ABTC brand. Each generation is unique.
              </p>

              {generation.isApiConfigured === false && (
                <div className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-700">
                  <p className="font-medium">API key not configured</p>
                  <p className="mt-0.5 text-amber-600">
                    Add{" "}
                    <code className="rounded bg-amber-100 px-1">
                      GEMINI_API_KEY
                    </code>{" "}
                    to{" "}
                    <code className="rounded bg-amber-100 px-1">.env.local</code>{" "}
                    to enable AI.
                  </p>
                </div>
              )}

              {generation.status === "error" && generation.errorMessage && (
                <div className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">
                  <p className="font-medium">Generation failed</p>
                  <p className="mt-0.5 text-red-600">
                    {generation.errorMessage}
                  </p>
                </div>
              )}

              {generation.status === "done" && (
                <div className="rounded-md bg-green-50 px-3 py-2 text-xs text-green-700">
                  Background generated successfully. Click Regenerate for a different design.
                </div>
              )}

              <button
                onClick={onGenerate}
                disabled={
                  generation.isApiConfigured === false ||
                  generation.status === "generating"
                }
                className={`flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-colors ${
                  generation.status === "generating"
                    ? "cursor-wait bg-gray-900 text-white opacity-70"
                    : generation.isApiConfigured === false
                      ? "cursor-not-allowed bg-gray-900 text-white opacity-40"
                      : "bg-gray-900 text-white hover:bg-gray-800"
                }`}
              >
                {generation.status === "generating" ? (
                  <>
                    <Spinner /> Designing&hellip;
                  </>
                ) : generation.status === "done" ? (
                  <>
                    <RegenerateIcon /> Regenerate
                  </>
                ) : (
                  <>
                    <SparkleIcon /> Generate Background
                  </>
                )}
              </button>
            </div>

            {/* Background status */}
            {design.backgroundUrl && (
              <div className="flex items-center justify-between rounded-md bg-gray-50 px-3 py-2">
                <span className="text-xs text-gray-500">
                  AI background applied
                </span>
                <button
                  onClick={onClearBackground}
                  className="text-xs font-medium text-red-600 hover:text-red-800"
                >
                  Clear
                </button>
              </div>
            )}

            {/* Text Content */}
            <div className="space-y-3 border-t border-gray-100 pt-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Text Content
                </h4>
                {textIsEdited && (
                  <button
                    onClick={onResetText}
                    className="text-[11px] font-medium text-blue-600 hover:text-blue-800"
                  >
                    Reset to original
                  </button>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Headline
                </label>
                <textarea
                  value={design.editedTitle}
                  onChange={(e) => onDesignChange("editedTitle", e.target.value)}
                  rows={3}
                  className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-400 focus:outline-none"
                  placeholder="Enter headline..."
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Description
                </label>
                <textarea
                  value={design.editedSummary}
                  onChange={(e) =>
                    onDesignChange("editedSummary", e.target.value)
                  }
                  rows={2}
                  className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-400 focus:outline-none"
                  placeholder="Enter description..."
                />
              </div>
            </div>

            {/* Layout Controls */}
            <div className="space-y-4 border-t border-gray-100 pt-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Layout
              </h4>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-600">
                  Text Position
                </label>
                <div className="flex gap-1.5">
                  {POSITION_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() =>
                        onDesignChange("textPosition", opt.value)
                      }
                      className={`flex-1 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                        design.textPosition === opt.value
                          ? "bg-gray-900 text-white"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {design.backgroundUrl && (
                <div>
                  <label className="mb-1.5 flex items-center justify-between text-xs font-medium text-gray-600">
                    <span>Overlay Darkness</span>
                    <span className="tabular-nums text-gray-400">
                      {Math.round(design.overlayOpacity * 100)}%
                    </span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={Math.round(design.overlayOpacity * 100)}
                    onChange={(e) =>
                      onDesignChange(
                        "overlayOpacity",
                        Number(e.target.value) / 100,
                      )
                    }
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-gray-200 accent-gray-900"
                  />
                </div>
              )}

              <div className="space-y-2">
                <ToggleRow
                  label="Show Logo"
                  checked={design.showLogo}
                  onChange={() =>
                    onDesignChange("showLogo", !design.showLogo)
                  }
                />
                <ToggleRow
                  label="Show Description"
                  checked={design.showSummary}
                  onChange={() =>
                    onDesignChange("showSummary", !design.showSummary)
                  }
                />
              </div>
            </div>

            {/* Download */}
            <div className="border-t border-gray-100 pt-4">
              <button
                onClick={onDownload}
                disabled={!design.backgroundUrl}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"
                  />
                </svg>
                Download Image
              </button>
            </div>
          </div>
        )}

        {tab === "edit" && (
          <EditPanel
            hasBackground={!!design.backgroundUrl}
            isApiConfigured={generation.isApiConfigured}
            onApplyFilters={onApplyFilters}
            onStartCrop={onStartCrop}
            onRemoveBackground={onRemoveBackground}
            onUpscale={onUpscale}
            activeOperation={editOperation}
            operationProgress={editProgress}
          />
        )}

        {tab === "chat" && (
          <ChatPanel
            chat={chat}
            onSend={onChatSend}
            isApiConfigured={generation.isApiConfigured}
          />
        )}
      </div>
    </aside>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex items-center justify-between">
      <span className="text-xs font-medium text-gray-600">{label}</span>
      <button
        onClick={onChange}
        className={`relative h-5 w-9 rounded-full transition-colors ${
          checked ? "bg-gray-900" : "bg-gray-300"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${
            checked ? "translate-x-4" : ""
          }`}
        />
      </button>
    </label>
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="currentColor" className="opacity-75" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 0 0-2.455 2.456Z" />
    </svg>
  );
}

function RegenerateIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  );
}
