// The prompt tells the AI never to guess gender from a name, but free models
// sometimes ignore it. This fixes their answer in plain code.
import type { CvSummary } from "./openrouter";

// If the CV itself says anything about gender, leave the answer alone.
const CV_STATES_GENDER = /\b(he|she|him|his|her|hers|gender|jenis kelamin|male|female|laki-laki|perempuan|pria|wanita)\b/i;

export function removeGuessedGender(data: CvSummary, cvText: string): CvSummary {
  if (CV_STATES_GENDER.test(cvText)) return data;

  // "He"/"She" become the first name, so verbs stay correct ("Salsa has", not "They has").
  const first = data.name === "Unknown" ? null : data.name.split(/\s+/)[0];
  const fix = (text: string) =>
    text
      .replace(/\b(he or she|she or he|he\/she|s\/he|he|she)\b/gi, (word, _, at: number) => {
        if (first) return first;
        return at === 0 || /[.!?]\s*$/.test(text.slice(0, at)) ? "The candidate" : "the candidate";
      })
      .replace(/\b(himself|herself)\b/gi, (w) => keepCase(w, "themselves"))
      .replace(/\bhim\b/gi, (w) => keepCase(w, "them"))
      // "her" is "them" at the end of a phrase ("hired her."), otherwise "their"
      .replace(/\bher\b(?=\s*([.,;:!?)]|$|(and|to|for|with|as)\b))/gi, (w) => keepCase(w, "them"))
      .replace(/\b(his|her)\b/gi, (w) => keepCase(w, "their"))
      .replace(/\bhers\b/gi, (w) => keepCase(w, "theirs"));

  return {
    ...data,
    workExperience: fix(data.workExperience),
    summary: fix(data.summary),
    keyTakeaways: data.keyTakeaways.map(fix),
  };
}

const keepCase = (from: string, to: string) => (/^[A-Z]/.test(from) ? to[0].toUpperCase() + to.slice(1) : to);
