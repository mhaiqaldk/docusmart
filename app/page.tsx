"use client";

import Link from "next/link";
import { useDocuSmart } from "./context/DocuSmartContext";
import { FileText, Cpu, Merge, FileImage, History, Trash2, ArrowRight } from "lucide-react";

export default function Home() {
  const { setTool, history, clearHistory, loadHistoryItem } = useDocuSmart();

  const toolsList = [
    {
      id: "summarize",
      title: "AI Summarization",
      desc: "Extract deep structured takeaways, key facts, and narrative abstracts from any PDF document.",
      icon: <Cpu className="w-6 h-6 text-emerald-400 animate-pulse-ring" />,
      badge: "AI ENGINE READY",
      badgeColor: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
    },
    {
      id: "merge",
      title: "Merge PDF Documents",
      desc: "Combine multiple PDF files into a single unified high-quality document in custom order.",
      icon: <Merge className="w-6 h-6 text-cyan-400" />,
      badge: "UTILITY ACTIVE",
      badgeColor: "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20",
    },
    {
      id: "pdf-to-txt",
      title: "PDF to Text Extractor",
      desc: "Convert document structures into plain raw text format for instant reading and analysis.",
      icon: <FileText className="w-6 h-6 text-amber-400" />,
      badge: "CONVERTER READY",
      badgeColor: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
    },
    {
      id: "img-to-pdf",
      title: "Images to PDF Catalog",
      desc: "Compile multiple PNG/JPG image scans and documents into a clean compiled PDF folder.",
      icon: <FileImage className="w-6 h-6 text-purple-400" />,
      badge: "COMPILER ACTIVE",
      badgeColor: "bg-purple-500/10 text-purple-400 border border-purple-500/20",
    },
  ];

  return (
    <main className="min-h-screen bg-[#05080c] py-8 px-4 sm:px-6 lg:px-8 max-w-lg mx-auto flex flex-col justify-between">
      
      {/* Header Profile Area */}
      <div>
        <div className="flex justify-between items-center mb-8">
          <div>
            <span className="text-xs font-bold tracking-widest text-emerald-400 uppercase">Assignment Prototype</span>
            <h1 className="text-3xl font-extrabold tracking-tight text-white bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              DocuSmart
            </h1>
          </div>
          <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-emerald-400 text-sm shadow-inner">
            DS
          </div>
        </div>

        {/* Hero Section */}
        <div className="liquid-glass rounded-2xl p-5 mb-8 border border-white/5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl -mr-6 -mt-6"></div>
          <h2 className="text-lg font-bold text-white mb-2 relative z-10">Smart Mobile PDF Hub</h2>
          <p className="text-xs text-slate-400 leading-relaxed relative z-10">
            Intelligent client-side PDF tools and deep AI summaries built for rapid mobile productivity. Perfect for final presentation testing.
          </p>
        </div>

        {/* Feature Grid */}
        <h3 className="text-xs font-bold tracking-widest text-slate-500 uppercase mb-4 px-1">Available Document Tools</h3>
        <div className="space-y-4 mb-8">
          {toolsList.map((toolItem) => (
            <button
              key={toolItem.id}
              onClick={() => setTool(toolItem.id as any)}
              className="w-full text-left liquid-glass liquid-glass-hover genie-spring rounded-2xl p-4 flex gap-4 items-start border border-white/5 cursor-pointer outline-none focus:border-emerald-500/30"
            >
              <div className="p-3 bg-slate-900/80 rounded-xl border border-white/5 flex items-center justify-center">
                {toolItem.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center mb-1 flex-wrap gap-2">
                  <h4 className="text-sm font-bold text-white">{toolItem.title}</h4>
                  <span className={`text-[9px] font-extrabold tracking-wider px-2 py-0.5 rounded-full ${toolItem.badgeColor}`}>
                    {toolItem.badge}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-normal line-clamp-2">
                  {toolItem.desc}
                </p>
              </div>
              <div className="self-center pl-2">
                <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-emerald-400 transition-colors" />
              </div>
            </button>
          ))}
        </div>

        {/* History / Activity Logger */}
        <div className="liquid-glass rounded-2xl p-5 border border-white/5">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-emerald-400" />
              <h3 className="text-xs font-bold tracking-widest text-white uppercase">Historical Tasks</h3>
            </div>
            {history.length > 0 && (
              <button 
                onClick={clearHistory}
                className="text-[10px] text-slate-500 hover:text-red-400 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="text-center py-6 text-slate-500">
              <div className="text-2xl mb-2">📥</div>
              <p className="text-[11px]">No recent operational outputs found.</p>
              <p className="text-[9px] text-slate-600 mt-1">Generated files will appear in your archives.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
              {history.map((histItem) => (
                <button
                  key={histItem.id}
                  onClick={() => loadHistoryItem(histItem)}
                  className="w-full text-left bg-slate-900/50 hover:bg-slate-900 border border-white/5 rounded-xl p-3 flex justify-between items-center cursor-pointer transition-colors group"
                >
                  <div className="min-w-0 flex-1 pr-3">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-[10px] font-bold text-white capitalize">
                        {histItem.tool === "pdf-to-txt" ? "Text Extract" : histItem.tool === "img-to-pdf" ? "Image Compile" : histItem.tool}
                      </span>
                      <span className="text-[8px] text-slate-500">{histItem.timestamp}</span>
                    </div>
                    <p className="text-[9px] text-slate-400 truncate">
                      {histItem.fileName || histItem.fileNames.join(", ")}
                    </p>
                  </div>
                  <span className="text-[9px] text-emerald-500 font-medium group-hover:underline flex items-center gap-0.5 shrink-0">
                    Open
                    <ArrowRight className="w-2.5 h-2.5" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer Info */}
      <div className="text-center text-[10px] text-slate-600 mt-8 pt-4 border-t border-white/5">
        DocuSmart Assignment V1.0 • Designed for Mobile Web Presentation
      </div>

    </main>
  );
}