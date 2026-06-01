"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDocuSmart } from "../context/DocuSmartContext";
import { Cpu, RotateCw, Merge, FileImage, FileText } from "lucide-react";

export default function ProcessingPage() {
  const router = useRouter();
  const { progressPercent, progressMessage, tool } = useDocuSmart();

  // Guard: If no tool is selected, redirect to dashboard
  useEffect(() => {
    if (!tool) {
      router.push("/");
    }
  }, [tool, router]);

  if (!tool) return null;

  const getToolIcon = () => {
    switch (tool) {
      case "summarize":
        return <Cpu className="w-12 h-12 text-emerald-400 animate-pulse" />;
      case "merge":
        return <Merge className="w-12 h-12 text-cyan-400 animate-bounce" />;
      case "pdf-to-txt":
        return <FileText className="w-12 h-12 text-amber-400 animate-pulse" />;
      case "img-to-pdf":
        return <FileImage className="w-12 h-12 text-purple-400 animate-pulse" />;
      default:
        return <RotateCw className="w-12 h-12 text-white animate-spin" />;
    }
  };

  return (
    <main className="min-h-screen bg-[#05080c] py-8 px-4 sm:px-6 lg:px-8 max-w-lg mx-auto flex flex-col justify-center items-center">
      
      <div className="w-full liquid-glass rounded-3xl p-8 border border-white/5 relative overflow-hidden text-center flex flex-col items-center">
        
        {/* Decorative background blobs */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl"></div>
        
        {/* Animated holographic core visualizer */}
        <div className="w-28 h-28 rounded-full bg-slate-900/90 border border-white/10 flex items-center justify-center relative mb-8 shadow-[0_0_50px_rgba(16,185,129,0.1)]">
          {/* Inner pulsating ring */}
          <div className="absolute inset-2 rounded-full border border-dashed border-emerald-500/30 animate-spin" style={{ animationDuration: "12s" }}></div>
          {/* Outer glowing pulsing border */}
          <div className="absolute -inset-1 rounded-full border border-emerald-500/20 animate-ping" style={{ animationDuration: "3s" }}></div>
          
          <div className="relative z-10">
            {getToolIcon()}
          </div>
        </div>

        {/* Text descriptions */}
        <h1 className="text-xl font-extrabold text-white mb-2">
          {tool === "summarize" ? "Synthesizing AI Summary..." : "Executing Document Operation..."}
        </h1>
        
        <p className="text-[10px] text-slate-500 font-mono tracking-wider uppercase mb-8">
          Do not close this window
        </p>

        {/* Processing Progress cockpit items */}
        <div className="w-full bg-slate-900/60 border border-white/5 rounded-2xl p-5 mb-2 text-left">
          
          <div className="flex justify-between items-center mb-3">
            <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">System Progress</span>
            <span className="text-sm font-black text-emerald-400 font-mono">{progressPercent}%</span>
          </div>

          {/* Progress bar */}
          <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-white/5 p-[2px]">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-full transition-all duration-300 shadow-[0_0_12px_rgba(16,185,129,0.5)]"
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>

          {/* System logs message */}
          <p className="text-xs text-slate-300 mt-4 text-center truncate font-medium">
            {progressMessage || "Compiling operations..."}
          </p>

        </div>

        {/* Console loading ticks */}
        <div className="flex gap-1.5 mt-4">
          {[1, 2, 3].map((dot) => (
            <div 
              key={dot} 
              className="w-1.5 h-1.5 rounded-full bg-emerald-500/50 animate-bounce"
              style={{ animationDelay: `${dot * 0.2}s` }}
            ></div>
          ))}
        </div>

      </div>

    </main>
  );
}