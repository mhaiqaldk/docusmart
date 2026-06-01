"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { PDFDocument } from "pdf-lib";

export type DocuSmartTool = "summarize" | "merge" | "pdf-to-txt" | "img-to-pdf" | null;
export type DocuSmartStep = "idle" | "upload" | "processing" | "result" | "history";

export interface HistoryItem {
  id: string;
  timestamp: string;
  tool: string;
  fileNames: string[];
  summaryResult?: string;
  fileName?: string;
}

export interface SummarySettings {
  length: "short" | "medium" | "long";
  style: "paragraph" | "bullet" | "key-takeaways";
}

interface DocuSmartContextType {
  files: File[];
  setFiles: React.Dispatch<React.SetStateAction<File[]>>;
  tool: DocuSmartTool;
  setTool: (tool: DocuSmartTool) => void;
  summarySettings: SummarySettings;
  setSummarySettings: React.Dispatch<React.SetStateAction<SummarySettings>>;
  
  // Progress states
  progressPercent: number;
  progressMessage: string;
  
  // Results
  summaryResult: string;
  outputFileUrl: string;
  outputFileName: string;
  
  // Actions
  triggerProcessing: () => Promise<void>;
  resetState: () => void;
  
  // History
  history: HistoryItem[];
  clearHistory: () => void;
  loadHistoryItem: (item: HistoryItem) => void;
}

const DocuSmartContext = createContext<DocuSmartContextType | undefined>(undefined);

