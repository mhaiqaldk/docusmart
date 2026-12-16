/**
 * PDF upload validation + text extraction.
 *
 * Uses `pdf-parse` v2 (class-based API: `new PDFParse({ data }).getText()`),
 * which wraps Mozilla's pdf.js. Shared by /api/summarize and /api/convert.
 */
// IMPORTANT: this import must come BEFORE "pdf-parse".
// `pdf-parse/worker` is pdf-parse's helper for servers and serverless hosts
// (Vercel, Docker, Lambda). On import it:
//   1. installs DOMMatrix / Path2D / ImageData globals (via @napi-rs/canvas),
//      which pdf.js needs at load time; without them it crashes on servers
//      that don't happen to provide them (this broke every PDF route on Vercel);
//   2. exposes the pdf.js worker as an inline data URL (getData), so we don't
//      depend on a worker file existing at a particular path on disk.
import { CanvasFactory, getData } from "pdf-parse/worker";
import { PDFParse } from "pdf-parse";
import { ApiError } from "./api";

/** Max upload size (default 10 MB). Override with MAX_PDF_SIZE_MB. */
export const MAX_PDF_BYTES = Number(process.env.MAX_PDF_SIZE_MB || 10) * 1024 * 1024;

/**
 * Max pages we read (default 100). Override with MAX_PDF_PAGES.
 * The byte limit alone isn't enough: a tiny PDF can hold tens of thousands of
 * empty pages, and reading them all blocks the server for over a minute.
 */
export const MAX_PDF_PAGES = Number(process.env.MAX_PDF_PAGES || 100);

/** Result of extracting text from a PDF. */
export interface ExtractedPdf {
  text: string;
  pageCount: number;
  wordCount: number;
}

// Use the inline worker so pdf.js never has to locate pdf.worker.mjs on disk.
// This works the same locally, in Docker and on Vercel.
PDFParse.setWorker(getData());

/**
 * Pull the uploaded file out of multipart form data and validate it.
 * Expects the file under the form field name `file`.
 *
 * @throws ApiError 400 if missing / not a PDF, 413 if too large.
 */
export async function getPdfFromForm(formData: FormData): Promise<{ file: File; buffer: Buffer }> {
  const file = formData.get("file");

  // `formData.get` returns a string for normal fields — we need a File.
  if (!file || typeof file === "string") {
    throw new ApiError(400, "NO_FILE", "No file uploaded. Send a PDF in the multipart field named 'file'.");
  }
  if (file.size === 0) {
    throw new ApiError(400, "EMPTY_FILE", "The uploaded file is empty.");
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new ApiError(
      413,
      "FILE_TOO_LARGE",
      `File is too large. Maximum size is ${Math.round(MAX_PDF_BYTES / 1024 / 1024)} MB.`
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  // Check the "magic bytes" (%PDF-) rather than trusting the file extension,
  // so renamed non-PDF files are rejected with a clear message.
  if (buffer.subarray(0, 5).toString("latin1") !== "%PDF-") {
    throw new ApiError(400, "NOT_A_PDF", "Only PDF files are supported (file content is not a valid PDF).");
  }

  return { file, buffer };
}

/**
 * Extract plain text from a PDF buffer.
 *
 * @throws ApiError 422 if the PDF is unreadable/encrypted or has no text layer
 *         (e.g. a scanned image-only CV).
 */
export async function extractPdfText(buffer: Buffer): Promise<ExtractedPdf> {
  // CanvasFactory comes from pdf-parse/worker (server-side canvas implementation)
  const parser = new PDFParse({ data: buffer, CanvasFactory });
  try {
    // pageJoiner "" removes pdf-parse's default "-- 1 of 3 --" page markers,
    // which would otherwise pollute the text we send to the LLM.
    // `first` stops pdf.js after MAX_PDF_PAGES pages; `total` still reports the real count.
    const result = await parser.getText({ pageJoiner: "", first: MAX_PDF_PAGES });
    if (result.total > MAX_PDF_PAGES) {
      throw new ApiError(
        413,
        "TOO_MANY_PAGES",
        `The PDF has ${result.total} pages. Maximum is ${MAX_PDF_PAGES} pages.`
      );
    }
    const text = (result.text || "").trim();

    if (!text) {
      throw new ApiError(
        422,
        "NO_TEXT",
        "The PDF has no extractable text (it may be a scanned image). Please upload a text-based PDF."
      );
    }

    return {
      text,
      pageCount: result.total || 1,
      wordCount: text.split(/\s+/).filter(Boolean).length,
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    console.error("[pdf] Failed to parse PDF:", error);
    throw new ApiError(422, "PDF_PARSE_FAILED", "Could not read the PDF. It may be corrupted or password-protected.");
  } finally {
    // Always release pdf.js resources.
    await parser.destroy().catch(() => {});
  }
}
