/**
 * /api/news — Feature 2: Tavily news search for a configurable area
 *
 * GET  /api/news?query=OpenAI&area=ai&days=7&max=8
 * GET  /api/news?area=tech                     (area only)
 * GET  /api/news?areas=list                    (list preset areas)
 * POST /api/news   body: { "query": "...", "area": "ai", "days": 7, "maxResults": 8 }
 *
 * `area` is either a preset key (tech, ai, business, finance, startups,
 * science, health, jobs) or any free text, e.g. "renewable energy".
 * If neither query nor area is given, DEFAULT_NEWS_AREA (default "tech") is used.
 *
 * Response (200):
 * {
 *   "success": true, "query": "...", "area": "AI Developments", "days": 7,
 *   "answer": "short AI overview", "total": 8,
 *   "articles": [{ "title", "summary", "source", "url", "publishedDate", "score" }]
 * }
 */
import { NextRequest, NextResponse } from "next/server";
import { ApiError, handleRouteError } from "@/lib/api";
import { NEWS_AREAS, searchNews } from "@/lib/tavily";

export const runtime = "nodejs";
// Always fetch fresh news — never cache this route.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;

    // Helper: list the preset areas so clients can build a picker
    if (params.get("areas") === "list") {
      return NextResponse.json({
        success: true,
        areas: Object.entries(NEWS_AREAS).map(([key, v]) => ({ key, label: v.label })),
      });
    }

    const result = await searchNews({
      query: params.get("query") ?? params.get("q") ?? undefined,
      area: params.get("area") ?? undefined,
      days: params.has("days") ? Number(params.get("days")) : undefined,
      maxResults: params.has("max") ? Number(params.get("max")) : undefined,
    });
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    return handleRouteError(error, "news");
  }
}

export async function POST(request: NextRequest) {
  try {
    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      throw new ApiError(400, "INVALID_JSON", "Request body must be valid JSON.");
    }

    const result = await searchNews({
      query: typeof body.query === "string" ? body.query : undefined,
      area: typeof body.area === "string" ? body.area : undefined,
      days: body.days as number | undefined,
      maxResults: (body.maxResults ?? body.max) as number | undefined,
    });
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    return handleRouteError(error, "news");
  }
}
