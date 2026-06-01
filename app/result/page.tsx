"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDocuSmart } from "../context/DocuSmartContext";
import { Check, Copy, Download, Home, RotateCcw, Share2, Sparkles, FileText, ArrowRight, ExternalLink } from "lucide-react";

export default function ResultPage() {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  
  const {
    tool,
    files,
    summaryResult,
    outputFileUrl,
    outputFileName,
    resetState
  } = useDocuSmart();

  // Redirect to home if refreshed or no active result
  useEffect(() => {
    if (!tool || (!summaryResult && !outputFileUrl)) {
      router.push("/");
    }
  }, [tool, summaryResult, outputFileUrl, router]);

  if (!tool) return null;

  const handleCopy = async () => {
    if (!summaryResult) return;
    try {
      await navigator.clipboard.writeText(summaryResult);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy", err);
    }
  };

  const handleDownloadTextSummary = () => {
    if (!summaryResult) return;
    const blob = new Blob([summaryResult], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `docusmart_summary_${Date.now().toString().slice(-4)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Safe and super clean Custom HTML/Markdown Formatter
  const renderFormattedSummary = (mdText: string) => {
    if (!mdText) return null;

    const lines = mdText.split("\n");
    return lines.map((line, idx) => {
      const trimmed = line.trim();
      
      // H1 Header
      if (trimmed.startsWith("# ")) {
        return <h1 key={idx} className="text-xl font-black text-white mt-4 mb-3 pb-1.5 border-b border-white/5">{trimmed.slice(2)}</h1>;
      }
      // H2 Header
      if (trimmed.startsWith("## ")) {
        return <h2 key={idx} className="text-base font-extrabold text-white mt-5 mb-2.5 flex items-center gap-2">{trimmed.slice(3)}</h2>;
      }
      // H3 Header
      if (trimmed.startsWith("### ")) {
        return <h3 key={idx} className="text-sm font-bold text-emerald-400 mt-4 mb-2 flex items-center gap-1.5">{trimmed.slice(4)}</h3>;
      }
      // H4 Header
      if (trimmed.startsWith("#### ")) {
        return <h4 key={idx} className="text-xs font-bold text-slate-300 mt-3 mb-1.5">{trimmed.slice(5)}</h4>;
      }
      // Blockquotes
      if (trimmed.startsWith("> ")) {
        return (
          <blockquote key={idx} className="border-l-2 border-emerald-500 bg-slate-900/40 px-3 py-2 rounded-r-xl my-2 text-xs italic text-slate-300 leading-relaxed">
            {trimmed.slice(2)}
          </blockquote>
        );
      }
      // Bullet Items
      if (trimmed.startsWith("* ") || trimmed.startsWith("- ")) {
        const rawContent = trimmed.slice(2);
        // Handle bold keys in bullets like "* **Key Focus:** content"
        if (rawContent.startsWith("**") && rawContent.includes("** ")) {
          const splitIdx = rawContent.indexOf("** ");
          const boldPart = rawContent.slice(2, splitIdx);
          const textPart = rawContent.slice(splitIdx + 3);
          return (
            <li key={idx} className="text-[11px] text-slate-300 leading-relaxed list-none pl-4 relative my-1.5">
              <span className="absolute left-0 text-emerald-400">•</span>
              <strong className="text-white font-bold">{boldPart}:</strong> {textPart}
            </li>
          );
        }
        return (
          <li key={idx} className="text-[11px] text-slate-300 leading-relaxed list-none pl-4 relative my-1.5">
            <span className="absolute left-0 text-emerald-400">•</span>
            {rawContent}
          </li>
        );
      }
      // Divider line
      if (trimmed === "---") {
        return <hr key={idx} className="border-white/5 my-4" />;
      }
      // Empty line
      if (trimmed === "") {
        return <div key={idx} className="h-2"></div>;
      }
      
      // Standard line
      let content: React.ReactNode = trimmed;
      // Handle simple bold in normal line
      if (trimmed.includes("**")) {
        const parts = trimmed.split("**");
        content = parts.map((part, pIdx) => pIdx % 2 === 1 ? <strong key={pIdx} className="text-white font-semibold">{part}</strong> : part);
      }

      return <p key={idx} className="text-xs text-slate-300 leading-relaxed my-2">{content}</p>;
    });
  };

  const getToolTitle = () => {
    switch (tool) {
      case "summarize": return "AI Summary Complete";
      case "merge": return "PDF Documents Merged";
      case "pdf-to-txt": return "Text Extracted Successfully";
      case "img-to-pdf": return "PDF Compiled from Images";
      default: return "Process Complete";
    }
  };

  return (
    <main className="min-h-screen bg-[#05080c] py-8 px-4 sm:px-6 lg:px-8 max-w-lg mx-auto flex flex-col justify-between">
      
      <div>
        {/* Step Indicator Header */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></div>
            <span className="text-[10px] font-bold tracking-widest text-emerald-400 uppercase">Process Successful</span>
          </div>
          <span className="text-[10px] text-slate-500 font-medium">Step 3 of 3: Output</span>
        </div>

        {/* Dynamic Tool Title */}
        <h1 className="text-2xl font-black text-white mb-2 leading-tight">
          {getToolTitle()}
        </h1>
        <p className="text-[11px] text-slate-400 leading-normal mb-8">
          Your document task has been processed client-side. You can download the output files or review the text outputs below.
        </p>

        {/* CASE A: AI Summarization Output */}
        {tool === "summarize" && summaryResult && (
          <div className="space-y-4">
            
            {/* Quick Actions Panel */}
            <div className="flex gap-2.5">
              <button
                onClick={handleCopy}
                className="flex-1 py-3 bg-slate-900 hover:bg-slate-800 border border-white/5 rounded-2xl text-xs font-bold text-white tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-400" />}
                {copied ? "Copied" : "Copy to Clipboard"}
              </button>

              <button
                onClick={handleDownloadTextSummary}
                className="flex-1 py-3 bg-slate-900 hover:bg-slate-800 border border-white/5 rounded-2xl text-xs font-bold text-white tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
              >
                <Download className="w-4 h-4 text-slate-400" />
                Download Text
              </button>
            </div>

            {/* Structured Summary display */}
            <div className="liquid-glass rounded-2xl p-5 border border-white/5 max-h-[420px] overflow-y-auto custom-scroll shadow-inner relative">
              <div className="absolute top-4 right-4 text-emerald-400/40">
                <Sparkles className="w-4.5 h-4.5 animate-pulse" />
              </div>
              <div className="prose prose-invert select-text">
                {renderFormattedSummary(summaryResult)}
              </div>
            </div>

          </div>
        )}

        {/* CASE B: Merge / Convert PDF Output */}
        {(tool === "merge" || tool === "img-to-pdf" || tool === "pdf-to-txt") && outputFileUrl && (
          <div className="space-y-6">
            
            {/* File Presentation Download Widget */}
            <div className="liquid-glass rounded-2xl p-6 border border-white/5 text-center relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-cyan-500"></div>
              
              <div className="w-16 h-16 bg-slate-900/80 border border-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow">
                <FileText className={`w-8 h-8 ${tool === "pdf-to-txt" ? "text-amber-400" : "text-emerald-400"}`} />
              </div>

              <h3 className="text-sm font-bold text-white mb-1 truncate px-2">
                {outputFileName || "processed_output.pdf"}
              </h3>
              
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono mb-6">
                Format: {tool === "pdf-to-txt" ? "Plain Text (.txt)" : "PDF Document (.pdf)"}
              </p>

              {/* Big Download Button */}
              <a
                href={outputFileUrl}
                download={outputFileName}
                className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-[#05080c] font-black text-xs uppercase tracking-widest rounded-2xl shadow-[0_0_20px_rgba(16,185,129,0.15)] flex items-center justify-center gap-2 group transition-all"
              >
                <Download className="w-4 h-4" />
                Download Output File
              </a>

            </div>

            {/* HTML preview card / frame for document downloads */}
            <div className="bg-slate-900/40 border border-white/5 rounded-2xl p-4 flex items-center justify-between">
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-white mb-0.5">Local Buffer Link</h4>
                <p className="text-[9px] text-slate-500 truncate leading-relaxed">
                  Generated in-browser. Keep this tab open to preserve download link.
                </p>
              </div>
              <a
                href={outputFileUrl}
                target="_blank"
                rel="noreferrer"
                className="p-2.5 bg-slate-900 rounded-xl border border-white/5 hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer transition-colors"
                title="Preview"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>

          </div>
        )}

      </div>

      {/* Primary Navigation Footers */}
      <div className="mt-8 pt-4 border-t border-white/5 flex gap-3">
        <button
          onClick={() => { resetState(); router.push("/"); }}
          className="flex-1 py-3.5 bg-slate-900 hover:bg-slate-800 border border-white/5 rounded-2xl text-xs font-extrabold text-white tracking-widest uppercase flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <Home className="w-4 h-4" />
          Dashboard
        </button>

        <button
          onClick={() => { 
            const cachedTool = tool; 
            resetState(); 
            if (cachedTool) router.push(`/upload`); 
          }}
          className="flex-1 py-3.5 bg-slate-900 hover:bg-slate-800 border border-white/5 rounded-2xl text-xs font-extrabold text-white tracking-widest uppercase flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          New File
        </button>
      </div>

    </main>
  );
}