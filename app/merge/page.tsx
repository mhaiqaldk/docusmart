"use client";

import { useState, DragEvent, useRef } from "react";
import Link from "next/link";
import { PDFDocument } from "pdf-lib";

export default function MergePage() {
  const [files, setFiles] = useState<File[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isMerging, setIsMerging] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [mergedUrl, setMergedUrl] = useState("");
  const [mergedName, setMergedName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesChange = (newFiles: File[]) => {
    const validFiles = newFiles.filter(file => file.name.toLowerCase().endsWith(".pdf"));
    if (validFiles.length !== newFiles.length) {
      setErrorMsg("Warning: Only PDF files are accepted. Invalid files were skipped.");
    } else {
      setErrorMsg("");
    }
    
    setFiles(prev => [...prev, ...validFiles].slice(0, 10)); // Limit to 10 files
    setMergedUrl(""); // Reset previous merge output
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const onDragLeave = () => {
    setIsDragOver(false);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files) {
      handleFilesChange(Array.from(e.dataTransfer.files));
    }
  };

  const removeFile = (idxToRemove: number) => {
    setFiles(prev => prev.filter((_, idx) => idx !== idxToRemove));
    setMergedUrl("");
  };

  const moveFile = (index: number, direction: "up" | "down") => {
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === files.length - 1) return;

    const targetIndex = direction === "up" ? index - 1 : index + 1;
    const reordered = [...files];
    const temp = reordered[index];
    reordered[index] = reordered[targetIndex];
    reordered[targetIndex] = temp;
    
    setFiles(reordered);
    setMergedUrl("");
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    return (bytes / 1024).toFixed(1) + " KB";
  };

  const handleMergeSubmit = async () => {
    if (files.length < 2) {
      setErrorMsg("Please upload at least 2 PDF files to merge.");
      return;
    }

    setIsMerging(true);
    setErrorMsg("");
    setMergedUrl("");

    try {
      // client-side PDF merge using pdf-lib
      const mergedPdf = await PDFDocument.create();
      
      for (const file of files) {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await PDFDocument.load(arrayBuffer);
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));
      }

      const mergedPdfBytes = await mergedPdf.save();
      const blob = new Blob([mergedPdfBytes as BlobPart], { type: "application/pdf" });
      const downloadUrl = URL.createObjectURL(blob);
      
      setMergedUrl(downloadUrl);
      setMergedName(`docusmart_merged_${Date.now().toString().slice(-4)}.pdf`);
    } catch (err: unknown) {
      console.error(err);
      setErrorMsg(err instanceof Error && err.message ? err.message : "An error occurred while merging your PDF files.");
    } finally {
      setIsMerging(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800 p-6 font-sans">
      <div className="max-w-md mx-auto bg-white rounded-xl border border-slate-200 shadow-sm p-6 mt-8">
        
        {/* Navigation Breadcrumb */}
        <div className="font-mono text-xs text-slate-500 mb-4 flex gap-2 items-center">
          <Link href="/" className="hover:text-blue-600 transition">Home</Link>
          <span>/</span>
          <span className="text-slate-700 font-medium">Merge PDFs</span>
        </div>

        <h1 className="text-3xl font-extrabold tracking-[-0.03em] mb-2 text-slate-900 border-b border-slate-100 pb-3">
          Merge PDF Files
        </h1>
        
        <p className="text-sm text-slate-600 mb-6">
          Upload 2 or more PDF documents, arrange them in your preferred order, and merge them into a single file.
        </p>

        {/* Drag and Drop Zone */}
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer ${
            isDragOver 
              ? "border-blue-500 bg-blue-50" 
              : "border-slate-300 hover:border-slate-400 bg-slate-50/50"
          }`}
        >
          <div className="flex justify-center mb-3">
            <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-500">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
            </div>
          </div>

          <p className="text-slate-700 font-medium mb-1 text-sm">
            Drag & Drop PDF files here
          </p>
          <p className="text-xs text-slate-400 mb-4">
            Select up to 10 files to combine
          </p>

          <span className="inline-block bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs py-2 px-4 rounded-lg cursor-pointer border border-slate-300 transition">
            Choose Files
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) {
                handleFilesChange(Array.from(e.target.files));
              }
            }}
          />
        </div>

        {/* Selected Files List */}
        {files.length > 0 && (
          <div className="mt-6 border-t border-slate-100 pt-4">
            <h3 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-400 mb-3">
              Document Sequence ({files.length})
            </h3>
            
            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {files.map((file, idx) => (
                <div key={idx} className="flex items-center justify-between bg-slate-55 border border-slate-100 p-2.5 rounded-lg text-xs gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-800 truncate">{file.name}</p>
                    <p className="text-slate-400 text-[10px]">{formatBytes(file.size)}</p>
                  </div>
                  
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => moveFile(idx, "up")}
                      disabled={idx === 0}
                      className="p-1 hover:bg-slate-100 rounded text-slate-500 disabled:opacity-20 disabled:hover:bg-transparent"
                      title="Move Up"
                    >
                      ▲
                    </button>
                    <button
                      onClick={() => moveFile(idx, "down")}
                      disabled={idx === files.length - 1}
                      className="p-1 hover:bg-slate-100 rounded text-slate-500 disabled:opacity-20 disabled:hover:bg-transparent"
                      title="Move Down"
                    >
                      ▼
                    </button>
                    <button
                      onClick={() => removeFile(idx)}
                      className="p-1 hover:bg-red-50 text-red-500 rounded ml-1"
                      title="Remove"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error message */}
        {errorMsg && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-medium flex items-start gap-2 animate-fade-in">
            <svg className="w-4 h-4 text-red-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Actions or Merged Result */}
        {mergedUrl ? (
          <div className="mt-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
            <div className="flex justify-center mb-2">
              <div className="w-10 h-10 rounded-full bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-600">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
            <h3 className="text-sm font-bold text-slate-800 mb-1">Merge Completed Successfully!</h3>
            <p className="text-xs text-slate-500 mb-4 truncate px-4">{mergedName}</p>
            
            <div className="flex gap-3">
              <a
                href={mergedUrl}
                download={mergedName}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-lg text-center text-sm shadow transition"
              >
                Download PDF
              </a>
              <button
                onClick={() => {
                  setFiles([]);
                  setMergedUrl("");
                }}
                className="flex-1 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 py-2.5 rounded-lg text-center text-sm transition"
              >
                Clear All
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 flex justify-between gap-4">
            <Link
              href="/"
              className="flex-1 text-center bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 border border-slate-300 rounded-lg text-sm font-medium transition"
            >
              Cancel
            </Link>
            <button
              onClick={handleMergeSubmit}
              disabled={files.length < 2 || isMerging}
              className={`flex-1 text-center py-2.5 rounded-lg text-sm font-medium transition shadow-sm ${
                files.length >= 2 && !isMerging
                  ? "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                  : "bg-slate-300 text-slate-500 cursor-not-allowed"
              }`}
            >
              {isMerging ? "Merging..." : "Merge PDFs"}
            </button>
          </div>
        )}

      </div>
    </main>
  );
}
