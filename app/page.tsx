import Link from "next/link";

const tools = [
  { href: "/upload", name: "CV summary", line: "Drop in a CV, get the key points" },
  { href: "/news", name: "News search", line: "The latest headlines on any topic" },
  { href: "/merge", name: "Merge PDFs", line: "Join files into one, right here" },
  { href: "/convert", name: "PDF to text", line: "Pull the text out of any PDF" },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      <div className="max-w-5xl mx-auto px-5 sm:px-8 pt-6 pb-12">
        {/* Top bar */}
        <header className="flex items-center justify-between">
          <span className="flex items-center gap-2 font-bold text-slate-900 tracking-tight">
            <svg width="18" height="22" viewBox="0 0 18 22" aria-hidden="true">
              <path d="M1 1h11l5 5v15H1z" fill="#fffdf8" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M4 11h10" stroke="var(--color-mark)" strokeWidth="4" />
              <path d="M4 15.5h7" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            DocuSmart
          </span>
          <Link
            href="/history"
            className="font-mono text-xs text-slate-600 hover:text-slate-900 underline underline-offset-4 decoration-slate-300 hover:decoration-slate-900 transition"
          >
            History
          </Link>
        </header>

        <div className="grid md:grid-cols-[1.1fr_1fr] gap-12 md:gap-16 mt-12 md:mt-20 items-center">
          {/* Headline + main action */}
          <section>
            <p className="font-mono text-xs text-slate-500 mb-5">PDF tools · CV summaries · news</p>
            <h1 className="text-[2.75rem] leading-[1.02] sm:text-6xl font-extrabold text-slate-900 tracking-[-0.035em]">
              Make sense of your <span className="mark mark-draw">PDFs</span>.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 mt-5 max-w-md leading-relaxed">
              Summarise a CV in seconds, catch up on the news, merge PDFs or pull out their text. Nothing to install.
            </p>
            <Link
              href="/upload"
              className="group mt-8 inline-flex items-center gap-3 bg-slate-900 hover:bg-black text-white font-semibold text-base py-3.5 pl-6 pr-5 rounded-full transition"
            >
              Summarise a CV
              <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
          </section>

          {/* The product, shown: a CV and the summary it becomes */}
          <figure aria-hidden="true" className="stack mt-2 md:mt-0 w-full">
            <div className="sheet sheet-back" />
            <div className="sheet sheet-mid" />
            <div className="sheet sheet-top">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-200" />
                <div className="flex-1">
                  <div className="h-3 w-3/4 rounded bg-slate-800" />
                  <div className="h-2 w-1/2 rounded bg-slate-300 mt-2" />
                </div>
              </div>
              <div className="font-mono text-[10px] text-slate-500 mt-6">Experience</div>
              <div className="ln" style={{ width: "92%" }} />
              <div className="mt-[9px] text-[11px] leading-none">
                <span className="mark mark-draw text-slate-900 font-semibold">Built 4 web apps used every day</span>
              </div>
              <div className="ln" style={{ width: "80%" }} />
              <div className="ln" style={{ width: "86%" }} />
              <div className="font-mono text-[10px] text-slate-500 mt-5">Skills</div>
              <div className="ln" style={{ width: "64%" }} />
              <div className="ln" style={{ width: "72%" }} />
            </div>
            <div className="note">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-300">Summary</div>
              <ul>
                <li>Ships apps end to end</li>
                <li>React, Next.js, AI</li>
                <li>2 years of experience</li>
              </ul>
            </div>
          </figure>
        </div>

        {/* Tool index */}
        <nav aria-label="Tools" className="mt-14 md:mt-20">
          <p className="font-mono text-xs text-slate-500 mb-2">Contents</p>
          <ol className="border-t border-slate-900 md:grid md:grid-cols-4">
            {tools.map((tool, i) => (
              <li key={tool.href} className="border-b border-slate-200 md:border-b-0 md:border-r md:last:border-r-0 md:px-5 md:first:pl-0 md:last:pr-0">
                <Link
                  href={tool.href}
                  className="group flex md:flex-col items-baseline md:items-start gap-4 md:gap-6 py-4 md:py-5 hover:bg-white/60 transition -mx-2 px-2 md:mx-0 md:px-0 rounded-md md:h-full"
                >
                  <span className="font-mono text-xs text-slate-500 w-5 shrink-0">0{i + 1}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-slate-900 text-lg tracking-tight">{tool.name}</span>
                    <span className="block text-sm text-slate-500">{tool.line}</span>
                  </span>
                  <span aria-hidden="true" className="text-slate-400 group-hover:text-slate-900 transition-transform group-hover:translate-x-0.5 md:hidden">→</span>
                </Link>
              </li>
            ))}
          </ol>
          <p className="font-mono text-[11px] text-slate-500 mt-4">Your history is saved only in this browser.</p>
        </nav>
      </div>
    </main>
  );
}
