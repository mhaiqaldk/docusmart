import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { text, fileName, settings } = await req.json();

    if (!text || text.trim().length === 0) {
      return NextResponse.json(
        { error: "Document text is empty or could not be extracted." },
        { status: 400 }
      );
    }

    const { length = "medium", style = "bullet" } = settings || {};
    
    // Check if Gemini API key exists
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      // Structure the prompt dynamically based on user preferences
      const prompt = `You are a professional PDF document summarizer called DocuSmart.
      Summarize the following extracted text from the document "${fileName}".
      
      Requirements:
      1. Length: ${length === "short" ? "Very brief (1 paragraph or 3 key points)" : length === "long" ? "Extremely detailed and comprehensive" : "Balanced (3 paragraphs or 5 key points)"}.
      2. Style: ${style === "bullet" ? "Structured bullet points with category titles and bullet emojis" : style === "key-takeaways" ? "Highlighted core conceptual lessons and key takeaways" : "Cohesive prose narrative paragraphs"}.
      3. Do NOT include any meta-commentary like "Here is the summary". Start directly with the summary content.
      4. Format beautifully using Markdown.
      
      Extracted Text:
      ${text.slice(0, 30000)} // Safety slice to fit context limits
      `;

      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: prompt,
                    },
                  ],
                },
              ],
            }),
          }
        );

        if (response.ok) {
          const data = await response.json();
          const summaryText = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (summaryText) {
            return NextResponse.json({ summary: summaryText });
          }
        }
        
        console.warn("Gemini API call returned non-ok status or empty body, falling back to local engine.");
      } catch (err) {
        console.error("Gemini API fetch error, falling back to local engine:", err);
      }
    }

    // LOCAL HEURISTIC SEMANTIC SUMMARIZER ENGINE (BULLETPROOF FALLBACK)
    const summary = generateLocalSemanticSummary(text, fileName, length, style);
    return NextResponse.json({ summary });

  } catch (error) {
    console.error("Summarize route error", error);
    return NextResponse.json(
      { error: "An error occurred during summarization processing." },
      { status: 500 }
    );
  }
}

// Custom Heuristic text-processing summarizer (TF-IDF & TextRank inspired)
function generateLocalSemanticSummary(
  text: string,
  fileName: string,
  length: "short" | "medium" | "long",
  style: "paragraph" | "bullet" | "key-takeaways"
): string {
  // Clean & split into sentences
  const cleanedText = text.replace(/\s+/g, " ");
  // Match sentences (handling abbreviations roughly)
  const sentenceRegex = /[^.!?]+[.!?]+/g;
  const sentences = cleanedText.match(sentenceRegex) || [cleanedText];
  
  // Clean individual sentences
  const filteredSentences = sentences
    .map(s => s.trim())
    .filter(s => s.length > 15 && s.length < 350 && !/^\d+$/.test(s));

  if (filteredSentences.length === 0) {
    return `### 📄 Summary for ${fileName}\n\nCould not extract structured sentences from this document. It may contain scanned elements or purely graphical information.`;
  }

  // Calculate simple word frequency to identify document's "theme words"
  const stopWords = new Set([
    "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "with",
    "by", "of", "is", "are", "was", "were", "be", "been", "this", "that", "these",
    "those", "it", "its", "they", "them", "their", "we", "our", "you", "your",
    "from", "as", "at", "an", "has", "have", "had", "not", "but", "by", "for"
  ]);
  
  const wordFrequency: Record<string, number> = {};
  const words = cleanedText.toLowerCase().match(/[a-z]+/g) || [];
  
  words.forEach(word => {
    if (word.length > 3 && !stopWords.has(word)) {
      wordFrequency[word] = (wordFrequency[word] || 0) + 1;
    }
  });

  // Score sentences based on frequency of important words they contain
  const scoredSentences = filteredSentences.map((sentence, index) => {
    const sWords = sentence.toLowerCase().match(/[a-z]+/g) || [];
    let score = 0;
    
    sWords.forEach(word => {
      if (wordFrequency[word]) {
        score += wordFrequency[word];
      }
    });

    // Normalize by length slightly to avoid just choosing very long sentences
    score = score / Math.max(1, Math.log(sentence.length));

    // Boost sentences closer to the beginning (introductions) or ending (conclusions)
    if (index < 5) score *= 1.3;
    if (index > filteredSentences.length - 5) score *= 1.1;

    return { sentence, score, originalIndex: index };
  });

  // Sort by score and take top sentences
  let sentencesToSelect = 5;
  if (length === "short") sentencesToSelect = 3;
  if (length === "long") sentencesToSelect = 8;

  const topScored = [...scoredSentences]
    .sort((a, b) => b.score - a.score)
    .slice(0, sentencesToSelect);

  // Re-sort selected sentences by their original appearance index in document
  const finalSentences = topScored
    .sort((a, b) => a.originalIndex - b.originalIndex)
    .map(item => item.sentence);

  // Identify top 3 key topic terms
  const topTopics = Object.entries(wordFrequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(entry => entry[0].charAt(0).toUpperCase() + entry[0].slice(1));

  // Build the markdown summary response based on style
  let markdown = `# DocuSmart Intelligent Analysis\n\n`;
  markdown += `*Processed Document: **${fileName}***  \n`;
  markdown += `*Local Intelligence Mode (Active Topics: ${topTopics.join(", ")})*\n\n---\n\n`;

  if (style === "bullet") {
    markdown += `### 📌 Primary Document Takeaways\n\n`;
    finalSentences.slice(0, Math.ceil(finalSentences.length / 2)).forEach(s => {
      markdown += `* **Core Focus:** ${s}\n`;
    });
    
    markdown += `\n### 📈 Analytical Syntheses\n\n`;
    finalSentences.slice(Math.ceil(finalSentences.length / 2)).forEach(s => {
      markdown += `* **Contextual Data:** ${s}\n`;
    });
  } 
  
  else if (style === "key-takeaways") {
    markdown += `### 💡 Executive Insights & Summary\n\n`;
    finalSentences.forEach((s, idx) => {
      markdown += `#### Key Lesson ${idx + 1}: ${topTopics[idx % topTopics.length]} Alignment\n`;
      markdown += `> ${s}\n\n`;
    });
  } 
  
  else {
    // Narrative paragraph style
    markdown += `### 📝 Executive Abstract\n\n`;
    markdown += finalSentences.slice(0, Math.ceil(finalSentences.length / 2)).join(" ") + "\n\n";
    markdown += `### 🔍 Detailed Overview\n\n`;
    markdown += finalSentences.slice(Math.ceil(finalSentences.length / 2)).join(" ");
  }

  markdown += `\n\n---\n*Disclaimer: This structured locally-generated overview was synthesised by DocuSmart's heuristic text-analysis engine.*`;
  
  return markdown;
}
