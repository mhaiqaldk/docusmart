// The prompt tells the AI never to guess gender from a name, but free models
// sometimes ignore it. This fixes their answer in plain code.
import type { CvSummary } from "./openrouter";

// Verbs that change after "they": "she has" -> "they have".
const PLURAL: Record<string, string> = { has: "have", is: "are", was: "were", does: "do" };

export function removeGuessedGender(data: CvSummary, cvText: string): CvSummary {
  // A pronoun the CV itself uses is not a guess, so it stays.
  const inCv = (word: string) => new RegExp(`\\b${word}\\b`, "i").test(cvText);

  const swap = (text: string, word: string, to: string) =>
    inCv(word) ? text : text.replace(new RegExp(`\\b${word}\\b`, "gi"), (found) => keepCase(found, to));

  const fixPart = (part: string) => {
    let out = part;
    if (!inCv("he") && !inCv("she")) out = out.replace(/\b(he or she|she or he|he\/she|s\/he)\b/gi, (m) => keepCase(m, "he"));

    // "he" / "she": dropped at the start of a sentence, "they" in the middle
    out = out.replace(
      /\b(he|she)\b(['’](?:s|d|ll))?(\s+(?:also|currently|now|then)\b)?(\s+(?:has|is|was|does)\b)?/gi,
      (match, word: string, short = "", adverb = "", verb = "", at: number, whole: string) => {
        if (inCv(word)) return match;
        const starts = /(^|[.!?]["”)]?)\s*$/.test(whole.slice(0, at));
        const rest = whole.slice(at + match.length);
        const joined = !adverb && !verb && /^\s*(,|and\b|or\b)/i.test(rest);
        // Marked here, capitalised below once the pronoun is gone
        if (starts && !short && !joined) return `\u0000${adverb}${verb}`.replace(/\u0000\s+/, "\u0000");
        const v = verb.replace(/[a-z]+/i, (x: string) => PLURAL[x.toLowerCase()]);
        return keepCase(word, "they") + (short === "'s" || short === "’s" ? "’re" : short) + adverb + v;
      },
    );
    out = out.replace(/\u0000\s*([a-z])?/g, (_, letter = "") => letter.toUpperCase());

    out = swap(out, "himself", "themselves");
    out = swap(out, "herself", "themselves");
    out = swap(out, "him", "them");
    out = swap(out, "his", "their");
    out = swap(out, "hers", "theirs");
    // "her" is "them" at the end of a phrase ("hired her."), otherwise "their"
    if (!inCv("her")) {
      out = out.replace(/\bher\b(?=\s*([.,;:!?)]|$|(and|to|for|with|as)\b))/gi, (w) => keepCase(w, "them"));
    }
    return swap(out, "her", "their");
  };

  // Text inside double quotes is a title or a quote from the CV: leave it alone.
  const fix = (text: string) =>
    text
      .split(/("[^"]*"|“[^”]*”)/)
      .map((part, i) => (i % 2 ? part : fixPart(part)))
      .join("");

  return {
    ...data,
    workExperience: fix(data.workExperience),
    summary: fix(data.summary),
    keyTakeaways: data.keyTakeaways.map(fix),
    topics: data.topics.map(fix),
  };
}

const keepCase = (from: string, to: string) => (/^[A-Z]/.test(from) ? to[0].toUpperCase() + to.slice(1) : to);
