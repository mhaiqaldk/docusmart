"use client";

import { useState, DragEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function UploadPage() {
  const router = useRouter();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleFileChange = (file: File) => {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setErrorMsg("Error: Please select a valid PDF file.");
      setSelectedFile(null);
      return;
    }
    setErrorMsg("");
    setSelectedFile(file);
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

  const handleUploadSubmit = () => {
    if (!selectedFile) {
      setErrorMsg("Please select or drop a PDF file first.");
      return;
    }

    // Read file as Base64 to transfer to the processing page via sessionStorage
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        try {
          sessionStorage.setItem("docusmart_pdf_base64", e.target.result as string);
          sessionStorage.setItem("docusmart_pdf_name", selectedFile.name);
          sessionStorage.setItem("docusmart_pdf_size", (selectedFile.size / 1024).toFixed(1) + " KB");
          router.push("/processing");
        } catch (storageError) {
          console.error("Storage error:", storageError);
          setErrorMsg("Failed to prepare file. The PDF may be too large to process in session storage.");
        }
      }
    };
    reader.onerror = () => {
      setErrorMsg("Failed to read the file. Please try another PDF.");
    };
    reader.readAsDataURL(selectedFile);
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800 p-6 font-sans">
      <div className="max-w-md mx-auto bg-white rounded-xl border border-slate-200 shadow-sm p-6 mt-8">
        
        {/* Navigation Breadcrumb */}
        <div className="font-mono text-xs text-slate-500 mb-4 flex gap-2 items-center">
          <Link href="/" className="hover:text-blue-600 transition">Home</Link>
          <span>/</span>
          <span className="text-slate-700 font-medium">CV summary</span>
        </div>

        <h1 className="text-3xl font-extrabold tracking-[-0.03em] mb-2 text-slate-900 border-b border-slate-100 pb-3">
          Summarise a CV
        </h1>
        
        <p className="text-sm text-slate-600 mb-6">
          Upload a CV as a PDF. We&apos;ll pull out the name, skills, experience and the main highlights.
        </p>

        {/* Drag and Drop Zone */}
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-all ${
            isDragOver 
              ? "border-blue-500 bg-blue-50" 
              : selectedFile 
                ? "border-emerald-300 bg-emerald-50/30" 
                : "border-slate-300 hover:border-slate-400 bg-slate-50/50"
          }`}
        >
          {/* Custom SVG Icon replacing Emoji */}
          <div className="flex justify-center mb-3">
            {selectedFile ? (
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
            ) : (
              <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-500">
                <svg className="w-6 h-6 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
            )}
          </div>

          <p className="text-slate-700 font-medium mb-2 text-sm">
            {selectedFile ? selectedFile.name : "Drop your CV here"}
          </p>

          <p className="text-xs text-slate-400 mb-4">
            {selectedFile 
              ? `${(selectedFile.size / 1024).toFixed(1)} KB` 
              : "Supports PDF format up to 5MB"
            }
          </p>

          <label className="inline-block bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs py-2 px-4 rounded-lg cursor-pointer border border-slate-300 transition">
            Choose File
            <input
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileChange(e.target.files[0]);
                }
              }}
            />
          </label>
        </div>

        {/* Error message with clean SVG */}
        {errorMsg && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-medium flex items-start gap-2">
            <svg className="w-4 h-4 text-red-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Privacy note: say where the CV goes before the user sends it */}
        <p className="mt-4 text-xs text-slate-500 leading-relaxed">
          The text of your CV is sent to an AI service (OpenRouter) to write the summary.
          DocuSmart doesn&apos;t keep your file. Results are saved only in this browser&apos;s history.
        </p>

        {/* Action Button */}
        <div className="mt-6 flex justify-between gap-4">
          <Link
            href="/"
            className="flex-1 text-center bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 rounded-lg border border-slate-300 text-sm font-medium transition"
          >
            Cancel
          </Link>
          <button
            onClick={handleUploadSubmit}
            disabled={!selectedFile}
            className={`flex-1 text-center py-2.5 rounded-lg text-sm font-medium transition shadow-sm ${
              selectedFile
                ? "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                : "bg-slate-300 text-slate-500 cursor-not-allowed"
            }`}
          >
            Summarise
          </button>
        </div>

      </div>
    </main>
  );
}