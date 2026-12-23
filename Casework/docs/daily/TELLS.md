# Fix answer giveaways (and harden senior cases)

Casework cases have three options: strong, okay, costly. Players have learned a shortcut: the wrong options use sweeping words ("always", "never", "every", "all", "only", "any", "immediately", "completely", "entirely", "whole", "everything", "everyone", "nothing") and the right one doesn't. Right now 159 of 406 cases have that pattern. Your job is to remove the shortcut so players must actually think.

Run `node scripts/tells.mjs <your files>` (paths like `tracks/ux.js` or `daily/b04.js`) to list the cases to fix.

## Part 1: giveaways (every listed case in your files)
For each listed case, read all three options and change the wording so the sweeping word stops pointing at the answer. Choose whichever reads most naturally:
- Rewrite the wrong option without the sweeping word, keeping exactly the same idea and the same mistake. "Show it to every user" can become "Show it to the 40,000 users on the new plan".
- Or, where it is honest, let the right option carry a sweeping word too ("Check every state before handoff").
- "Only" and "any" often mean something precise ("only the admin can"). Leave those if removing them changes the meaning; the goal is no pattern overall, not zero words.
Never change which option is right, never change what an option proposes, and keep all three options within 15% of their average length.
Target for your files: in at most 1 in 5 cases a wrong option alone has a sweeping word, and across your files strong, okay and costly options carry sweeping words in similar numbers.

## Part 2: senior cases (only if your task says so)
For cases with `level: 'senior'` in your daily files: experienced designers found them too easy, because the evidence ruled out two options at a glance. Make the okay option a real contender that a good senior could pick, so the case turns on one specific fact in the situation or evidence. Keep exactly one defensible best answer; a blind reviewer will check it afterwards. Update the outcomes and debrief so they still match, and keep the source supporting the lesson.

## Rules
- Read docs/daily/BRIEF.md rules 1 to 10 (track cases follow docs/content-guide.md; they also have scene and reaction fields, which you may leave alone).
- No em or en dashes. Plain English for second-language readers.
- Edit only your own files. No git commands.
- Finish with 0 errors from `node scripts/validate-content.mjs` (track files) or `node scripts/validate-daily.mjs` (daily batches), and rerun `node scripts/tells.mjs <your files>` to confirm the target.
- List every case you changed in Part 2, one line each, in your reply (under 150 words total).
