"use client";

import { useState, useMemo } from "react";
import type { Article, SourceCategory, ContentCategory } from "@/lib/types";
import { SOURCE_CATEGORIES, CONTENT_CATEGORIES } from "@/lib/types";
import {
  filterBySourceCategory,
  filterByContentCategory,
} from "@/lib/articles-client";
import CategoryBar from "./CategoryBar";
import ArticleCard from "./ArticleCard";
import SavedImagesGallery from "./SavedImagesGallery";

const CONTENT_OPTIONS = ["All", ...CONTENT_CATEGORIES] as const;
type ContentOption = (typeof CONTENT_OPTIONS)[number];

interface BrowsePageProps {
  articles: Article[];
}

export default function BrowsePage({ articles }: BrowsePageProps) {
  const [sourceCategory, setSourceCategory] = useState<SourceCategory>("All");
  const [contentOption, setContentOption] = useState<ContentOption>("All");
  const [galleryOpen, setGalleryOpen] = useState(false);

  const bySource = useMemo(
    () => filterBySourceCategory(articles, sourceCategory),
    [articles, sourceCategory],
  );

  const filtered = useMemo(() => {
    if (contentOption === "All") return bySource;
    return filterByContentCategory(bySource, contentOption as ContentCategory);
  }, [bySource, contentOption]);

  const sourceCounts = useMemo(() => {
    const counts: Record<string, number> = { All: articles.length };
    for (const a of articles) {
      counts[a.sourceCategory] = (counts[a.sourceCategory] ?? 0) + 1;
    }
    return counts;
  }, [articles]);

  const contentCounts = useMemo(() => {
    const counts: Record<string, number> = { All: bySource.length };
    for (const a of bySource) {
      for (const c of a.contentCategories) {
        counts[c] = (counts[c] ?? 0) + 1;
      }
    }
    return counts;
  }, [bySource]);

  const handleSourceSelect = (cat: SourceCategory) => {
    setSourceCategory(cat);
    setContentOption("All");
  };

  return (
    <>
      <nav className="sticky top-0 z-10 space-y-2.5 border-b border-gray-200 bg-white/95 py-3 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <CategoryBar
            label="Source"
            categories={SOURCE_CATEGORIES}
            selected={sourceCategory}
            onSelect={handleSourceSelect}
            counts={sourceCounts}
          />
        </div>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <CategoryBar
            label="Topic"
            categories={CONTENT_OPTIONS}
            selected={contentOption}
            onSelect={setContentOption}
            counts={contentCounts}
          />
        </div>
      </nav>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-5 flex items-baseline justify-between">
          <p className="text-sm text-gray-500">
            <span className="font-semibold tabular-nums text-gray-900">
              {filtered.length}
            </span>{" "}
            {filtered.length === 1 ? "article" : "articles"}
            {filtered.length < articles.length && (
              <span className="text-gray-400">
                {" "}
                of {articles.length} total
              </span>
            )}
          </p>
          <div className="flex items-center gap-3">
            {(sourceCategory !== "All" || contentOption !== "All") && (
              <button
                onClick={() => {
                  setSourceCategory("All");
                  setContentOption("All");
                }}
                className="text-xs font-medium text-gray-500 hover:text-gray-900"
              >
                Clear filters
              </button>
            )}
            <button
              onClick={() => setGalleryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm transition-colors hover:bg-gray-50"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z"
                />
              </svg>
              Saved Images
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="py-16 text-center">
            <p className="text-lg font-medium text-gray-400">
              No articles match this filter combination.
            </p>
            <button
              onClick={() => {
                setSourceCategory("All");
                setContentOption("All");
              }}
              className="mt-3 text-sm font-medium text-blue-600 hover:text-blue-800"
            >
              Reset all filters
            </button>
          </div>
        )}
      </section>

      <SavedImagesGallery
        open={galleryOpen}
        onClose={() => setGalleryOpen(false)}
      />
    </>
  );
}
