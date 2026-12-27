// Gender guard for AI answers. Run: node --test lib/guard.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { removeGuessedGender } from "./guard.ts";

const fix = (text, cv = "Name only") =>
  removeGuessedGender({ name: "X", location: "Unknown", workExperience: text, summary: text, keyTakeaways: [text], topics: [] }, cv).summary;

test("at the start of a sentence the pronoun is dropped", () => {
  assert.equal(fix("She has developed an app."), "Has developed an app.");
  assert.equal(fix("Joined in 2023. He also led the club."), "Joined in 2023. Also led the club.");
});

test("mid-sentence it becomes they, with the verb fixed", () => {
  assert.equal(
    fix("During this period he sold supplies and applied his skills."),
    "During this period they sold supplies and applied their skills.",
  );
  assert.equal(fix("A student where she is treasurer and he also has SQL."), "A student where they are treasurer and they also have SQL.");
});

test("him, her, himself", () => {
  assert.equal(fix("The club elected her. Her work helped him and himself."), "The club elected them. Their work helped them and themselves.");
});

test("he or she, and a pronoun joined to someone else", () => {
  assert.equal(fix("He or she can code. She and the team built it."), "Can code. They and the team built it.");
});

test("only the pronouns the CV itself uses are kept", () => {
  assert.equal(fix("She built her app.", "she built apps"), "She built their app.");
  assert.equal(fix("She built her app.", "She is proud of her work"), "She built her app.");
});

test("normal words and quoted text are not touched", () => {
  const text = 'The team shared the Sheets there, titled "Her Story".';
  assert.equal(fix(text), text);
});