export const DocuSmartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [tool, setToolState] = useState<DocuSmartTool>(null);
  const [summarySettings, setSummarySettings] = useState<SummarySettings>({
    length: "medium",
    style: "bullet",
  });
  
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressMessage, setProgressMessage] = useState("");
  const [summaryResult, setSummaryResult] = useState("");
  const [outputFileUrl, setOutputFileUrl] = useState("");
  const [outputFileName, setOutputFileName] = useState("");
  const [history, setHistory] = useState<HistoryItem[]>([]);

  // Load history from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("docusmart_history");
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  const setTool = (selectedTool: DocuSmartTool) => {
    setToolState(selectedTool);
    if (selectedTool) {
      router.push("/upload");
    }
  };

  const resetState = () => {
    setFiles([]);
    setToolState(null);
    setProgressPercent(0);
    setProgressMessage("");
    setSummaryResult("");
    setOutputFileUrl("");
    setOutputFileName("");
  };

  const saveToHistory = (item: Omit<HistoryItem, "id" | "timestamp">) => {
    const newItem: HistoryItem = {
      ...item,
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    const updated = [newItem, ...history].slice(0, 30); // Keep last 30 items
    setHistory(updated);
    localStorage.setItem("docusmart_history", JSON.stringify(updated));
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem("docusmart_history");
  };

  const loadHistoryItem = (item: HistoryItem) => {
    resetState();
    setToolState(item.tool as DocuSmartTool);
    if (item.summaryResult) {
      setSummaryResult(item.summaryResult);
    }
    if (item.fileName) {
      setOutputFileName(item.fileName);
    }
    router.push("/result");
  };

  // Helper to load external script dynamically
  const loadScript = (src: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }
      const script = document.createElement("script");
      script.src = src;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Script load error for ${src}`));
      document.head.appendChild(script);
    });
  };

  // Dynamically load PDF.js and extract text from files
  const extractPdfText = async (file: File): Promise<string> => {
    setProgressMessage("Loading PDF core libraries...");
    await loadScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");
    
    const pdfjsLib = (window as any)["pdfjs-dist/build/pdf"];
    pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    
    setProgressMessage(`Reading: ${file.name}...`);
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;
    
    let text = "";
    const totalPages = pdf.numPages;
    
    for (let i = 1; i <= totalPages; i++) {
      const pagePercent = Math.floor((i / totalPages) * 100);
      setProgressPercent(Math.floor(10 + pagePercent * 0.4)); // Scaled to fit overall progress
      setProgressMessage(`Extracting pages: ${i} / ${totalPages} (${pagePercent}%)`);
      
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item: any) => item.str).join(" ");
      text += pageText + "\n";
    }
    
    return text;
  };

  // Processing triggers
  const triggerProcessing = async () => {
    if (files.length === 0 || !tool) return;
    
    router.push("/processing");
    setProgressPercent(5);
    setProgressMessage("Preparing document operations...");
    
    try {
      if (tool === "summarize") {
        const file = files[0];
        const extractedText = await extractPdfText(file);
        
        setProgressPercent(60);
        setProgressMessage("Connecting to AI Summarizer engine...");
        
        const response = await fetch("/api/summarize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: extractedText,
            fileName: file.name,
            settings: summarySettings,
          }),
        });
        
        setProgressPercent(85);
        setProgressMessage("Finishing AI synthesis...");
        
        if (!response.ok) {
          throw new Error("AI Summarization failed on server.");
        }
        
        const data = await response.json();
        setSummaryResult(data.summary);
        
        setProgressPercent(100);
        setProgressMessage("Summarization completed!");
        
        saveToHistory({
          tool: "summarize",
          fileNames: [file.name],
          summaryResult: data.summary,
        });
        
        setTimeout(() => router.push("/result"), 800);
      }
      
      else if (tool === "merge") {
        setProgressMessage("Reading documents for merge...");
        setProgressPercent(20);
        
        const mergedPdf = await PDFDocument.create();
        const totalFiles = files.length;
        
        for (let i = 0; i < totalFiles; i++) {
          const file = files[i];
          const filePercent = Math.floor(((i + 1) / totalFiles) * 100);
          setProgressPercent(20 + Math.floor(filePercent * 0.6));
          setProgressMessage(`Processing document ${i + 1} of ${totalFiles}: ${file.name}`);
          
          const arrayBuffer = await file.arrayBuffer();
          const pdf = await PDFDocument.load(arrayBuffer);
          const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
          copiedPages.forEach((page) => mergedPdf.addPage(page));
        }
        
        setProgressMessage("Assembling output PDF package...");
        setProgressPercent(90);
        
        const mergedPdfBytes = await mergedPdf.save();
        const blob = new Blob([mergedPdfBytes as any], { type: "application/pdf" });
        const downloadUrl = URL.createObjectURL(blob);
        
        setOutputFileUrl(downloadUrl);
        const name = `docusmart_merged_${Date.now().toString().slice(-4)}.pdf`;
        setOutputFileName(name);
        
        setProgressPercent(100);
        setProgressMessage("Merge operation completed successfully!");
        
        saveToHistory({
          tool: "merge",
          fileNames: files.map(f => f.name),
          fileName: name,
        });
        
        setTimeout(() => router.push("/result"), 800);
      }
      
      else if (tool === "pdf-to-txt") {
        const file = files[0];
        const extractedText = await extractPdfText(file);
        
        setProgressPercent(75);
        setProgressMessage("Creating text output stream...");
        
        const blob = new Blob([extractedText], { type: "text/plain;charset=utf-8" });
        const downloadUrl = URL.createObjectURL(blob);
        
        setOutputFileUrl(downloadUrl);
        const name = `${file.name.replace(/\.[^/.]+$/, "")}_extracted.txt`;
        setOutputFileName(name);
        
        setProgressPercent(100);
        setProgressMessage("Text conversion completed!");
        
        saveToHistory({
          tool: "pdf-to-txt",
          fileNames: [file.name],
          fileName: name,
        });
        
        setTimeout(() => router.push("/result"), 800);
      }
      
      else if (tool === "img-to-pdf") {
        setProgressMessage("Structuring PDF catalog wrapper...");
        setProgressPercent(15);
        
        const pdfDoc = await PDFDocument.create();
        const totalFiles = files.length;
        
        for (let i = 0; i < totalFiles; i++) {
          const file = files[i];
          const filePercent = Math.floor(((i + 1) / totalFiles) * 100);
          setProgressPercent(15 + Math.floor(filePercent * 0.75));
          setProgressMessage(`Converting image ${i + 1} of ${totalFiles}: ${file.name}`);
          
          const arrayBuffer = await file.arrayBuffer();
          const page = pdfDoc.addPage();
          
          let img;
          if (file.type === "image/png") {
            img = await pdfDoc.embedPng(arrayBuffer);
          } else {
            // Default to JPG/JPEG embedding
            img = await pdfDoc.embedJpg(arrayBuffer);
          }
          
          const { width, height } = img.scale(0.8);
          page.setSize(width + 40, height + 40); // add simple padding margins
          page.drawImage(img, {
            x: 20,
            y: 20,
            width,
            height,
          });
        }
        
        setProgressMessage("Compiling images to unified PDF...");
        setProgressPercent(95);
        
        const pdfBytes = await pdfDoc.save();
        const blob = new Blob([pdfBytes as any], { type: "application/pdf" });
        const downloadUrl = URL.createObjectURL(blob);
        
        setOutputFileUrl(downloadUrl);
        const name = `docusmart_image_catalog_${Date.now().toString().slice(-4)}.pdf`;
        setOutputFileName(name);
        
        setProgressPercent(100);
        setProgressMessage("Image-to-PDF catalog created!");
        
        saveToHistory({
          tool: "img-to-pdf",
          fileNames: files.map(f => f.name),
          fileName: name,
        });
        
        setTimeout(() => router.push("/result"), 800);
      }
    } catch (error) {
      console.error("Processing failed", error);
      setProgressMessage(`Error: ${error instanceof Error ? error.message : "Operation encountered an issue."}`);
      setProgressPercent(0);
      
      // Delay before redirecting to allow user to read error
      setTimeout(() => router.push("/"), 3500);
    }
  };

  return (
    <DocuSmartContext.Provider
      value={{
        files,
        setFiles,
        tool,
        setTool,
        summarySettings,
        setSummarySettings,
        progressPercent,
        progressMessage,
        summaryResult,
        outputFileUrl,
        outputFileName,
        triggerProcessing,
        resetState,
        history,
        clearHistory,
        loadHistoryItem,
      }}
    >
      {children}
    </DocuSmartContext.Provider>
  );
};

export const useDocuSmart = () => {
  const context = useContext(DocuSmartContext);
  if (context === undefined) {
    throw new Error("useDocuSmart must be used within a DocuSmartProvider");
  }
  return context;
};
