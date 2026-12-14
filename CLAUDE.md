# docusmart

Next.js 16 app + REST API: CV summarizer, news search and PDF tools. Live: https://docusmart.vercel.app; pushing `main` deploys it. Architecture, commands and the API error contract are in `../CLAUDE.md` (docusmart section) and `README.md`.

## How to verify (before saying a change is done)

Report what you checked, and also what you could not check.

1. **Checks:** `npm run lint` and `npm run build` (the build type-checks).
2. **Start:** the `docusmart` entry in `../.claude/launch.json` (port 3200).
3. **CV summarizer, like a first-timer,** at 375px and at desktop width: upload a real PDF (e.g. `../portfolio/assets/Resume_Muhammad_Haiqal_Dwikusuma.pdf`) → processing → result → history. Also upload a non-PDF and a file over the size limit: both give a clear error.
4. **Without keys** (there's no `.env.local` here by default) the summary comes from the local fallback parser and says so. With `OPENROUTER_API_KEY` set, check `?strict=true` and the LLM path too. Say which one you tested.
5. **API with curl** (see `../CLAUDE.md`): `/api/news?areas=list` answers with no key; `/api/summarize` and `/api/news` errors are `{ success: false, error, code }`.
6. **PDF tools:** merge two PDFs on `/merge` (runs fully in the browser) and run a conversion on the convert page.
7. **Layout:** no sideways scroll at 375px, readable contrast on the "highlighter on paper" look.
8. **Proof:** screenshots at both widths, the lint and build output, and the list of what wasn't checked. For bigger changes, offer a fresh read-only reviewer with only the diff and this checklist.
