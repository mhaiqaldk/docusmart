"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDocuSmart } from "../context/DocuSmartContext";
import { History, Trash2, ArrowLeft, ArrowRight, Calendar, FileText, Cpu, Merge, FileImage } from "lucide-react";

export default function HistoryPage() {
  const router = useRouter();
  const { history, clearHistory, loadHistoryItem, resetState } = useDocuSmart();

  const getToolIcon = (tool: string) => {
    switch (tool) {
      case "summarize":
        return <Cpu className="w-5 h-5 text-emerald-400" />;
      case "merge":
        return <Merge className="w-5 h-5 text-cyan-400" />;
      case "pdf-to-txt":
        return <FileText className="w-5 h-5 text-amber-400" />;
      case "img-to-pdf":
        return <FileImage className="w-5 h-5 text-purple-400" />;
      default:
        return <FileText className="w-5 h-5 text-slate-400" />;
    }
  };

  const getToolLabel = (tool: string) => {
    switch (tool) {
      case "summarize": return "AI Summary";
      case "merge": return "PDF Merge";
      case "pdf-to-txt": return "Text Extract";
      case "img-to-pdf": return "Image Catalog";
      default: return tool;
    }
  };

  return (
    <main className="min-h-screen bg-[#05080c] py-8 px-4 sm:px-6 lg:px-8 max-w-lg mx-auto flex flex-col justify-between">
      
      <div>
        {/* Navigation header */}
        <div className="flex items-center gap-4 mb-8">
          <Link 
            href="/"
            className="p-2.5 bg-slate-900/80 hover:bg-slate-900 border border-white/5 rounded-xl text-slate-400 hover:text-white cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-extrabold text-white">Task Archives</h1>
            <p className="text-[10px] text-slate-500">Persistent local operational history</p>
          </div>
        </div>

        {/* Dynamic History List */}
        <div className="liquid-glass rounded-2xl p-5 border border-white/5 relative overflow-hidden">
          
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-emerald-400" />
              <h3 className="text-xs font-bold tracking-widest text-white uppercase">Historical Outputs</h3>
            </div>
            {history.length > 0 && (
              <button 
                onClick={clearHistory}
                className="text-[10px] text-slate-500 hover:text-red-400 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Archives
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <div className="text-3xl mb-3">📥</div>
              <h4 className="text-xs font-bold text-white mb-1">Archive Vault Empty</h4>
              <p className="text-[10px] text-slate-500 max-w-[200px] mx-auto leading-relaxed">
                Run AI summarizations or PDF tools to populate these persistent logs.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5 max-h-[460px] overflow-y-auto pr-1">
              {history.map((histItem) => (
                <div
                  key={histItem.id}
                  className="bg-slate-900/40 border border-white/5 rounded-xl p-3.5 flex justify-between items-start gap-4 transition-all"
                >
                  <div className="p-2.5 bg-slate-950 rounded-lg border border-white/5 flex items-center justify-center shrink-0">
                    {getToolIcon(histItem.tool)}
                  </div>
                  
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-[10px] font-extrabold text-white uppercase tracking-wider">
                        {getToolLabel(histItem.tool)}
                      </span>
                      <span className="text-[8px] text-slate-500 flex items-center gap-1">
                        <Calendar className="w-2.5 h-2.5" />
                        {histItem.timestamp}
                      </span>
                    </div>

                    <p className="text-[10px] text-slate-400 truncate font-mono">
                      {histItem.fileName || histItem.fileNames.join(", ")}
                    </p>
                    
                    {histItem.fileNames.length > 1 && (
                      <p className="text-[9px] text-slate-600 mt-0.5">
                        Compiled from {histItem.fileNames.length} source items
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => loadHistoryItem(histItem)}
                    className="self-center p-2.5 bg-slate-950 hover:bg-slate-900 border border-white/5 text-emerald-400 hover:text-emerald-300 rounded-xl cursor-pointer flex items-center justify-center transition-colors group shrink-0"
                    title="Reload Task"
                  >
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Return footer */}
      <div className="mt-8 pt-4 border-t border-white/5">
        <Link
          href="/"
          onClick={() => resetState()}
          className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 border border-white/5 rounded-2xl text-xs font-extrabold text-white tracking-widest uppercase flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          Return to Dashboard
        </Link>
      </div>

    </main>
  );
}