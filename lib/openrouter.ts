/**
 * OpenRouter LLM client for CV / Resume summarization.
 *
 * OpenRouter (https://openrouter.ai/) exposes an OpenAI-compatible
 * chat completions API in front of many models, including free ones.
 *
 * Env vars:
 *   OPENROUTER_API_KEY  (required) – key from the OpenRouter dashboard
 *   OPENROUTER_MODEL    (optional) – model id, default below
 *   NEXT_PUBLIC_SITE_URL (optional) – sent as HTTP-Referer for OpenRouter attribution
 */
import { ApiError } from "./api";
import { removeGuessedGender } from "./guard";

/** Default free model. Free models change over time — override via OPENROUTER_MODEL. */
export const DEFAULT_MODEL = "google/gemma-4-31b-it:free";

/**
 * Backup model: OpenRouter's "free" router picks any currently-available free
 * model, so the request still succeeds if the primary model is down/removed.
 */
const FALLBACK_MODEL = "openrouter/free";

/**
 * Total time for the LLM, retries included (ms). Must stay below the route's
 * maxDuration (60s), or the server kills the request before we can answer.
 */
const TIMEOUT_MS = 50_000;

/** Max characters of CV text sent to the LLM (keeps prompts within free-tier limits). */
const MAX_CV_CHARS = 15_000;

/** Structured CV summary returned by the LLM. */
export interface CvSummary {
  /** Required by the task: candidate's full name */
  name: string;
  /** Required by the task: where the candidate is based */
  location: string;
  /** Required by the task: short summary of work experience */
  workExperience: string;
  /** Extra: overall professional summary */
  summary: string;
  /** Extra: 3–5 highlights */
  keyTakeaways: string[];
  /** Extra: skill / industry tags */
  topics: string[];
}

/** System prompt: tells the model exactly what JSON to produce. */
const SYSTEM_PROMPT = `You are an expert HR assistant that analyzes CVs/resumes.
Return ONLY a JSON object (no markdown, no commentary) with exactly these keys:
{
  "name": string,            // candidate's full name, or "Unknown" if not found
  "location": string,        // city / region / country the candidate is based in, or "Unknown"
  "workExperience": string,  // 2-4 sentences: roles, companies, industries, years of experience
  "summary": string,         // 2-3 sentence overall professional summary
  "keyTakeaways": string[],  // 3-5 short highlights
  "topics": string[]         // up to 6 short skill/industry tags
}
Only use information present in the CV. Do not invent details.
Do not add skills, tools, technologies, companies, schools or dates that the CV does not state, even if they usually go together (for example, do not add JavaScript because the CV says React).
Do not add duties or responsibilities either: describe each job using only the tasks the CV lists for it (for example, "served customers" does not mean the candidate also handled cash or trained staff). If a job has no tasks listed, give only the role, company and dates. A short CV should get a short summary; never pad it with goals, ambitions, strengths or what the skills could be used for. This applies to "summary" and "keyTakeaways" too.
Skills listed on their own (for example under "Skills") are not part of any job: never say a job used them (wrong: "worked in sales, using Excel" when Excel is only under Skills).
Do not label a person or their work with anything the CV does not say, such as "full-stack", "senior", or an industry or sector guessed from a company's name (wrong: "full-stack developer in the food sector" for a CV that only lists the tasks).
A degree marked "expected" or "ongoing" is not finished: write that the candidate is studying it, never that they completed, hold or graduated with it (wrong: "holds a Bachelor of Accounting" when the CV says "2025, expected").
Every tag in "topics" must be a skill or field the CV itself states (translating it to English is fine).
IMPORTANT, gender: a name does not tell you gender. In every field, never write "he", "she", "him", "his" or "her" (unless the CV states the gender or pronoun). Write "they" or "their", or start the sentence without a subject ("Built payment APIs...").`;

/**
 * Ask the LLM to summarize CV text into a CvSummary.
 *
 * @throws ApiError 503 if no API key, 502/504 if OpenRouter fails or times out.
 */
export async function summarizeCv(cvText: string): Promise<{ data: CvSummary; model: string }> {
  // Free models occasionally reply with malformed/non-JSON output, so retry
  // once on a bad reply. Other errors (bad key, timeout…) are not retried.
  const MAX_ATTEMPTS = 3;
  const deadline = Date.now() + TIMEOUT_MS;
  for (let attempt = 1; ; attempt++) {
    try {
      return await requestCvSummary(cvText, deadline);
    } catch (error) {
      const retryable = error instanceof ApiError && error.code === "LLM_BAD_RESPONSE";
      if (!retryable || attempt >= MAX_ATTEMPTS) throw error;
      console.warn(`[openrouter] Bad LLM response (attempt ${attempt}), retrying...`);
    }
  }
}

