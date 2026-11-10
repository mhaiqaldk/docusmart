/**
 * PDF upload validation + text extraction.
 *
 * Uses `pdf-parse` v2 (class-based API: `new PDFParse({ data }).getText()`),
 * which wraps Mozilla's pdf.js. Shared by /api/summarize and /api/convert.
 */
import { existsSync } from "fs";
import path from "path";
import { PDFParse } from "pdf-parse";
import { ApiError } from "./api";

/** Max upload size (default 10 MB). Override with MAX_PDF_SIZE_MB. */
export const MAX_PDF_BYTES = Number(process.env.MAX_PDF_SIZE_MB || 10) * 1024 * 1024;

/** Result of extracting text from a PDF. */
export interface ExtractedPdf {
  text: string;
  pageCount: number;
  wordCount: number;
}

// Point pdf.js at its worker file explicitly. Next.js bundling can break
// pdf.js's automatic worker discovery, so we resolve it from node_modules.
// The file is also traced into the standalone/Docker build (see next.config.ts).
const workerPath = path.resolve(
  process.cwd(),
  "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"
);
if (existsSync(workerPath)) {
  PDFParse.setWorker(workerPath);
}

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
  const parser = new PDFParse({ data: buffer });
  try {
    // pageJoiner "" removes pdf-parse's default "-- 1 of 3 --" page markers,
    // which would otherwise pollute the text we send to the LLM.
    const result = await parser.getText({ pageJoiner: "" });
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
