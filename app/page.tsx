import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-800 p-6 font-sans flex flex-col justify-between">
      
      <div className="max-w-md mx-auto w-full bg-white rounded-xl border border-slate-200 shadow-sm p-6 mt-8">
        
        {/* Title Section with Custom SVG Logo */}
        <div className="text-center border-b border-slate-100 pb-5 mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-blue-50 border border-blue-100 mb-3 text-blue-600">
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            DocuSmart
          </h1>
          <p className="text-xs text-slate-500 mt-1.5 font-medium">
            Mobile Web Application for PDF Tools & AI Summarization
          </p>
        </div>

        {/* Dynamic Navigation Links */}
        <div className="flex flex-col gap-3 mb-6">
          <Link
            href="/upload"
            className="bg-blue-600 hover:bg-blue-700 text-white py-3 px-5 rounded-xl font-semibold shadow-sm text-center text-sm transition flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Analyze New PDF
          </Link>
          
          <Link
            href="/history"
            className="bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 py-2.5 px-5 rounded-xl font-semibold shadow-sm text-center text-sm transition flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
            </svg>
            View History Log
          </Link>
        </div>

        {/* Feature Cards Checklist */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
            Application Suite Tools
          </h3>

          {/* Merge PDF Card */}
          <Link 
            href="/merge"
            className="bg-blue-50/50 border border-blue-200 hover:border-blue-300 p-4 rounded-xl flex items-center justify-between group transition block"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-100 border border-blue-200 flex items-center justify-center text-blue-600">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7v12a2 2 0 002 2h8a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 0V4a2 2 0 00-2-2H4a2 2 0 00-2 2v10a2 2 0 002 2h3" />
                </svg>
              </div>
              <div>
                <div className="text-sm font-bold text-blue-950">Merge PDF Files</div>
                <div className="text-[10px] text-blue-600 font-bold uppercase tracking-wide">Active (Week 7 Focus)</div>
              </div>
            </div>
            <span className="text-xs bg-blue-600 text-white px-2.5 py-1 rounded-lg font-bold uppercase tracking-wider scale-90 transition">
              Launch
            </span>
          </Link>

          {/* File Conversion Card */}
          <Link 
            href="/convert"
            className="bg-blue-50/50 border border-blue-200 hover:border-blue-300 p-4 rounded-xl flex items-center justify-between group transition block"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-100 border border-blue-200 flex items-center justify-center text-blue-600">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 7.89M21 3v5h-5" />
                </svg>
              </div>
              <div>
                <div className="text-sm font-bold text-blue-950">File Converter</div>
                <div className="text-[10px] text-blue-600 font-bold uppercase tracking-wide">Active (Week 7 Focus)</div>
              </div>
            </div>
            <span className="text-xs bg-blue-600 text-white px-2.5 py-1 rounded-lg font-bold uppercase tracking-wider scale-90 transition">
              Launch
            </span>
          </Link>

          {/* AI Summarization Card */}
          <Link 
            href="/upload"
            className="bg-blue-50/50 border border-blue-200 hover:border-blue-300 p-4 rounded-xl flex items-center justify-between group transition block"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-100 border border-blue-200 flex items-center justify-center text-blue-600">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <div className="text-sm font-bold text-blue-950">AI PDF Summarizer</div>
                <div className="text-[10px] text-blue-600 font-bold uppercase tracking-wide">Active (Week 4 Focus)</div>
              </div>
            </div>
            <span className="text-xs bg-blue-600 text-white px-2.5 py-1 rounded-lg font-bold uppercase tracking-wider scale-90 transition">
              Launch
            </span>
          </Link>
        </div>

      </div>

      {/* Course Group Info Footer */}
      <div className="max-w-md mx-auto w-full text-center mt-8 pt-4 border-t border-slate-200/60 pb-4">
        <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
          DocuSmart Project Group 2
        </div>
        <div className="text-[11px] text-slate-500 mt-2 space-y-1 font-medium leading-relaxed">
          <div>Muhammad Haiqal Dwikusuma (22/496221/PA/21330)</div>
          <div>Taichi Mori (21/483407/PA/21066)</div>
          <div>Abner Farrel J.H. Simanjuntak (21/477685/PA/20686)</div>
        </div>
      </div>

    </main>
  );
}