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

/**
 * Local CV summarizer used when the LLM can't be reached.
 * Simple heuristics only — good enough to keep the app usable offline.
 */
export function generateLocalCvSummary(text: string): CvSummary {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const cleanText = text.replace(/\s+/g, " ").trim();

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

  // Topics: most frequent meaningful words
  const stop = new Set(["with", "that", "this", "from", "have", "were", "will", "your", "their", "about", "experience", "work"]);
  const nameParts: string[] = name.toLowerCase().match(/[a-z]+/g) || [];
  nameParts.push(nameParts.join(""));
  const counts: Record<string, number> = {};
  for (const w of lower.match(/\b[a-z]{4,15}\b/g) || []) {
    if (!stop.has(w) && !nameParts.includes(w)) counts[w] = (counts[w] || 0) + 1;
  }
  const topics = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([w]) => w[0].toUpperCase() + w.slice(1));

  // Summary: only words copied from the CV, plus the labels and the note
  const sections = readSections(lines);
  const education = sections.education.slice(0, 2).map((l) => l.text).join("; ");
  const skills = sections.skills.flatMap((l) => l.text.split(/\s*[,;|•]\s*/)).filter(Boolean).slice(0, 8).join(", ");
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
