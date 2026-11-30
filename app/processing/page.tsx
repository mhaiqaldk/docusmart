"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function ProcessingPage() {
  const router = useRouter();
  const [statusMessage, setStatusMessage] = useState("Initializing analyzer...");
  const [progressPercent, setProgressPercent] = useState(10);
  const [errorMsg, setErrorMsg] = useState("");
  const uploadStartedRef = useRef(false);

  useEffect(() => {
    if (uploadStartedRef.current) return;
    uploadStartedRef.current = true;

    const base64Data = sessionStorage.getItem("docusmart_pdf_base64");
    const fileName = sessionStorage.getItem("docusmart_pdf_name");

    if (!base64Data || !fileName) {
      // Defer the state update out of the effect body (react-hooks/set-state-in-effect)
      queueMicrotask(() => setErrorMsg("No file data found. Please return to the upload screen."));
      return;
    }

    // Step-by-step progress animation simulation
    const steps = [
      { pct: 25, msg: "Reading PDF structure..." },
      { pct: 45, msg: "Extracting document text..." },
      { pct: 70, msg: "Analyzing keywords and topics..." },
      { pct: 85, msg: "Synthesizing structured summaries..." },
    ];

    let currentStep = 0;
    const progressInterval = setInterval(() => {
      if (currentStep < steps.length) {
        setProgressPercent(steps[currentStep].pct);
        setStatusMessage(steps[currentStep].msg);
        currentStep++;
      }
    }, 1200);

    // Perform actual API upload and processing
    const runProcessing = async () => {
      try {
        // Convert Base64 data back to file Blob
        const parts = base64Data.split(",");
        const mimeType = parts[0].match(/:(.*?);/)?.[1] || "application/pdf";
        const byteCharacters = atob(parts[1]);
        const byteNumbers = new Array(byteCharacters.length);
        
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: mimeType });
        const file = new File([blob], fileName, { type: mimeType });

        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch("/api/summarize", {
          method: "POST",
          body: formData,
        });

        const resData = await response.json();
        clearInterval(progressInterval);

        if (!response.ok || !resData.success) {
          throw new Error(resData.error || "Failed to parse and process the PDF document.");
        }

        setProgressPercent(100);
        setStatusMessage("Summary generated successfully!");

        // Save result in session storage for the result page
        sessionStorage.setItem("docusmart_latest_result", JSON.stringify(resData));

        // Save in persistent user history (localStorage)
        try {
          const historyJson = localStorage.getItem("docusmart_history");
          const history = historyJson ? JSON.parse(historyJson) : [];
          
          const newEntry = {
            id: Date.now().toString(),
            fileName: resData.fileName,
            summary: resData.summary,
            keyTakeaways: resData.keyTakeaways,
            topics: resData.topics,
            pageCount: resData.pageCount,
            wordCount: resData.wordCount,
            readingTime: resData.readingTime,
            isRealAI: resData.isRealAI,
            date: new Date().toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }),
          };

          // Prepend new entry
          history.unshift(newEntry);
          // Limit history size to 15 items
          localStorage.setItem("docusmart_history", JSON.stringify(history.slice(0, 15)));
        } catch (histError) {
          console.error("Failed to update local history database:", histError);
        }

        // Slight delay to show 100% before transition
        setTimeout(() => {
          router.push("/result");
        }, 800);

      } catch (err: unknown) {
        clearInterval(progressInterval);
        console.error(err);
        setErrorMsg(err instanceof Error && err.message ? err.message : "An error occurred while uploading and parsing your PDF file.");
      }
    };

    runProcessing();

    return () => {
      clearInterval(progressInterval);
    };
  }, [router]);

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 font-sans">
      <div className="max-w-md w-full bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
        
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] mb-4 text-slate-900">
          {errorMsg ? "Processing Error" : "Processing Document..."}
        </h1>

        {errorMsg ? (
          <div>
            <div className="flex justify-center mb-4">
              <div className="w-12 h-12 rounded-full bg-red-50 border border-red-100 flex items-center justify-center text-red-500">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
            </div>
            <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm mb-6 text-left flex items-start gap-2">
              <svg className="w-4 h-4 text-red-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{errorMsg}</span>
            </div>
            <div className="flex gap-4">
              <Link
                href="/upload"
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg text-sm transition"
              >
                Try Again
              </Link>
              <Link
                href="/"
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium py-2 border border-slate-300 rounded-lg text-sm transition"
              >
                Back Home
              </Link>
            </div>
          </div>
        ) : (
          <div>
            {/* Custom SVG spinner replacing robot emoji */}
            <div className="relative w-14 h-14 mx-auto mb-6 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-slate-100"></div>
              <div className="absolute inset-0 rounded-full border-4 border-t-blue-600 animate-spin"></div>
              <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>

            {/* Custom Student CSS Progress Bar */}
            <div className="w-full bg-slate-100 rounded-full h-3 mb-4 overflow-hidden border border-slate-200">
              <div 
                className="bg-blue-600 h-full rounded-full transition-all duration-500 ease-out" 
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>

            <div className="flex justify-between items-center text-xs text-slate-400 px-1 mb-6">
              <span className="font-medium text-slate-600">{statusMessage}</span>
              <span className="font-bold text-blue-600">{progressPercent}%</span>
            </div>

            <p className="text-xs text-slate-400">
              Parsing page nodes and generating key sections. Do not close this browser window.
            </p>
          </div>
        )}

      </div>
    </main>
  );
}