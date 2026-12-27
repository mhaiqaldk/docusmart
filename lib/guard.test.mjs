// Gender guard for AI answers. Run: node --test lib/guard.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { removeGuessedGender } from "./guard.ts";

const answer = (name, summary) => ({ name, location: "Unknown", workExperience: summary, summary, keyTakeaways: [summary], topics: [] });
const fix = (name, summary, cv = "Name only, no pronouns") => removeGuessedGender(answer(name, summary), cv).summary;

test("he/she become the first name, his/her become their", () => {
  assert.equal(fix("Salsa Maharani", "She has developed an app."), "Salsa has developed an app.");
  assert.equal(
    fix("Eko Wijaya", "During this period he sold supplies and applied his skills."),
    "During this period Eko sold supplies and applied their skills.",
  );
  assert.equal(fix("Ana Sari", "The club elected her. Her work helped her team."), "The club elected them. Their work helped their team.");
});

test("no name: says the candidate", () => {
  assert.equal(fix("Unknown", "She builds apps, and he said she can."), "The candidate builds apps, and the candidate said the candidate can.");
});

test("a CV that states gender is left alone", () => {
  assert.equal(fix("Ana Sari", "She builds apps.", "Gender: Female"), "She builds apps.");
});

test("words that only contain he/her are not touched", () => {
  assert.equal(fix("Ana Sari", "The team shared the Sheets there."), "The team shared the Sheets there.");
});