/** Single OpenRouter request + parse (see summarizeCv for retries). */
async function requestCvSummary(cvText: string, deadline: number): Promise<{ data: CvSummary; model: string }> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new ApiError(503, "LLM_NOT_CONFIGURED", "OPENROUTER_API_KEY is not set on the server.");
  }
  const model = process.env.OPENROUTER_MODEL || DEFAULT_MODEL;

  let response: Response;
  try {
    response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        // Optional attribution headers recommended by OpenRouter
        "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
        "X-Title": "DocuSmart CV Analyzer",
      },
      body: JSON.stringify({
        model,
        // OpenRouter tries these in order if the first model is unavailable
        models: model === FALLBACK_MODEL ? [model] : [model, FALLBACK_MODEL],
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `CV text:\n"""\n${cvText.slice(0, MAX_CV_CHARS)}\n"""` },
        ],
        // Ask for JSON output (honoured by models that support it, ignored otherwise)
        response_format: { type: "json_object" },
        temperature: 0.2, // low temperature = more factual, consistent extraction
        // Generous limit: "reasoning" models spend tokens thinking before they
        // answer, and a low limit cuts the JSON off mid-way.
        max_tokens: 4096,
        // Keep any reasoning short and out of the reply (OpenRouter option)
        reasoning: { effort: "low", exclude: true },
      }),
      signal: AbortSignal.timeout(Math.max(0, deadline - Date.now())),
    });
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new ApiError(504, "LLM_TIMEOUT", "The LLM took too long to respond. Please try again.");
    }
    console.error("[openrouter] Network error:", error);
    throw new ApiError(502, "LLM_UNREACHABLE", "Could not reach OpenRouter.");
  }

  if (!response.ok) {
    // Log the full body server-side; return a friendly message to the client.
    const body = await response.text().catch(() => "");
    console.error(`[openrouter] HTTP ${response.status}:`, body.slice(0, 500));
    const reason =
      response.status === 401 ? "invalid OpenRouter API key"
      : response.status === 402 ? "OpenRouter account has insufficient credits"
      : response.status === 429 ? "OpenRouter rate limit reached, try again shortly"
      : `OpenRouter returned HTTP ${response.status}`;
    throw new ApiError(502, "LLM_ERROR", `LLM request failed: ${reason}.`);
  }

  // The timeout can also fire while the reply body is still downloading.
  let json;
  try {
    json = await response.json();
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new ApiError(504, "LLM_TIMEOUT", "The LLM took too long to respond. Please try again.");
    }
    throw new ApiError(502, "LLM_BAD_RESPONSE", "The LLM reply could not be read.");
  }
  const content: string = json?.choices?.[0]?.message?.content ?? "";
  const usedModel: string = json?.model || model;
  try {
    return { data: removeGuessedGender(parseCvJson(content), cvText), model: usedModel };
  } catch (error) {
    // Log what the model actually said to help debugging
    console.warn(`[openrouter] Unparseable reply from ${usedModel}:`, content.slice(0, 300));
    throw error;
  }
}

/**
 * Parse and normalise the model's reply into a CvSummary.
 * Models sometimes wrap JSON in ```fences``` or add text around it, so we
 * extract the first {...} block and fill in safe defaults for missing fields.
 */
export function parseCvJson(content: string): CvSummary {
  const match = content.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new ApiError(502, "LLM_BAD_RESPONSE", "The LLM did not return valid JSON.");
  }

  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(match[0]);
  } catch {
    throw new ApiError(502, "LLM_BAD_RESPONSE", "The LLM returned malformed JSON.");
  }

  // Small helpers so a missing/odd field never crashes the API
  const str = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v.trim() : fallback);
  const list = (v: unknown, max: number) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!x.trim()).slice(0, max) : [];

  return {
    name: str(raw.name, "Unknown"),
    location: str(raw.location, "Unknown"),
    workExperience: str(raw.workExperience, "No work experience found."),
    summary: str(raw.summary, ""),
    keyTakeaways: list(raw.keyTakeaways, 5),
    topics: list(raw.topics, 6),
  };
}
