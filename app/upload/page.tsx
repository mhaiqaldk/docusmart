"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDocuSmart } from "../context/DocuSmartContext";
import { Upload, ArrowLeft, Trash2, ArrowUp, ArrowDown, Settings2, Sparkles, Files } from "lucide-react";

export default function UploadPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  
  const {
    files,
    setFiles,
    tool,
    summarySettings,
    setSummarySettings,
    triggerProcessing,
    resetState
  } = useDocuSmart();

  // Redirect to home if no tool is selected (e.g. refreshed manually on this route)
  useEffect(() => {
    if (!tool) {
      router.push("/");
    }
  }, [tool, router]);

  if (!tool) return null;

  // Determine tool configuration
  const isMultiFile = tool === "merge" || tool === "img-to-pdf";
  const acceptedTypes = tool === "img-to-pdf" ? "image/png, image/jpeg, image/jpg" : ".pdf";
  const acceptedText = tool === "img-to-pdf" ? "PNG or JPG images" : "PDF documents";

  const getToolTitle = () => {
    switch (tool) {
      case "summarize": return "AI Summarizer";
      case "merge": return "PDF Merger";
      case "pdf-to-txt": return "PDF to Text";
      case "img-to-pdf": return "Image to PDF";
      default: return "Upload File";
    }
  };

  const getToolDesc = () => {
    switch (tool) {
      case "summarize": return "Upload a document to extract structured summaries and key facts.";
      case "merge": return "Upload multiple PDF documents. Reorder them below to define merge sequence.";
      case "pdf-to-txt": return "Upload a PDF to convert all pages into editable raw plain text.";
      case "img-to-pdf": return "Upload JPG/PNG scans to compile them into a unified PDF catalogue.";
      default: return "";
    }
  };

  // Helper to format file sizes
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  // Handle Drag & Drop
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      addFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      addFiles(Array.from(e.target.files));
    }
  };

  // Add files with filter validation
  const addFiles = (newFiles: File[]) => {
    let filtered = newFiles;
    
    // Filter by type
    if (tool === "img-to-pdf") {
      filtered = newFiles.filter(f => f.type.startsWith("image/"));
    } else {
      filtered = newFiles.filter(f => f.name.toLowerCase().endsWith(".pdf"));
    }

    if (filtered.length === 0) return;

    if (isMultiFile) {
      // Append for multi-file tools, caps to 10 files
      setFiles(prev => [...prev, ...filtered].slice(0, 10));
    } else {
      // Replace for single-file tools
      setFiles([filtered[0]]);
    }
  };

  // Remove single file
  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  // File reordering (Merge & Images to PDF)
  const moveFile = (index: number, direction: "up" | "down") => {
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === files.length - 1) return;

    const targetIndex = direction === "up" ? index - 1 : index + 1;
    setFiles(prev => {
      const reordered = [...prev];
      const temp = reordered[index];
      reordered[index] = reordered[targetIndex];
      reordered[targetIndex] = temp;
      return reordered;
    });
  };

  return (
    <main className="min-h-screen bg-[#05080c] py-8 px-4 sm:px-6 lg:px-8 max-w-lg mx-auto flex flex-col justify-between">
      
      <div>
        {/* Navigation header */}
        <div className="flex items-center gap-4 mb-8">
          <button 
            onClick={() => { resetState(); router.push("/"); }}
            className="p-2.5 bg-slate-900/80 hover:bg-slate-900 border border-white/5 rounded-xl text-slate-400 hover:text-white cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl font-extrabold text-white">{getToolTitle()}</h1>
            <p className="text-[10px] text-slate-500">Step 1 of 3: Upload files</p>
          </div>
        </div>

        {/* Info panel */}
        <p className="text-xs text-slate-400 mb-6 leading-relaxed bg-slate-900/30 border border-white/5 p-3 rounded-xl">
          {getToolDesc()}
        </p>

        {/* Drag and Drop Zone */}
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`liquid-glass rounded-2xl p-8 text-center border border-dashed cursor-pointer transition-all flex flex-col items-center justify-center min-h-[180px] group ${
            dragActive 
              ? "border-emerald-400 bg-emerald-500/5 shadow-[0_0_20px_rgba(16,185,129,0.15)]" 
              : "border-slate-800 hover:border-slate-600 hover:bg-slate-900/20"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple={isMultiFile}
            accept={acceptedTypes}
            onChange={handleFileInputChange}
            className="hidden"
          />
          
          <div className="p-4 bg-slate-900/90 rounded-2xl border border-white/5 group-hover:scale-105 transition-transform mb-4 shadow">
            <Upload className="w-6 h-6 text-emerald-400" />
          </div>

          <h3 className="text-sm font-bold text-white mb-1">
            Drag & Drop your files here
          </h3>
          <p className="text-[10px] text-slate-500 mb-2">or tap to browse your system</p>
          <span className="text-[9px] font-bold text-emerald-500 bg-emerald-500/5 px-2 py-0.5 rounded border border-emerald-500/10">
            Accepting {acceptedText}
          </span>
        </div>

        {/* Selected Files Section */}
        {files.length > 0 && (
          <div className="mt-8">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-xs font-bold tracking-widest text-slate-500 uppercase flex items-center gap-1.5">
                <Files className="w-3.5 h-3.5" />
                Files ({files.length})
              </h3>
              {isMultiFile && (
                <span className="text-[9px] text-slate-500">Order from top to bottom</span>
              )}
            </div>

            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {files.map((file, idx) => (
                <div
                  key={`${file.name}-${idx}`}
                  className="bg-slate-900/50 border border-white/5 rounded-xl p-3 flex justify-between items-center gap-3 animate-fade-in"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white truncate">{file.name}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">{formatBytes(file.size)}</p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {/* Reorder Buttons for Multi-file */}
                    {isMultiFile && (
                      <>
                        <button
                          onClick={() => moveFile(idx, "up")}
                          disabled={idx === 0}
                          className="p-1 text-slate-500 hover:text-white disabled:opacity-30 disabled:hover:text-slate-500 cursor-pointer disabled:cursor-not-allowed transition-colors"
                          title="Move Up"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => moveFile(idx, "down")}
                          disabled={idx === files.length - 1}
                          className="p-1 text-slate-500 hover:text-white disabled:opacity-30 disabled:hover:text-slate-500 cursor-pointer disabled:cursor-not-allowed transition-colors"
                          title="Move Down"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => removeFile(idx)}
                      className="p-1 text-slate-500 hover:text-red-400 cursor-pointer transition-colors ml-1"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AI Summarizer Settings Panel */}
        {tool === "summarize" && files.length > 0 && (
          <div className="mt-8 bg-slate-900/30 border border-white/5 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-4">
              <Settings2 className="w-4 h-4 text-emerald-400" />
              <h3 className="text-xs font-bold tracking-widest text-white uppercase">AI Output Preferences</h3>
            </div>

            <div className="space-y-4">
              {/* Length Preferences */}
              <div>
                <label className="text-[10px] font-bold text-slate-500 tracking-wider uppercase block mb-2">Summary Length</label>
                <div className="grid grid-cols-3 gap-2">
                  {(["short", "medium", "long"] as const).map((len) => (
                    <button
                      key={len}
                      onClick={() => setSummarySettings(prev => ({ ...prev, length: len }))}
                      className={`text-xs py-2 rounded-xl border text-center font-medium capitalize cursor-pointer transition-all ${
                        summarySettings.length === len
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                          : "bg-slate-900/60 text-slate-400 border-white/5 hover:border-slate-700"
                      }`}
                    >
                      {len}
                    </button>
                  ))}
                </div>
              </div>

              {/* Formatting Styles */}
              <div>
                <label className="text-[10px] font-bold text-slate-500 tracking-wider uppercase block mb-2">Summary Format</label>
                <div className="grid grid-cols-3 gap-2">
                  {(["bullet", "key-takeaways", "paragraph"] as const).map((fmt) => (
                    <button
                      key={fmt}
                      onClick={() => setSummarySettings(prev => ({ ...prev, style: fmt }))}
                      className={`text-[10px] py-2 px-1 rounded-xl border text-center font-medium capitalize cursor-pointer transition-all ${
                        summarySettings.style === fmt
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                          : "bg-slate-900/60 text-slate-400 border-white/5 hover:border-slate-700"
                      }`}
                    >
                      {fmt === "key-takeaways" ? "takeaways" : fmt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Action Footer */}
      <div className="mt-8 pt-4 border-t border-white/5 flex flex-col gap-3">
        <button
          onClick={triggerProcessing}
          disabled={files.length === 0}
          className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-600 border border-emerald-400/25 rounded-2xl font-extrabold text-xs text-[#05080c] tracking-widest uppercase cursor-pointer disabled:cursor-not-allowed hover:shadow-[0_0_30px_rgba(16,185,129,0.25)] transition-all flex items-center justify-center gap-2 group"
        >
          {tool === "summarize" && <Sparkles className="w-4 h-4" />}
          {tool === "summarize" ? "Synthesize Summary" : tool === "merge" ? `Merge ${files.length} PDFs` : "Convert File"}
        </button>
      </div>

    </main>
  );
}