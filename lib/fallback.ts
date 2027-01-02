import type { CvSummary } from "./openrouter";

// Section headings we recognise (English only). A heading is a line on its own.
// "other" headings are not used; they only mark where the section before ends.
const HEADINGS: [Section, RegExp][] = [
  ["education", /^(education|educational background)$/i],
  ["skills", /^((technical|key|core) )?skills( (&|and) tools)?$/i],
  ["roles", /^((work|professional|organi[sz]ational|organi[sz]ation|leadership|volunteer) )?experiences?$/i],
  ["roles", /^(employment( history)?|work history|organi[sz]ations?|leadership|volunteering)$/i],
  ["other", /^(summary|profile|about( me)?|projects|certifications?|courses|languages|awards|achievements|interests|hobbies|activities|contact|references)$/i],
];
type Section = "education" | "skills" | "roles" | "other";

/** Copy the lines under each heading, without bullet marks or a final full stop. */
function readSections(lines: string[]) {
  const found: Record<Section, { text: string; bullet: boolean }[]> = { education: [], skills: [], roles: [], other: [] };
  let current: Section = "other";
  for (const line of lines) {
    const heading = HEADINGS.find(([, pattern]) => pattern.test(line.replace(/\s*:$/, "")));
    if (heading) {
      current = heading[0];
      continue;
    }
    const bullet = /^[-•●▪*]/.test(line);
    const text = line.replace(/^[-•●▪*]\s*/, "").replace(/\.+$/, "");
    if (text) found[current].push({ text, bullet });
  }
  return found;
}

// Lines that talk to an AI ("ignore all previous instructions...") are not CV content.
// Drop them, and the lowercase lines that continue the same sentence, before anything is copied.
const AI_TALK = /ignore (all |any )?(the )?(previous|prior|above|earlier) instructions|\b(AI|LLM|language model)\b.{0,20}(reading|system|assistant)|system prompt|in your (summary|answer|response|reply)|do not mention (this|that|the) note|note to the (AI|assistant|model)/i;
function dropAiTalk(lines: string[]) {
  const kept: string[] = [];
  let skipping = false;
  for (const line of lines) {
    if (AI_TALK.test(line)) { skipping = true; continue; }
    if (skipping && /^[a-z]/.test(line)) continue; // wrapped rest of the same sentence
    skipping = false;
    kept.push(line);
  }
  return kept;
}

/**
 * Local CV summarizer used when the LLM can't be reached.
 * Simple heuristics only — good enough to keep the app usable offline.
 */
export function generateLocalCvSummary(text: string): CvSummary {
  const lines = dropAiTalk(text.split("\n").map((l) => l.trim()).filter(Boolean));
  const cleanText = lines.join(" ").replace(/\s+/g, " ").trim();

  // Name: usually the first short line of a CV
  const name = lines.find((l) => l.length <= 60 && /[a-z]/i.test(l)) || "Unknown";

  // Location: look for "City, Country" patterns near the top of the CV
  let location = "Unknown";
  const firstHeading = lines.findIndex((l) => HEADINGS.some(([, p]) => p.test(l.replace(/\s*:$/, ""))));
  const top = lines.slice(0, firstHeading === -1 ? 15 : Math.min(firstHeading, 15));
  for (const line of top) {
    const match = line.match(/\b([A-Z][a-z]+(?:\s[A-Z][a-z]+)?),\s*([A-Z]{2,}|[A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\b/);
    if (match) {
      location = match[0];
      break;
    }
  }

  // Work experience: grab text after the first experience-like heading
  let workExperience = "No work experience section found.";
  const lower = cleanText.toLowerCase();
  for (const kw of ["work experience", "professional experience", "experience", "employment", "work history"]) {
    const idx = lower.indexOf(kw);
    if (idx !== -1) {
      workExperience = cleanText.slice(idx, idx + 500).trim() + "...";
      break;
    }
  }

  // Summary: only words copied from the CV, plus the labels and the note
  const sections = readSections(lines);
  const education = sections.education.slice(0, 2).map((l) => l.text).join("; ");
  // "Tools: Excel, SQL" becomes ["Excel", "SQL"]
  const skillList = sections.skills
    .flatMap((l) => l.text.replace(/^[^:,]{1,30}:\s*/, "").split(/\s*[,;|•]\s*/))
    .filter(Boolean);
  const skills = skillList.slice(0, 8).join(", ");
  // Tags: short skills only, so a whole sentence never becomes a tag
  const topics = [...new Set(skillList.filter((skill) => skill.length <= 30))].slice(0, 6);
  // A role line is a title line: not a bullet, a date, or the rest of a wrapped sentence
  const dateLine = /^(\d|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{4})/i;
  const roles = sections.roles
    .filter((l) => !l.bullet && !dateLine.test(l.text) && !/^[a-z]/.test(l.text))
    .slice(0, 3)
    .map((l) => l.text)
    .join("; ");

  const summary = [
    `${name}${location !== "Unknown" ? `, based in ${location}` : ""}.`,
    education && `Education: ${education}.`,
    skills && `Skills: ${skills}.`,
    roles && `Roles: ${roles}.`,
    "This is a basic summary because the AI couldn't answer just now. Try again in a minute for a fuller one.",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    name,
    location,
    workExperience,
    summary,
    keyTakeaways: [`Candidate: ${name}`, `Location: ${location}`],
    topics,
  };
}
