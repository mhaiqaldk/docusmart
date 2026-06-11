import { NextRequest, NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";
import path from "path";

// Simple local summarization helper if no Gemini API key is configured
function generateLocalSummary(text: string, fileName: string): {
  summary: string;
  keyTakeaways: string[];
  topics: string[];
} {
  // Clean up whitespace
  const cleanText = text.replace(/\s+/g, " ").trim();
  const paragraphs = text
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(p => p.length > 30);

  // Try to find sentences and filter out code/TOC elements
  const isCodeOrTOC = (s: string): boolean => {
    const lower = s.toLowerCase();
    
    // TOC keywords and lists
    if (lower.includes("daftar isi") || lower.includes("prakata") || lower.includes("abstract") || lower.includes("chapter") || lower.includes("bab ") || lower.includes("daftar gambar") || lower.includes("daftar tabel")) {
      return true;
    }
    
    // Match line items ending with dots/spaces and page numbers (TOC entries)
    if (/\d+$/.test(s) && (lower.includes("introduction") || lower.includes("background") || lower.includes("objectives") || lower.includes("formulation") || lower.includes("benefits") || lower.includes("personalization") || lower.includes("adaptiveness") || lower.includes("consequence") || lower.includes("criterion"))) {
      return true;
    }
    
    // Code snippet signatures
    if (lower.includes("except exception") || lower.includes("st.warning") || lower.includes("st.download") || lower.includes("with open(") || lower.includes("import ") || lower.includes("def ") || lower.includes(" = ") || lower.includes("file=") || lower.includes("label=") || lower.includes("audio_data")) {
      return true;
    }
    
    return false;
  };

  const sentences = cleanText
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(s => s.length > 15 && s.length < 350 && !isCodeOrTOC(s));
  
  // Heuristic topic finder: count word frequencies (excluding common stop words)
  const stopWords = new Set([
    "the", "and", "a", "of", "to", "in", "is", "that", "it", "for", "on", "with", 
    "as", "this", "are", "by", "an", "be", "this", "from", "at", "or", "was", "were",
    "can", "has", "have", "but", "not", "which", "will", "about", "their", "there"
  ]);
  
  const wordCounts: { [key: string]: number } = {};
  const words = cleanText.toLowerCase().match(/\b[a-z]{4,15}\b/g) || [];
  words.forEach(word => {
    if (!stopWords.has(word)) {
      wordCounts[word] = (wordCounts[word] || 0) + 1;
    }
  });

  // Sort and get top topics
  const topics = Object.entries(wordCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(entry => entry[0].charAt(0).toUpperCase() + entry[0].slice(1));

  // Extract key takeaways (sentences that contain high weight keywords)
  const keyWords = ["important", "concluded", "result", "significantly", "study", "research", "thesis", "development", "proposed", "system", "performance", "analysis", "key", "main"];
  const selectedTakeaways: string[] = [];
  
  for (const sentence of sentences) {
    if (selectedTakeaways.length >= 5) break;
    const containsKeyword = keyWords.some(kw => sentence.toLowerCase().includes(kw));
    // Avoid duplicates and ensure appropriate length
    if (containsKeyword && sentence.length > 40 && sentence.length < 150 && !selectedTakeaways.includes(sentence)) {
      selectedTakeaways.push(sentence + ".");
    }
  }

  // Fallback takeaways if we didn't find enough
  if (selectedTakeaways.length < 4) {
    if (sentences.length > 2) selectedTakeaways.push(sentences[2] + ".");
    if (sentences.length > 5) selectedTakeaways.push(sentences[5] + ".");
    if (sentences.length > 8) selectedTakeaways.push(sentences[8] + ".");
    if (sentences.length > 12) selectedTakeaways.push(sentences[12] + ".");
  }

  // Construct a readable, clean structured summary
  let summary = "";
  const introPara = paragraphs.find(p => p.toLowerCase().includes("abstract") || p.toLowerCase().includes("introduction") || p.toLowerCase().includes("background"));
  
  let p1 = "";
  if (introPara && introPara.length > 150) {
    p1 = introPara.replace(/^(abstract|introduction)/i, "").trim().slice(0, 450) + "...";
  } else {
    p1 = `This document, titled "${fileName}", focuses on topics related to ${topics.slice(0, 3).join(", ") || "document management"}. ` + (sentences.slice(0, 3).join(". ") + ".");
  }

  // Create paragraph 2 with core findings/analysis (midway sentences)
  const midIndex = Math.floor(sentences.length / 2);
  const midSentences = sentences.slice(midIndex, midIndex + 3).join(". ") + ".";
  const p2 = `Analysis of the core contents indicates key focal areas: ${midSentences}`;

  // Create paragraph 3 with conclusions (end sentences)
  const endIndex = Math.max(0, sentences.length - 4);
  const endSentences = sentences.slice(endIndex, endIndex + 3).join(". ") + ".";
  const p3 = `In conclusion, the document establishes that: ${endSentences}`;

  if (sentences.length > 25) {
    summary = `${p1}\n\n${p2}\n\n${p3}`;
  } else {
    summary = p1;
  }

  return {
    summary: summary.trim(),
    keyTakeaways: selectedTakeaways,
    topics: topics.length > 0 ? topics : ["General", "Document", "Analysis"]
  };
}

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
    const buffer = Buffer.from(arrayBuffer);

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
      console.error("PDF Parsing error:", parseError);
      return NextResponse.json(
        { success: false, error: `Failed to read PDF contents: ${parseError.message || parseError}` },
        { status: 500 }
      );
    }

    const text = parsedData.text || "";
    const pageCount = parsedData.total || 1;
    const wordCount = text.split(/\s+/).filter(w => w.length > 0).length || 0;
    const readingTime = Math.max(1, Math.round(wordCount / 200)); // ~200 WPM

    if (!text.trim()) {
      return NextResponse.json(
        { success: false, error: "The uploaded PDF appears to be empty or image-only (no extractable text)." },
        { status: 422 }
      );
    }

    // Check for Gemini API key
    const geminiApiKey = process.env.GEMINI_API_KEY;
    
    if (geminiApiKey) {
      try {
        // Call official Gemini API for a premium AI summary
        const prompt = `You are DocuSmart, an AI document assistant. 
Review the following extracted text from the document "${file.name}" (which may contain up to 100+ pages). 
Provide a detailed, comprehensive, and structured summary report that maintains the integrity of the original document:

1. A detailed, well-structured executive summary. Break it down into 2-3 logical paragraphs: an introduction/purpose, a detailed breakdown of core concepts/methodologies, and a conclusion. Bold key terms to make the layout clean and readable.
2. exactly 5 key takeaways or action items as bullet points.
3. Up to 6 key topical tags (single words or short phrases).

Respond strictly in JSON format as follows:
{
  "summary": "your structured multi-paragraph executive summary here",
  "keyTakeaways": ["takeaway 1", "takeaway 2", "takeaway 3", "takeaway 4", "takeaway 5"],
  "topics": ["topic1", "topic2", "topic3", "topic4", "topic5", "topic6"]
}

Extracted Text (truncated if very large):
${text.slice(0, 1000000)}`;

        const geminiResponse = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: "application/json",
              },
            }),
          }
        );

        if (geminiResponse.ok) {
          const resJson = await geminiResponse.json();
          const responseText = resJson.candidates?.[0]?.content?.parts?.[0]?.text || "";
          
          if (responseText.trim()) {
            const aiData = JSON.parse(responseText.trim());
            return NextResponse.json({
              success: true,
              fileName: file.name,
              wordCount,
              pageCount,
              readingTime,
              summary: aiData.summary,
              keyTakeaways: aiData.keyTakeaways,
              topics: aiData.topics,
              isRealAI: true
            });
          }
        }
        console.warn("Gemini API call returned non-ok status or empty text, falling back to local processor.");
      } catch (geminiError) {
        console.error("Error calling Gemini API:", geminiError);
        // Fall back to local parsing
      }
    }

    // Run the local heuristic text summarizer (works perfectly out of the box!)
    const localSummaryData = generateLocalSummary(text, file.name);

    return NextResponse.json({
      success: true,
      fileName: file.name,
      wordCount,
      pageCount,
      readingTime,
      summary: localSummaryData.summary,
      keyTakeaways: localSummaryData.keyTakeaways,
      topics: localSummaryData.topics,
      isRealAI: false
    });

  } catch (error: any) {
    console.error("General API error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
