"use client";

import { useState } from "react";
import Link from "next/link";

// Article structure returned from our /api/news endpoint
interface NewsArticle {
  title: string;
  summary: string;
  source: string;
  url: string;
  publishedDate: string | null; // ISO-8601 date or null
}

interface NewsResponse {
  success: boolean;
  query: string;
  area?: string | null;
  answer?: string;
  articles: NewsArticle[];
  total: number;
  error?: string;
}

// News areas — keys match the presets in lib/tavily.ts (NEWS_AREAS).
// "" means "no area filter" (search the query on its own).
const AREAS = [
  { key: "", label: "Any area" },
  { key: "tech", label: "Tech Industry" },
  { key: "ai", label: "AI Developments" },
  { key: "business", label: "Business" },
  { key: "finance", label: "Finance" },
  { key: "startups", label: "Startups" },
  { key: "science", label: "Science" },
  { key: "health", label: "Health" },
  { key: "jobs", label: "Jobs & Careers" },
];

// Format an ISO date for display, e.g. "Nov 10, 2026"
function formatDate(iso: string | null): string {
  if (!iso) return "Date unknown";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "Date unknown"
    : d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export default function NewsPage() {
  const [query, setQuery] = useState("");
  const [area, setArea] = useState("tech"); // selected news area
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<NewsResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  // Perform the news search by calling our backend API
  // `areaOverride` lets an area chip trigger a search immediately.
  const handleSearch = async (areaOverride?: string) => {
    const q = query.trim();
    const a = areaOverride ?? area;
    // Need at least a query or an area to search
    if (!q && !a) {
      setErrorMsg("Please enter a search term or pick an area.");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");
    setResult(null);

    try {
      const response = await fetch("/api/news", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, area: a }),
      });

      const data: NewsResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to fetch news articles.");
      }

      setResult(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800 p-6 font-sans">
      <div className="max-w-3xl mx-auto">

        {/* Navigation Breadcrumb */}
        <div className="font-mono text-xs text-slate-500 mb-4 flex gap-2 items-center">
          <Link href="/" className="hover:text-blue-600 transition">Home</Link>
          <span>/</span>
          <span className="text-slate-700 font-medium">News Search</span>
        </div>

        {/* Page Header */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 mb-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-5">
            {/* News icon */}
            <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 12h6m-6 4h.01M17 16h.01" />
              </svg>
            </div>
            <div>
              <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-slate-900">News Search</h1>
              <p className="text-xs text-slate-400 mt-0.5">Search relevant news by topic or area using Tavily AI</p>
            </div>
          </div>

          {/* Search Input */}
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Optional keywords, e.g. OpenAI, layoffs, funding..."
              className="flex-1 min-w-0 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition"
            />
            <button
              onClick={() => handleSearch()}
              disabled={isLoading}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition flex items-center gap-2 ${
                isLoading
                  ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                  : "bg-blue-600 hover:bg-blue-700 text-white"
              }`}
            >
              {isLoading ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Searching...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  Search
                </>
              )}
            </button>
          </div>

          {/* Area chips: pick the news area (combined with keywords if any) */}
          <div>
            <p className="text-[10px] text-slate-400 font-bold font-mono uppercase tracking-wider mb-2">News Area</p>
            <div className="flex flex-wrap gap-2">
              {AREAS.map(({ key, label }) => (
                <button
                  key={key || "any"}
                  disabled={isLoading}
                  onClick={() => {
                    setArea(key);
                    // Search right away, unless "Any area" was picked with no keywords
                    if (key || query.trim()) handleSearch(key);
                  }}
                  className={`text-xs border px-3 py-1.5 rounded-lg font-medium transition ${
                    area === key
                      ? "bg-blue-600 border-blue-600 text-white"
                      : "bg-slate-100 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 border-slate-200 text-slate-600"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Error Message */}
        {errorMsg && (
          <div className="mb-4 p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm font-medium flex items-start gap-2">
            <svg className="w-4 h-4 text-red-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Loading Skeleton */}
        {isLoading && (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl border border-slate-200 p-5 animate-pulse">
                <div className="h-4 bg-slate-200 rounded w-3/4 mb-3" />
                <div className="h-3 bg-slate-100 rounded w-full mb-2" />
                <div className="h-3 bg-slate-100 rounded w-5/6 mb-4" />
                <div className="flex gap-3">
                  <div className="h-3 bg-slate-100 rounded w-24" />
                  <div className="h-3 bg-slate-100 rounded w-20" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Results */}
        {result && !isLoading && (
          <div>
            {/* Results Header */}
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-800">
                  {result.total} articles found{result.area ? ` in ${result.area}` : ""} for &ldquo;{result.query}&rdquo;
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">Powered by Tavily Search API</p>
              </div>
            </div>

            {/* AI Answer Box (if available) */}
            {result.answer && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-5">
                <div className="flex items-center gap-2 mb-2">
                  <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <span className="text-xs font-bold font-mono uppercase tracking-wider text-emerald-700">AI Summary</span>
                </div>
                <p className="text-sm text-emerald-900 leading-relaxed">{result.answer}</p>
              </div>
            )}

            {/* Article Cards */}
            <div className="space-y-4">
              {result.articles.map((article, idx) => (
                <a
                  key={idx}
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block bg-white rounded-xl border border-slate-200 hover:border-blue-300 p-5 transition shadow-sm hover:shadow-md group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition leading-snug flex-1">
                      {article.title}
                    </h3>
                    {/* External link icon */}
                    <svg className="w-4 h-4 text-slate-300 group-hover:text-blue-400 shrink-0 mt-0.5 transition" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </div>

                  {/* Snippet */}
                  <p className="text-xs text-slate-500 mt-2 leading-relaxed line-clamp-3">
                    {article.summary}
                  </p>

                  {/* Meta info: source + date */}
                  <div className="flex items-center gap-3 mt-3 pt-3 border-t border-slate-100">
                    <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                      {article.source}
                    </span>
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      {formatDate(article.publishedDate)}
                    </span>
                  </div>
                </a>
              ))}
            </div>

            {/* No results */}
            {result.articles.length === 0 && (
              <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
                <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 mx-auto mb-3">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <p className="text-sm font-bold text-slate-700">No articles found</p>
                <p className="text-xs text-slate-400 mt-1">Try a different search term or topic.</p>
              </div>
            )}
          </div>
        )}

      </div>
    </main>
  );
}
