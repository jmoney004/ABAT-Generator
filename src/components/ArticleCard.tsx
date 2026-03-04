import type { Article } from "@/lib/types";
import Link from "next/link";

interface ArticleCardProps {
  article: Article;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

const SOURCE_BADGE_STYLES: Record<string, string> = {
  "Press Releases": "bg-blue-50 text-blue-700 ring-blue-600/10",
  News: "bg-amber-50 text-amber-700 ring-amber-600/10",
  "Events & Presentations": "bg-emerald-50 text-emerald-700 ring-emerald-600/10",
};

const CONTENT_TAG_STYLES: Record<string, string> = {
  "Partnerships & Deals": "bg-violet-50 text-violet-600",
  "Funding & Grants": "bg-green-50 text-green-600",
  "Projects & Development": "bg-orange-50 text-orange-600",
  "Regulatory & Approvals": "bg-sky-50 text-sky-600",
  "Technology & Innovation": "bg-indigo-50 text-indigo-600",
  "Corporate & Leadership": "bg-slate-50 text-slate-600",
  Investors: "bg-teal-50 text-teal-600",
  "Media Coverage": "bg-rose-50 text-rose-600",
};

export default function ArticleCard({ article }: ArticleCardProps) {
  const sourceBadge =
    SOURCE_BADGE_STYLES[article.sourceCategory] ??
    "bg-gray-50 text-gray-700 ring-gray-600/10";

  return (
    <article className="group flex flex-col justify-between rounded-lg border border-gray-200 bg-white p-5 transition-all hover:border-gray-300 hover:shadow-md">
      <div>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${sourceBadge}`}
          >
            {article.sourceCategory}
          </span>
          <time
            className="text-xs text-gray-400"
            dateTime={article.publishedAt}
          >
            {formatDate(article.publishedAt)}
          </time>
        </div>

        <a
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-[15px] font-semibold leading-snug text-gray-900 transition-colors group-hover:text-blue-700"
        >
          {article.title}
          <span className="ml-1 inline-block text-gray-300 transition-transform group-hover:translate-x-0.5">
            &#8599;
          </span>
        </a>

        {article.summary && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-gray-500">
            {article.summary}
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-1.5">
          {article.contentCategories.map((cat) => (
            <span
              key={cat}
              className={`rounded px-2 py-0.5 text-[11px] font-medium ${CONTENT_TAG_STYLES[cat] ?? "bg-gray-50 text-gray-500"}`}
            >
              {cat}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 border-t border-gray-100 pt-3">
        <Link
          href={`/design/${article.id}`}
          className="inline-flex items-center gap-1.5 rounded-md bg-gray-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-gray-700"
        >
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0 0 22.5 18.75V5.25A2.25 2.25 0 0 0 20.25 3H3.75A2.25 2.25 0 0 0 1.5 5.25v13.5A2.25 2.25 0 0 0 3.75 21Z"
            />
          </svg>
          Generate Image
        </Link>
      </div>
    </article>
  );
}
