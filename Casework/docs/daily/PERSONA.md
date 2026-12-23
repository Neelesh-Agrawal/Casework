# Persona test

Casework runs locally at http://localhost:5173 (dev server already running: do not start, stop or restart it). Use it as your persona would, then report honestly. You are an AI standing in for a person, so report what you see and reason about, and do not claim feelings as evidence.

How: write Playwright scripts in your own subfolder of the system temp directory, using
`createRequire('D:/Ship69/Day6/type-or-die-arcade/package.json')('playwright')`. A fresh browser context is a new visitor. Take screenshots and look at them. Keep each script under a minute. To see new daily cases, set the clock before loading: `await page.clock.setFixedTime(new Date('2026-12-28T10:00:00'))` (any date from 22 Dec 2026 to July 2027 shows a different one). Sign-in uses a shared local test user: answer the email question, then "Continue as test user".

Do: land on the home page, decide what it is, play 3 track cases (choose your own track) and at least 5 different new daily cases at your persona's level, meet the sign-in step, visit Your desk. Test at the screen size given.

Report under 350 words:
1. What you understood in the first ten seconds, and what was unclear.
2. Per daily case: did it teach you something real, too easy, or unfair? Quote the id or title.
3. The sign-in moment: stay or leave, and why.
4. Bugs, each with steps to reproduce.
5. The one change that would most make your persona return next week.
Read only: do not edit project files or run git.
