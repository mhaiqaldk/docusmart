/**
 * POST /api/convert — PDF → plain text
 *
 * Request:  multipart/form-data with a PDF in the field `file`
 * Response: { success, fileName, pageCount, wordCount, text }
 */
import { NextRequest, NextResponse } from "next/server";
import { ApiError, handleRouteError } from "@/lib/api";
import { extractPdfText, getPdfFromForm } from "@/lib/pdf";

// pdf-parse requires the Node.js runtime.
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      throw new ApiError(400, "INVALID_FORM", "Request must be multipart/form-data with a PDF in the 'file' field.");
    }

    // Validate upload and extract text (shared helper in lib/pdf.ts)
    const { file, buffer } = await getPdfFromForm(formData);
    const pdf = await extractPdfText(buffer);

    return NextResponse.json({
      success: true,
      fileName: file.name,
      pageCount: pdf.pageCount,
      wordCount: pdf.wordCount,
      text: pdf.text,
    });
  } catch (error) {
    return handleRouteError(error, "convert");
  }
}
