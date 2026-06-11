import { NextRequest, NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";
import path from "path";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "No file was uploaded." },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { success: false, error: "Only PDF files are supported." },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();

    // Parse the PDF text
    let parsedData;
    try {
      const uint8Array = new Uint8Array(arrayBuffer);
      const workerPath = path.resolve(
        process.cwd(),
        "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"
      );
      PDFParse.setWorker(workerPath);
      const parser = new PDFParse(uint8Array);
      parsedData = await parser.getText();
    } catch (parseError: any) {
      console.error("PDF Parsing error during conversion:", parseError);
      return NextResponse.json(
        { success: false, error: `Failed to read PDF contents: ${parseError.message || parseError}` },
        { status: 500 }
      );
    }

    const text = parsedData.text || "";
    const pageCount = parsedData.total || 1;
    const wordCount = text.split(/\s+/).filter(w => w.length > 0).length || 0;

    return NextResponse.json({
      success: true,
      fileName: file.name,
      pageCount,
      wordCount,
      text: text.trim()
    });

  } catch (error: any) {
    console.error("General API convert error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "An unexpected error occurred during PDF conversion." },
      { status: 500 }
    );
  }
}
