# DocuSmart

**DocuSmart** is a Next.js (TypeScript) web app and REST API for document processing:

1. **CV / Resume summarizer:** upload a PDF CV and get a structured JSON summary (name, location, work experience) from an LLM via **OpenRouter**.
2. **News search:** search recent news for a configurable area (tech, AI, finance…) via **Tavily**, formatted as title / summary / source / date.

It also includes a web UI for both features, plus PDF merge and PDF → text tools.

---

## Table of contents

- [Features](#features)
- [Quick start (local)](#quick-start-local)
- [Quick start (Docker)](#quick-start-docker)
- [Environment variables](#environment-variables)
- [API reference](#api-reference)
- [Project structure](#project-structure)
- [Error handling](#error-handling)
- [Assumptions & limitations](#assumptions--limitations)
- [Troubleshooting](#troubleshooting)

---

## Features

| Feature | Endpoint | UI page | Powered by |
|---|---|---|---|
| CV / Resume summarizer | `POST /api/summarize` | `/upload` | `pdf-parse` + OpenRouter LLM |
| News search by area | `GET`/`POST /api/news` | `/news` | Tavily Search API |
| PDF → text | `POST /api/convert` | `/convert` | `pdf-parse` |
| Merge PDFs | (client-side) | `/merge` | `pdf-lib` |
| History | (browser localStorage) | `/history` | n/a |

---

## Quick start (local)

**Prerequisites:** Node.js 20+ and npm, an [OpenRouter API key](https://openrouter.ai/keys) (free) and a [Tavily API key](https://app.tavily.com/) (free).

```bash
git clone https://github.com/mhaiqaldk/docusmart.git
cd docusmart
npm install
cp .env.example .env.local     # then edit .env.local and paste your API keys
npm run dev
```

Open <http://localhost:3000>.

For a production build:

```bash
npm run build
npm start
```

---

## Quick start (Docker)

**Prerequisite:** [Docker Desktop](https://www.docker.com/products/docker-desktop/) (includes Docker Compose).

```bash
cp .env.example .env           # Compose reads .env, so paste your API keys here
docker compose up --build -d
```

Open <http://localhost:3000>. Stop it with `docker compose down`.

Without Compose:

```bash
docker build -t docusmart .
docker run -p 3000:3000 \
  -e OPENROUTER_API_KEY=your_key \
  -e TAVILY_API_KEY=your_key \
  docusmart
```

The image is a multi-stage build on `node:20-alpine` using Next.js `standalone` output. It runs as a non-root user, and API keys are passed at runtime only, never baked into the image.

---

## Environment variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `OPENROUTER_API_KEY` | yes (Feature 1) | n/a | OpenRouter API key |
| `OPENROUTER_MODEL` | no | `google/gemma-4-31b-it:free` | LLM model id. `openrouter/free` is used automatically as a backup |
| `TAVILY_API_KEY` | yes (Feature 2) | n/a | Tavily API key |
| `DEFAULT_NEWS_AREA` | no | `tech` | Area used when a news request has no query or area |
| `MAX_PDF_SIZE_MB` | no | `10` | Maximum upload size |
| `MAX_PDF_PAGES` | no | `100` | Maximum pages in an uploaded PDF |
| `NEXT_PUBLIC_SITE_URL` | no | `http://localhost:3000` | Sent to OpenRouter as `HTTP-Referer` |

> Free OpenRouter models come and go. If summaries fail, pick a current free model from <https://openrouter.ai/models?max_price=0> and set `OPENROUTER_MODEL`.

---

## API reference

All responses are JSON. Successful responses include `"success": true`.

### `POST /api/summarize`: summarize a CV

Upload a PDF as `multipart/form-data` in the field **`file`**.

```bash
curl -F "file=@resume.pdf" http://localhost:3000/api/summarize
```

**Response `200`**

```json
{
  "success": true,
  "name": "Jane Doe",
  "location": "Bandung, Indonesia",
  "workExperience": "Senior Software Engineer at Tokopedia since 2021, leading a team of five building payment microservices in Go and Kubernetes. Previously a Software Engineer at Gojek (2018–2021) building React Native features for the driver app.",
  "summary": "Software engineer with 6+ years of experience in backend and mobile development…",
  "keyTakeaways": ["Led a team of 5 on payment microservices", "…"],
  "topics": ["Go", "Kubernetes", "React Native", "Microservices"],
  "fileName": "resume.pdf",
  "pageCount": 1,
  "wordCount": 59,
  "readingTime": 1,
  "source": "llm",
  "model": "google/gemma-4-31b-it:free",
  "isRealAI": true
}
```

- `name`, `location` and `workExperience` are the required summary fields; the rest are extras.
- If the LLM is unreachable, a **local heuristic parser** is used so the API still answers. The response then has `"source": "fallback"` and an `llmError` message.
- Add `?strict=true` to get an error response instead of the fallback.

### `GET /api/news`: search news

| Query param | Description |
|---|---|
| `area` | Preset key (`tech`, `ai`, `business`, `finance`, `startups`, `science`, `health`, `jobs`) **or any free text** (e.g. `renewable energy`) |
| `query` (or `q`) | Optional keywords, combined with the area |
| `days` | Only news from the last N days (1–30, default 7) |
| `max` | Number of articles (1–20, default 8) |

```bash
curl "http://localhost:3000/api/news?area=ai"
curl "http://localhost:3000/api/news?query=layoffs&area=tech&days=3&max=5"
curl "http://localhost:3000/api/news?area=renewable%20energy"
curl "http://localhost:3000/api/news?areas=list"      # list preset areas
```

### `POST /api/news`: same search, JSON body

```bash
curl -X POST http://localhost:3000/api/news \
  -H "Content-Type: application/json" \
  -d '{"query": "funding", "area": "startups", "days": 7, "maxResults": 5}'
```

**Response `200`**

```json
{
  "success": true,
  "query": "artificial intelligence AI developments",
  "area": "AI Developments",
  "days": 7,
  "answer": "Short AI-generated overview of the results…",
  "total": 8,
  "articles": [
    {
      "title": "Article title",
      "summary": "Short summary / snippet of the article…",
      "source": "techxplore.com",
      "url": "https://techxplore.com/news/…",
      "publishedDate": "2026-11-05T19:40:11.000Z",
      "score": 0.64
    }
  ]
}
```

Articles are sorted newest first. `publishedDate` is ISO-8601 (or `null` if unknown).

### `POST /api/convert`: PDF → text

```bash
curl -F "file=@document.pdf" http://localhost:3000/api/convert
# → { "success": true, "fileName", "pageCount", "wordCount", "text" }
```

---

## Project structure

```
app/
  api/
    summarize/route.ts   # Feature 1: PDF CV → LLM JSON summary
    news/route.ts        # Feature 2: Tavily news search (GET + POST)
    convert/route.ts     # PDF → plain text
  upload/ processing/ result/   # CV summarizer UI flow
  news/                  # News search UI
  convert/ merge/ history/      # Other tools
lib/
  api.ts                 # ApiError + consistent JSON error responses
  pdf.ts                 # Upload validation + PDF text extraction (pdf-parse v2)
  openrouter.ts          # OpenRouter client, prompt, JSON parsing/validation
  tavily.ts              # Tavily client, preset areas, result formatting
Dockerfile               # Multi-stage production image
docker-compose.yml       # One-command run
.env.example             # Template for configuration
```

**Tech stack:** Next.js 16 (App Router, route handlers), React 19, TypeScript, Tailwind CSS 4, `pdf-parse` 2, `pdf-lib`, OpenRouter, Tavily.

---

## Error handling

Every error uses the same shape:

```json
{ "success": false, "error": "Human readable message", "code": "MACHINE_CODE" }
```

| HTTP | Code(s) | When |
|---|---|---|
| 400 | `NO_FILE`, `EMPTY_FILE`, `NOT_A_PDF`, `INVALID_FORM`, `INVALID_QUERY`, `INVALID_JSON` | Bad input |
| 413 | `FILE_TOO_LARGE` | PDF bigger than `MAX_PDF_SIZE_MB` |
| 413 | `TOO_MANY_PAGES` | PDF has more pages than `MAX_PDF_PAGES` |
| 422 | `NO_TEXT`, `PDF_PARSE_FAILED` | Scanned/image-only, corrupted or password-protected PDF |
| 502 | `LLM_ERROR`, `LLM_BAD_RESPONSE`, `SEARCH_ERROR`, `*_UNREACHABLE` | OpenRouter / Tavily failed |
| 503 | `LLM_NOT_CONFIGURED`, `SEARCH_NOT_CONFIGURED` | Missing API key |
| 504 | `LLM_TIMEOUT`, `SEARCH_TIMEOUT` | Upstream timed out |
| 500 | `INTERNAL_ERROR` | Unexpected error (details are logged server-side only) |

PDFs are validated by their content (`%PDF-` header), not just the file extension.

---

## Assumptions & limitations

**Assumptions**
- Uploaded CVs are **text-based PDFs** (exported from Word, Google Docs, LaTeX, etc.). Scanned/image-only PDFs are rejected with a clear `NO_TEXT` error; OCR is out of scope.
- CVs are mainly in English (the LLM handles other languages reasonably, but prompts and the fallback parser are tuned for English).
- "Location" means where the candidate is currently based, as stated in the CV. If it isn't stated, the API returns `"Unknown"` rather than guessing.
- A news "area" is either one of the presets or free text; it is turned into a search query for Tavily's `news` topic.

**Limitations**
- **Free LLM models:** OpenRouter's free models can be rate-limited, slow (5–30 s), or removed. The app retries bad replies, falls back to other free models via `openrouter/free`, and finally to a local heuristic parser (`"source": "fallback"`), which is much less accurate.
- **LLM accuracy:** summaries can occasionally miss or misread details; the prompt instructs the model not to invent information, but outputs should be reviewed.
- Only the first ~15,000 characters of a CV are sent to the LLM (enough for typical 1–4 page CVs).
- Max upload size is 10 MB (configurable via `MAX_PDF_SIZE_MB`) and max 100 pages (`MAX_PDF_PAGES`).
- Tavily's free plan has a monthly request quota; news dates are only as accurate as the publisher metadata Tavily returns (some articles have no date → `null`).
- No authentication or rate limiting on the API: it is intended for local/demo use. Add an API key or gateway before exposing it publicly.
- History is stored in the browser's `localStorage` only (no database).

---

## Troubleshooting

- **Summary says `"source": "fallback"`**: read `llmError`. Usually the API key is invalid, you hit a rate limit, or the model was removed; set a different `OPENROUTER_MODEL`.
- **`NO_TEXT` error**: the PDF is a scanned image. Export the CV as a text-based PDF.
- **News returns 503**: `TAVILY_API_KEY` is missing. Restart the server after editing `.env.local`.
