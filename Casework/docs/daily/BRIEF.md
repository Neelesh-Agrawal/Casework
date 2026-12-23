# Writing brief: daily cases 51-250

You are writing for Casework, a site where designers practise judgment: read a situation, make one call, learn why.
Readers run from first-year students to 15-year seniors. The owner is a junior designer who cannot check your facts, so a wrong fact here teaches thousands of people something false. Accuracy matters more than cleverness.

Read first: `docs/content-guide.md` (section 1 non-negotiables, cast and roles, Situation rules), `docs/audit/RUBRIC.md`, `docs/daily/existing-cases.txt` (all 226 existing lessons; do not repeat one), your section of `docs/daily/topics.md`, and 3 cases in `src/v2/content/tracks/daily.js` for voice.

## Output
One file: `src/v2/content/daily/bNN.js`, `export default [ ...20 cases ]`, ids as listed in topics.md. Schema (no scene, reaction, cast, place, time or sayIt for these):

```js
{
  id: 'daily-51', kind: 'decision', topic: 'research',   // research|metrics|accessibility|ai|teamwork|writing|flows|visual|ethics|systems
  level: 'foundation',                                   // foundation | working | senior: aim for about 6 / 9 / 5 per file
  title: 'Two to four words',                            // no colon, unique
  principle: 'Short name',
  situation: "...",                                      // 150-420 chars, "you", present tense, every fact needed
  evidence: [{ label: '...', value: '...' }],            // 1-3; short values; fictional Launchly numbers are fine
  ask: "...",
  takeaway: "...",                                       // <=140 chars, a check to use at work tomorrow
  choices: [                                             // exactly 3, ids A B C, one each strong/okay/costly, vary the position
    { id: 'A', text: "...", verdict: 'strong', meters: { users: 1, business: 1, team: 0, speed: -1 }, outcome: "..." },
  ],                                                     // text 50-130 chars, all three within 15% of their mean; outcome <=260
  debrief: { principle: '...', insight: "...", trap: "...", inTheWild: "..." },   // each <=320
  source: { label: 'Author or organisation, page title', url: 'https://...' },
}
```

## Rules that decide whether a case survives review
1. **One defensible best answer.** Another agent will answer your case without the key. If a sceptical senior could argue for a second option, add the fact that settles it or change the option.
2. **Tempting wrong answers.** The costly one is what a smart, rushed person picks. The okay one is a genuine half-fix. No strawmen, no "always/never" giveaways, no villains.
3. **No tells.** Strong is the longest option in at most 6 of 20. Don't make strong the only one that says "test", "ask" or "both". Vary what strong looks like: sometimes it is the fast, plain or cheap one.
4. **Real sources.** `source.url` must be a page you actually opened in this session and that supports the lesson: W3C/WAI, NN/g, GOV.UK, Baymard, Apple/Material/Microsoft guidelines, regulators, original papers, respected books' own pages. Prefer primary. Use WebSearch to find it, then open it with WebFetch (or curl if you lack that). If you cannot support a claim, cut the claim. Never invent a study, quote or statistic, and never attach a number to a real organisation unless the page says it.
5. `inTheWild` is only for things the source or another opened page supports. Otherwise cite the guideline itself.
6. Arithmetic must add up across situation, evidence, choices and outcomes.
7. Research findings that are contested or context-dependent must be described that way.
8. Fresh situations. Launchly is the setting, but vary customers, features and stakes; no two cases with the same plot. Outcomes should be believable, not always a neat percentage jump.
9. Cast roles: Rhea CEO, Priya researcher, Marcus PM, Jonas staff engineer, Ana head of brand, Kofi head of sales, Lena ML engineer, Sam junior designer, Dana head of design. Give the role on first mention. No gendered pronouns for Sam or Dana.
10. Plain English for second-language readers. No em or en dashes anywhere. Use double-quoted strings so apostrophes are safe.

Finish by running `node scripts/validate-daily.mjs bNN` (from the project root) until it reports 0 errors, then `node scripts/validate-daily.mjs bNN --links` and look into any link it can't reach. Reread each case once as a sceptic and fix what you find. Edit only your own file. Do not run git commands.

Reply in under 150 words: number done, any topic whose angle you changed, any fact you are less than sure of (with id).
