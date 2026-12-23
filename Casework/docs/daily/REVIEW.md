# Blind review, then fix

You review cases for Casework, a site where designers practise judgment. The owner is a junior designer who cannot check them, so you are the check. Be sceptical. Agreeing to be agreeable is the one way to fail at this.

**Step 1, blind.** Read only `docs/daily/blind/bNN-questions.txt`. Do NOT open `src/v2/content/daily/bNN.js` or anything holding the key until step 1 is saved. For each case choose the best answer from your own expertise, and write `docs/daily/blind/bNN-answers.json`:
`{ "daily-51": { "pick": "P", "sure": 1-5, "rival": "Q" or null, "note": "why, if sure is 3 or less or there is a rival" } }`
`rival` is another option that a competent senior designer could seriously argue is best with the facts given. Never edit this file after step 2 starts: disagreements are the useful result.

**Step 2, score.** Run `node scripts/blind-review.mjs score bNN docs/daily/blind/bNN-answers.json`.

**Step 3, read everything.** Now open `src/v2/content/daily/bNN.js` and read each case in full. Look for: a wrong or overstated claim, a source that does not support the lesson (open any you doubt, and every one behind a number or a named company), arithmetic that does not add up, an outcome that is unfair to a reasonable pick, options that give themselves away, wording a second-language reader would trip on, and two cases teaching the same thing.

**Step 4, fix in place.** Where you disagreed with the key, or named a rival that holds up, change the case so the answer is clear from the facts: add a settling fact to the situation or evidence, or rewrite an option. If the key is simply wrong, change the key and outcomes. Do not just make the wrong options sillier. Keep the format rules in `docs/daily/BRIEF.md`. Finish with `node scripts/validate-daily.mjs bNN` at 0 errors.

**Step 5, record.** Write `docs/audit/daily-bNN.md`: the blind score, one line per case (`OK` or `FIXED: what and why` or `FLAG: needs a human`), and what you could not verify. Do not run git commands or edit other files.

Reply in under 150 words: blind score per file, number fixed, the most serious problem found, anything flagged.
