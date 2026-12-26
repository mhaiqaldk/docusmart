/**
 * POST /api/summarize  — Feature 1: PDF CV/Resume → LLM summary (JSON)
 *
 * Request:  multipart/form-data with a PDF in the field `file`
 *           e.g. curl -F "file=@resume.pdf" http://localhost:3000/api/summarize
 *
 * Response (200):
 * {
 *   "success": true,
 *   "name": "...", "location": "...", "workExperience": "...",   ← required fields
 *   "summary": "...", "keyTakeaways": [...], "topics": [...],      ← extras
 *   "fileName": "...", "pageCount": 2, "wordCount": 540, "readingTime": 3,
 *   "source": "llm" | "fallback", "model": "...", "isRealAI": true
 * }
 *
 * If the LLM is unavailable, a local heuristic parser is used so the request
 * still succeeds; `source: "fallback"` and `llmError` explain why.
 * Add ?strict=true to get an error response instead of the fallback.
 */
import { NextRequest, NextResponse } from "next/server";
import { ApiError, handleRouteError } from "@/lib/api";
import { generateLocalCvSummary } from "@/lib/fallback";
import { extractPdfText, getPdfFromForm } from "@/lib/pdf";
import { summarizeCv } from "@/lib/openrouter";

// pdf-parse needs Node.js APIs (Buffer, fs), so never run this on the Edge runtime.
export const runtime = "nodejs";
// Give slow free LLMs time to answer when deployed on serverless platforms.
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    // 1. Read the upload (must be multipart/form-data)
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      throw new ApiError(400, "INVALID_FORM", "Request must be multipart/form-data with a PDF in the 'file' field.");
    }

    // 2. Validate the PDF and extract its text (lib/pdf.ts)
    const { file, buffer } = await getPdfFromForm(formData);
    const pdf = await extractPdfText(buffer);
    const meta = {
      fileName: file.name,
      pageCount: pdf.pageCount,
      wordCount: pdf.wordCount,
      readingTime: Math.max(1, Math.round(pdf.wordCount / 200)), // ~200 words/min
    };

    // 3. Summarize with the LLM via OpenRouter (lib/openrouter.ts)
    const strict = request.nextUrl.searchParams.get("strict") === "true";
    try {
      const { data, model } = await summarizeCv(pdf.text);
      return NextResponse.json({ success: true, ...data, ...meta, source: "llm", model, isRealAI: true });
    } catch (llmError) {
      // In strict mode surface the LLM error; otherwise fall back gracefully.
      if (strict) throw llmError;
      const reason = llmError instanceof ApiError ? llmError.message : "LLM request failed.";
      console.warn("[summarize] LLM unavailable, using local fallback:", reason);

      // 4. Fallback: local heuristic summary so the app still works
      return NextResponse.json({
        success: true,
        ...generateLocalCvSummary(pdf.text),
        ...meta,
        source: "fallback",
        model: null,
        llmError: reason,
        isRealAI: false,
      });
    }
  } catch (error) {
    return handleRouteError(error, "summarize");
  }
}
