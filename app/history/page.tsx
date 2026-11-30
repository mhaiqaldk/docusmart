"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface HistoryEntry {
  id: string;
  fileName: string;
  summary: string;
  keyTakeaways: string[];
  topics: string[];
  pageCount: number;
  wordCount: number;
  readingTime: number;
  isRealAI: boolean;
  date: string;
}

export default function HistoryPage() {
  const router = useRouter();
  const [historyList, setHistoryList] = useState<HistoryEntry[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load saved history from localStorage after mount (browser-only API).
  // Deferred to a microtask so state isn't set synchronously in the effect body.
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const dataStr = localStorage.getItem("docusmart_history");
        if (dataStr) {
          setHistoryList(JSON.parse(dataStr));
        }
      } catch (e) {
        console.error("Failed to read history from localStorage", e);
      }
      setIsLoaded(true);
    });
  }, []);

  const handleViewDetails = (entry: HistoryEntry) => {
    // Save to session storage so /result page can display it
    const resultPayload = {
      success: true,
      fileName: entry.fileName,
      wordCount: entry.wordCount,
      pageCount: entry.pageCount,
      readingTime: entry.readingTime,
      summary: entry.summary,
      keyTakeaways: entry.keyTakeaways,
      topics: entry.topics,
      isRealAI: entry.isRealAI,
    };
    sessionStorage.setItem("docusmart_latest_result", JSON.stringify(resultPayload));
    router.push("/result");
  };

  const handleDeleteEntry = (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid triggering row details
    const updated = historyList.filter((item) => item.id !== id);
    setHistoryList(updated);
    localStorage.setItem("docusmart_history", JSON.stringify(updated));
  };

  const handleClearAll = () => {
    if (confirm("Are you sure you want to clear your entire search history?")) {
      setHistoryList([]);
      localStorage.removeItem("docusmart_history");
    }
  };

  if (!isLoaded) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center font-sans">
        <div className="text-slate-500 font-medium text-sm animate-pulse">Loading archive history...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800 p-6 font-sans">
      <div className="max-w-3xl mx-auto bg-white rounded-xl border border-slate-200 shadow-sm p-6 mt-6">
        
        {/* Navigation Breadcrumb */}
        <div className="font-mono text-xs text-slate-500 mb-4 flex gap-2 items-center">
          <Link href="/" className="hover:text-blue-600 transition">Home</Link>
          <span>/</span>
          <span className="text-slate-700 font-medium">History Log</span>
        </div>

        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-slate-900">
              Document History Log
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Access your previously summarized documents stored locally in your browser.
            </p>
          </div>
          {historyList.length > 0 && (
            <button
              onClick={handleClearAll}
              className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-semibold py-1.5 px-3 rounded-lg transition flex items-center gap-1"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Clear Log
            </button>
          )}
        </div>

        {/* History List or Empty State */}
        {historyList.length === 0 ? (
          <div className="text-center py-16 border border-slate-100 rounded-xl bg-slate-50/50">
            {/* Custom SVG archive icon replacing emoji */}
            <div className="flex justify-center mb-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                </svg>
              </div>
            </div>
            <h3 className="text-slate-700 font-bold mb-1">No Saved Documents</h3>
            <p className="text-xs text-slate-400 mb-6 font-medium">You have not analyzed any PDF documents in this session yet.</p>
            <Link
              href="/upload"
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold py-2.5 px-5 rounded-lg transition shadow-sm inline-block"
            >
              Analyze Your First Document
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Table structure (responsive block divs) */}
            <div className="hidden sm:grid grid-cols-12 gap-2 text-xs font-bold font-mono uppercase tracking-wider text-slate-400 pb-2 border-b border-slate-200 px-3">
              <div className="col-span-6">Document Title</div>
              <div className="col-span-2 text-center">Stats</div>
              <div className="col-span-3 text-center">Date Analyzed</div>
              <div className="col-span-1 text-center">Actions</div>
            </div>

            <div className="space-y-2">
              {historyList.map((entry) => (
                <div
                  key={entry.id}
                  onClick={() => handleViewDetails(entry)}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3.5 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl items-center cursor-pointer transition shadow-sm"
                >
                  {/* File Title and Tags */}
                  <div className="col-span-1 sm:col-span-6">
                    <div className="flex items-center gap-2 mb-1.5 sm:mb-0">
                      {/* Document icon replacing emoji */}
                      <span className="text-slate-500 w-5 h-5 shrink-0 flex items-center justify-center">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </span>
                      <span className="font-bold text-slate-800 text-sm truncate max-w-xs sm:max-w-sm block">
                        {entry.fileName}
                      </span>
                    </div>
                    {/* Small topic tags below title */}
                    <div className="flex flex-wrap gap-1 mt-1.5 pl-7">
                      {entry.topics.slice(0, 3).map((topic, i) => (
                        <span key={i} className="text-[10px] bg-slate-100 text-slate-500 border border-slate-200 px-1.5 py-0.5 rounded font-medium">
                          #{topic}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Document stats */}
                  <div className="col-span-1 sm:col-span-2 text-left sm:text-center text-xs text-slate-500 pl-7 sm:pl-0">
                    <div className="font-semibold text-slate-700">{entry.pageCount} pages</div>
                    <div>{entry.wordCount.toLocaleString()} words</div>
                  </div>

                  {/* Date parsed */}
                  <div className="col-span-1 sm:col-span-3 text-left sm:text-center text-xs text-slate-400 pl-7 sm:pl-0">
                    <div>{entry.date}</div>
                    <div className="mt-0.5">
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                        entry.isRealAI ? "bg-purple-50 text-purple-600 border border-purple-100" : "bg-blue-50 text-blue-600 border border-blue-100"
                      }`}>
                        {entry.isRealAI ? "AI" : "Local"}
                      </span>
                    </div>
                  </div>

                  {/* Actions (Delete single entry SVG) */}
                  <div className="col-span-1 sm:col-span-1 text-right pl-7 sm:pl-0">
                    <button
                      onClick={(e) => handleDeleteEntry(entry.id, e)}
                      title="Delete log"
                      className="text-slate-400 hover:text-red-500 font-bold p-1.5 hover:bg-slate-100 rounded-md transition text-xs inline-flex items-center justify-center"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Back Link */}
        <div className="mt-8 flex justify-start">
          <Link
            href="/"
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs font-semibold py-2 px-5 rounded-lg transition shadow-sm"
          >
            ← Back to Home
          </Link>
        </div>

      </div>
    </main>
  );
}