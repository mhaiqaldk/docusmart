"use client";

import { useState, DragEvent, useRef } from "react";
import Link from "next/link";

export default function ConvertPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [extractedText, setExtractedText] = useState("");
  const [copied, setCopied] = useState(false);
  const [stats, setStats] = useState({ pageCount: 0, wordCount: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (file: File) => {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setErrorMsg("Error: Please select a valid PDF file.");
      setSelectedFile(null);
      return;
    }
    setErrorMsg("");
    setSelectedFile(file);
    setExtractedText("");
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
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleConvertSubmit = async () => {
    if (!selectedFile) {
      setErrorMsg("Please select or drop a PDF file first.");
      return;
    }

    setIsConverting(true);
    setErrorMsg("");
    setExtractedText("");
    setStatusMessage("Uploading document...");

    const progressMessages = [
      "Reading PDF layout...",
      "Extracting text streams...",
      "Structuring text layout..."
    ];

    let msgIdx = 0;
    const progressTimer = setInterval(() => {
      if (msgIdx < progressMessages.length) {
        setStatusMessage(progressMessages[msgIdx]);
        msgIdx++;
      }
    }, 1000);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch("/api/convert", {
        method: "POST",
        body: formData,
      });

      clearInterval(progressTimer);
      const resData = await response.json();

      if (!response.ok || !resData.success) {
        throw new Error(resData.error || "Failed to convert the PDF file.");
      }

      setStatusMessage("Conversion complete!");
      setExtractedText(resData.text);
      setStats({
        pageCount: resData.pageCount,
        wordCount: resData.wordCount
      });
    } catch (err: unknown) {
      clearInterval(progressTimer);
      console.error(err);
      setErrorMsg(err instanceof Error && err.message ? err.message : "An error occurred during PDF conversion.");
    } finally {
      setIsConverting(false);
    }
  };

  const handleCopyText = () => {
    if (!extractedText) return;
    navigator.clipboard.writeText(extractedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    if (!extractedText || !selectedFile) return;
    
    const blob = new Blob([extractedText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${selectedFile.name.replace(/\.pdf$/i, "")}_extracted.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800 p-6 font-sans">
      <div className={`mx-auto bg-white rounded-xl border border-slate-200 shadow-sm p-6 mt-8 transition-all ${
        extractedText ? "max-w-2xl" : "max-w-md"
      }`}>
        
        {/* Navigation Breadcrumb */}
        <div className="font-mono text-xs text-slate-500 mb-4 flex gap-2 items-center">
          <Link href="/" className="hover:text-blue-600 transition">Home</Link>
          <span>/</span>
          <span className="text-slate-700 font-medium">PDF to Text</span>
        </div>

        <h1 className="text-3xl font-extrabold tracking-[-0.03em] mb-2 text-slate-900 border-b border-slate-100 pb-3">
          PDF to Text Converter
        </h1>
        
        <p className="text-sm text-slate-600 mb-6">
          Upload a PDF document to extract all page contents into editable raw plain text.
        </p>

        {/* Input Phase */}
        {!isConverting && !extractedText && (
          <div>
            {/* Drag and Drop Zone */}
            <div
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer ${
                isDragOver 
                  ? "border-blue-500 bg-blue-50" 
                  : selectedFile 
                    ? "border-emerald-300 bg-emerald-50/30" 
                    : "border-slate-300 hover:border-slate-400 bg-slate-50/50"
              }`}
            >
              <div className="flex justify-center mb-3">
                {selectedFile ? (
                  <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-500">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7v12a2 2 0 002 2h8a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 0V4a2 2 0 00-2-2H4a2 2 0 00-2 2v10a2 2 0 002 2h3" />
                    </svg>
                  </div>
                )}
              </div>

              <p className="text-slate-700 font-medium mb-1 text-sm">
                {selectedFile ? selectedFile.name : "Drag & Drop your PDF file here"}
              </p>
              <p className="text-xs text-slate-400 mb-4">
                {selectedFile ? `${(selectedFile.size / 1024).toFixed(1)} KB` : "Supports PDF documents up to 5MB"}
              </p>

              <span className="inline-block bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs py-2 px-4 rounded-lg cursor-pointer border border-slate-300 transition">
                Choose File
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileChange(e.target.files[0]);
                  }
                }}
              />
            </div>

            {/* Error message */}
            {errorMsg && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-medium flex items-start gap-2">
                <svg className="w-4 h-4 text-red-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Action buttons */}
            <div className="mt-6 flex justify-between gap-4">
              <Link
                href="/"
                className="flex-1 text-center bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 border border-slate-300 rounded-lg text-sm font-medium transition"
              >
                Cancel
              </Link>
              <button
                onClick={handleConvertSubmit}
                disabled={!selectedFile}
                className={`flex-1 text-center py-2.5 rounded-lg text-sm font-medium transition shadow-sm ${
                  selectedFile
                    ? "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                    : "bg-slate-300 text-slate-500 cursor-not-allowed"
                }`}
              >
                Convert to Text
              </button>
            </div>
          </div>
        )}

        {/* Loading Phase */}
        {isConverting && (
          <div className="text-center py-8">
            <div className="relative w-12 h-12 mx-auto mb-6 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-slate-100"></div>
              <div className="absolute inset-0 rounded-full border-4 border-t-blue-600 animate-spin"></div>
            </div>
            <p className="text-sm font-semibold text-slate-700 mb-2">{statusMessage}</p>
            <p className="text-xs text-slate-400">Performing optical text scan on server node...</p>
          </div>
        )}

        {/* Output/Result Phase */}
        {extractedText && (
          <div>
            {/* Stats Summary */}
            <div className="flex gap-4 p-3 bg-slate-50 border border-slate-200 rounded-lg mb-4 text-xs font-semibold text-slate-600 justify-around">
              <div>Pages: <span className="text-blue-600">{stats.pageCount}</span></div>
              <div className="border-l border-slate-300 pl-4">Word Count: <span className="text-blue-600">{stats.wordCount.toLocaleString()}</span></div>
            </div>

            {/* Textarea Preview Container */}
            <div className="mb-6 relative">
              <textarea
                readOnly
                value={extractedText}
                className="w-full h-80 p-4 border border-slate-200 bg-slate-50 rounded-xl text-xs text-slate-700 font-mono focus:outline-none focus:border-slate-300 resize-none select-text leading-relaxed"
                placeholder="No text extracted"
              />
              <div className="absolute bottom-2.5 right-2.5 flex gap-2">
                <button
                  onClick={handleCopyText}
                  className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg border transition shadow-sm flex items-center gap-1.5 bg-white text-slate-700 border-slate-200`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    {copied ? (
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2" />
                    )}
                  </svg>
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
            </div>

            {/* Actions for output */}
            <div className="flex gap-4 border-t border-slate-100 pt-4 justify-between">
              <button
                onClick={handleDownloadTxt}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2.5 px-4 rounded-lg text-center transition shadow-sm flex items-center justify-center gap-1.5"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download (.txt)
              </button>
              <button
                onClick={() => {
                  setSelectedFile(null);
                  setExtractedText("");
                }}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs font-semibold py-2.5 px-4 rounded-lg text-center transition shadow-sm"
              >
                Convert New File
              </button>
              <Link
                href="/"
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs font-semibold py-2.5 px-4 rounded-lg text-center transition shadow-sm flex items-center justify-center"
              >
                Dashboard
              </Link>
            </div>
          </div>
        )}

      </div>
    </main>
  );
}
