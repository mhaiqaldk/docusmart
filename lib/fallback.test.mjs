// Backup (no-AI) CV summary. Run: node --test lib/fallback.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateLocalCvSummary } from "./fallback.ts";

const NOTE =
  "This is a basic summary because the AI couldn't answer just now. Try again in a minute for a fuller one.";

test("student with no job: education, skills and role, no name in topics", () => {
  const out = generateLocalCvSummary(`Nadia Putri
Semarang, Indonesia
EDUCATION
Bachelor of Accounting, Universitas Contoh
SKILLS
Excel, SQL
ORGANISATION
Treasurer, Accounting Student Club`);
  assert.equal(
    out.summary,
    `Nadia Putri, based in Semarang, Indonesia. Education: Bachelor of Accounting, Universitas Contoh. Skills: Excel, SQL. Roles: Treasurer, Accounting Student Club. ${NOTE}`
  );
  assert.ok(!out.topics.some((t) => /nadia|putri/i.test(t)), `topics: ${out.topics}`);
});

test("has a job, no skills section", () => {
  const out = generateLocalCvSummary(`Arif Wibowo
EXPERIENCE
Barista, Kopi Contoh
- Served customers`);
  assert.equal(out.summary, `Arif Wibowo. Roles: Barista, Kopi Contoh. ${NOTE}`);
});

test("no headings: nothing guessed", () => {
  const out = generateLocalCvSummary(`Lina Sari
I like drawing and cooking.`);
  assert.equal(out.summary, `Lina Sari. ${NOTE}`);
});

test("tags come from the Skills list only", () => {
  const out = generateLocalCvSummary(`Nadia Putri
PROFILE
Final year student looking for an internship.
SKILLS
Tools: Excel, SQL
• Public speaking`);
  assert.deepEqual(out.topics, ["Excel", "SQL", "Public speaking"]);
});

test("no Skills list: no tags", () => {
  const out = generateLocalCvSummary(`Lina Sari
I like drawing and cooking.`);
  assert.deepEqual(out.topics, []);
});
