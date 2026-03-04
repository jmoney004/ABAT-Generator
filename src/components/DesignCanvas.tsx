"use client";

import type { RefObject } from "react";
import type { Article } from "@/lib/types";
import type { DesignState, GenerationState } from "./DesignWorkspace";

export type SaveStatus = "idle" | "saving" | "saved";

interface DesignCanvasProps {
  article: Article;
  design: DesignState;
  generation: GenerationState;
  saveStatus: SaveStatus;
  canvasRef: RefObject<HTMLDivElement | null>;
  onDownload: () => void;
  onSave: () => void;
}

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max) + "\u2026" : text;
}

export default function DesignCanvas({
  article,
  design,
  generation,
  saveStatus,
  canvasRef,
  onDownload,
  onSave,
}: DesignCanvasProps) {
  const {
    backgroundUrl,
    logoUrl,
    textPosition,
    overlayOpacity,
    showLogo,
    showSummary,
    editedTitle,
    editedSummary,
  } = design;

  const isGenerating = generation.status === "generating";
  const hasBackground = !!backgroundUrl;

  const displayTitle = editedTitle || article.title;
  const displaySummary = editedSummary || article.summary || "";

  const textPositionClasses: Record<typeof textPosition, string> = {
    "bottom-left": "absolute inset-x-0 bottom-0 px-8 pb-8 pt-24",
    center: "absolute inset-0 flex flex-col items-center justify-center px-8 text-center",
    "top-left": "absolute inset-x-0 top-0 px-8 pt-8 pb-24",
  };

  const overlayGradient: Record<typeof textPosition, string> = {
    "bottom-left": `linear-gradient(to top, rgba(0,0,0,${overlayOpacity}) 0%, rgba(0,0,0,${overlayOpacity * 0.5}) 60%, transparent 100%)`,
    center: `linear-gradient(rgba(0,0,0,${overlayOpacity * 0.6}), rgba(0,0,0,${overlayOpacity * 0.6}))`,
    "top-left": `linear-gradient(to bottom, rgba(0,0,0,${overlayOpacity}) 0%, rgba(0,0,0,${overlayOpacity * 0.5}) 60%, transparent 100%)`,
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
          Preview
        </h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">1200 &times; 630</span>
          <button
            onClick={onSave}
            disabled={!hasBackground || saveStatus === "saving" || saveStatus === "saved"}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              saveStatus === "saved"
                ? "bg-green-600 text-white"
                : "bg-gray-900 text-white hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed"
            }`}
          >
            {saveStatus === "saving" ? (
              <>
                <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                  <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="currentColor" className="opacity-75" />
                </svg>
                Saving&hellip;
              </>
            ) : saveStatus === "saved" ? (
              <>
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
                Saved
              </>
            ) : (
              <>
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z" />
                </svg>
                Save
              </>
            )}
          </button>
          <button
            onClick={onDownload}
            disabled={!hasBackground}
            className="inline-flex items-center gap-1.5 rounded-md bg-gray-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            Download
          </button>
        </div>
      </div>

      <div
        ref={canvasRef}
        className="relative aspect-[1200/630] w-full overflow-hidden rounded-lg border border-gray-200 shadow-sm bg-gray-900"
      >
        {hasBackground && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={backgroundUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}

        {hasBackground && (
          <div
            className="absolute inset-0"
            style={{ background: overlayGradient[textPosition] }}
          />
        )}

        {showLogo && hasBackground && (
          <div className="absolute right-5 top-5 z-10">
            {logoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={logoUrl}
                alt="ABTC"
                className="h-8 w-auto drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]"
              />
            ) : (
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-white/10 text-xs font-bold text-white/70">
                  A
                </div>
                <span className="text-sm font-semibold tracking-wide text-white/70">
                  ABTC
                </span>
              </div>
            )}
          </div>
        )}

        {hasBackground && (
          <div className="absolute left-8 top-5 z-10">
            <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-white/90 backdrop-blur-sm">
              | {article.sourceCategory.toUpperCase()} |
            </span>
          </div>
        )}

        {hasBackground && (
          <div className={`${textPositionClasses[textPosition]} z-10`}>
            <p className="mb-2 text-xs font-medium tracking-widest text-white/60">
              {formatShortDate(article.publishedAt)}
            </p>
            <h3
              className="max-w-[85%] text-2xl font-bold leading-tight text-white sm:text-3xl"
              style={{ textShadow: "0 2px 8px rgba(0,0,0,0.3)" }}
            >
              {truncate(displayTitle, 120)}
            </h3>
            {showSummary && displaySummary && (
              <p className="mt-3 max-w-[75%] text-sm leading-relaxed text-white/70">
                {truncate(displaySummary, 150)}
              </p>
            )}
          </div>
        )}

        {isGenerating && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-gray-900/90 backdrop-blur-sm">
            <div className="relative h-12 w-12">
              <div className="absolute inset-0 animate-spin rounded-full border-2 border-white/20 border-t-teal-400" />
            </div>
            <p className="mt-5 text-sm font-medium text-white/90">
              AI designer is creating your background&hellip;
            </p>
            <p className="mt-1.5 text-xs text-white/50">
              Analyzing article context and designing an original composition
            </p>
          </div>
        )}

        {!hasBackground && !isGenerating && (
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="mb-4 rounded-full bg-white/5 p-4">
              <svg className="h-8 w-8 text-white/30" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 0 0-2.455 2.456Z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-white/50">
              {generation.isApiConfigured === false
                ? "Configure your Gemini API key to get started"
                : generation.status === "error"
                  ? "Generation failed \u2014 click Regenerate to try again"
                  : "Click Generate to create an AI-designed background"}
            </p>
            {generation.status === "error" && generation.errorMessage && (
              <p className="mt-2 max-w-sm text-center text-xs text-red-400/70">
                {generation.errorMessage}
              </p>
            )}
          </div>
        )}
      </div>

      <p className="text-center text-xs text-gray-400">
        {isGenerating
          ? "AI designer is crafting a unique background for this article\u2026"
          : generation.status === "done"
            ? "AI-generated background applied \u2014 click Regenerate for a different design"
            : generation.status === "error"
              ? "Generation encountered an issue \u2014 try again"
              : "Backgrounds are created by the AI designer based on your article content"}
      </p>
    </div>
  );
}
