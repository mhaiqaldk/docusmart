/**
 * Tavily news search client.
 *
 * Tavily (https://tavily.com/) is a search API built for AI apps. We use its
 * `topic: "news"` mode to fetch recent articles for a configurable "area"
 * (e.g. tech industry, AI developments, finance).
 *
 * Env vars:
 *   TAVILY_API_KEY     (required) – key from the Tavily dashboard
 *   DEFAULT_NEWS_AREA  (optional) – area used when the caller doesn't pass one
 */
import { ApiError } from "./api";

/**
 * Preset news areas. Each maps to a search query tuned for that area.
 * Callers can also pass any free-text area/query instead of a preset key.
 */
export const NEWS_AREAS: Record<string, { label: string; query: string }> = {
  tech: { label: "Tech Industry", query: "technology industry news" },
  ai: { label: "AI Developments", query: "artificial intelligence AI developments" },
  business: { label: "Business", query: "business and economy news" },
  finance: { label: "Finance & Markets", query: "financial markets stocks news" },
  startups: { label: "Startups", query: "startup funding and venture capital news" },
  science: { label: "Science", query: "science research breakthroughs" },
  health: { label: "Health", query: "health and medicine news" },
  jobs: { label: "Jobs & Careers", query: "job market hiring and careers news" },
};

/** A single formatted news article. */
export interface NewsArticle {
  title: string;
  /** Short summary/snippet of the article */
  summary: string;
  /** Publisher domain, e.g. "techcrunch.com" */
  source: string;
  url: string;
  /** ISO-8601 date string, or null if Tavily didn't provide one */
  publishedDate: string | null;
  /** Tavily relevance score (0–1) */
  score: number | null;
}

export interface NewsSearchOptions {
  /** Free-text query, e.g. "OpenAI funding". Optional if `area` is given. */
  query?: string;
  /** Preset key (see NEWS_AREAS) or free-text area, e.g. "renewable energy" */
  area?: string;
  /** Only return news from the last N days (1–30, default 7) */
  days?: number;
  /** Number of results (1–20, default 8) */
  maxResults?: number;
}

/** Clamp a number into [min, max], falling back to `def` when not a number. */
function clamp(value: unknown, min: number, max: number, def: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : def;
}

/** Build the final search query from a free-text query and/or an area. */
function buildQuery(query?: string, area?: string): { searchQuery: string; areaLabel: string | null } {
  const q = query?.trim() || "";
  const a = (area?.trim() || (!q ? process.env.DEFAULT_NEWS_AREA || "tech" : "")).toLowerCase();

  const preset = a ? NEWS_AREAS[a] : undefined;
  const areaText = preset ? preset.query : a; // free-text area is used as-is
  const areaLabel = preset ? preset.label : a || null;

  // Combine both when given: e.g. query "funding" + area "ai" → "funding artificial intelligence ..."
  const searchQuery = [q, areaText].filter(Boolean).join(" ").trim();
  return { searchQuery, areaLabel };
}

/** Safely get "example.com" from a URL. */
function domainOf(url?: string): string {
  try {
    return url ? new URL(url).hostname.replace(/^www\./, "") : "Unknown source";
  } catch {
    return "Unknown source";
  }
}

/** Convert Tavily's date (often an RFC-2822 string) to ISO-8601, or null. */
function toIsoDate(value?: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/**
 * Search recent news with Tavily.
 *
 * @throws ApiError 400 for bad input, 503 if no key, 502/504 if Tavily fails.
 */
export async function searchNews(options: NewsSearchOptions) {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) {
    throw new ApiError(503, "SEARCH_NOT_CONFIGURED", "TAVILY_API_KEY is not set on the server.");
  }

  const { searchQuery, areaLabel } = buildQuery(options.query, options.area);
  if (searchQuery.length < 2) {
    throw new ApiError(400, "INVALID_QUERY", "Provide a 'query' or an 'area' (at least 2 characters).");
  }
  if (searchQuery.length > 400) {
    throw new ApiError(400, "INVALID_QUERY", "Search query is too long (max 400 characters).");
  }

  const days = clamp(options.days, 1, 30, 7);
  const maxResults = clamp(options.maxResults, 1, 20, 8);

  let response: Response;
  try {
    response = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        query: searchQuery,
        topic: "news", // news mode → recent articles with published dates
        days, // limit to the last N days
        search_depth: "basic", // cheapest option, good enough for headlines
        max_results: maxResults,
        include_answer: true, // short AI overview of the results
      }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new ApiError(504, "SEARCH_TIMEOUT", "News search timed out. Please try again.");
    }
    console.error("[tavily] Network error:", error);
    throw new ApiError(502, "SEARCH_UNREACHABLE", "Could not reach Tavily.");
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    console.error(`[tavily] HTTP ${response.status}:`, body.slice(0, 500));
    const reason =
      response.status === 401 ? "invalid Tavily API key"
      : response.status === 429 || response.status === 432 ? "Tavily usage limit reached"
      : `Tavily returned HTTP ${response.status}`;
    throw new ApiError(502, "SEARCH_ERROR", `News search failed: ${reason}.`);
  }

  const data = await response.json();

  // Map Tavily's raw results into our clean, documented format.
  const articles: NewsArticle[] = (data.results || []).map(
    (item: { title?: string; content?: string; url?: string; published_date?: string; score?: number }) => {
      const content = (item.content || "").replace(/\s+/g, " ").trim();
      return {
        title: item.title?.trim() || "Untitled article",
        summary: content ? (content.length > 400 ? content.slice(0, 397) + "..." : content) : "No summary available.",
        source: domainOf(item.url),
        url: item.url || "",
        publishedDate: toIsoDate(item.published_date),
        score: typeof item.score === "number" ? Math.round(item.score * 100) / 100 : null,
      };
    }
  );

  // Newest first (articles without a date go to the end)
  articles.sort((a, b) => (b.publishedDate || "").localeCompare(a.publishedDate || ""));

  return {
    query: searchQuery,
    area: areaLabel,
    days,
    answer: (data.answer as string | undefined) || null,
    total: articles.length,
    articles,
  };
}
