# Daily cases 51-250: topic allocation
One case per line. The line is the lesson; invent the situation. If a topic duplicates docs/daily/existing-cases.txt, shift its angle.

## b01 Research methods (daily-51 to daily-70)
1. Screener questions that give away the "right" answer
2. Leading interview question vs neutral prompt
3. Double-barrelled survey question
4. Diary study vs one-off interview for a habit that unfolds over weeks
5. Field visit vs remote call when the environment matters
6. Support tickets are a biased sample of problems
7. Usability tasks written with the UI's own words
8. Participant asks "is this right?" mid-test (boomerang/echo technique)
9. Recruiting accidental power users to test onboarding
10. Counterbalancing order when testing two designs with the same people
11. Moderated vs unmoderated for an early rough concept
12. First-click testing to check a landing layout
13. Feature requests vs the underlying problem behind them (many requests, one cause)
14. Evidence-free personas vs behaviour-based segments
15. Critical incident: ask about the last time, not "usually"
16. Observer team jumps in to help a struggling participant
17. Triangulation: analytics says one thing, interviews say another
18. Consent and recording customer sessions; what to tell participants
19. Heuristic evaluation: several independent evaluators beat one
20. Reporting research: confidence level stated beside a finding

## b02 Metrics, experiments, data (daily-71 to daily-90)
1. Novelty effect in a new feature's first week
2. Statistically significant but practically tiny lift
3. Averages hide a long tail: use median/percentiles for load or task time
4. Vanity metric: total signups vs activated users
5. Guardrail missing: conversion up, refunds up
6. Funnel denominator changed between two reports
7. Regression to the mean after a "worst week ever" fix
8. Running 20 metrics, one is significant (multiple comparisons)
9. Sample ratio mismatch: 50/50 test arrives 54/46
10. Low-traffic page: do not A/B test, use qualitative or bolder change
11. Cohort retention vs monthly active users hiding churn
12. Click-through rises because users are lost
13. Time on page: engagement or confusion?
14. NPS drop: act on the score or read the reasons
15. Seasonality: comparing December with November
16. Survivor analytics: only measuring those who finished
17. Local maximum: button tweaks vs rethinking the flow
18. Instrument before launch, decide success criteria first
19. Heatmap over-interpretation from 40 sessions
20. Dashboard with 30 charts: start from the decision it supports

## b03 Accessibility and inclusion (daily-91 to daily-110)
1. Dragging movements need a single-pointer alternative (WCAG 2.5.7)
2. Accessible authentication: blocking paste in password/code (3.3.8)
3. Focus order after opening and closing a dialog (2.4.3)
4. Sticky header hides the focused element (2.4.11)
5. Captions vs auto-captions (1.2.2)
6. Status messages announced without moving focus (4.1.3)
7. Heading structure picked for looks (1.3.1)
8. Visible label must be in the accessible name (2.5.3)
9. Autoplaying carousel needs pause (2.2.2)
10. Redundant entry in a multi-step form (3.3.7)
11. Complex chart: text alternative that carries the data
12. Accessibility overlay widget offered as a quick fix
13. Hover tooltip content must be dismissible, hoverable, persistent (1.4.13)
14. Error prevention for legal/financial submissions (3.3.4)
15. Orientation lock (1.3.4)
16. Consistent help location (3.2.6)
17. Name fields that assume first/last
18. Gender question: do we need it, and how to ask
19. Plain language for a stressful message
20. Automated checker passes 100: what it does not prove

## b04 Designing AI products (daily-111 to daily-130)
1. Is AI the right tool? A rule or filter does it better
2. Showing the agent's plan before a long multi-step run
3. Letting users interrupt and steer a running agent
4. Editing a prompt vs regenerating: keep earlier versions
5. AI summary drops the one dissenting comment
6. Default tone of AI-written messages sent under a user's name
7. Sycophancy: assistant agrees with a wrong claim
8. Citations that exist but do not support the claim
9. Refusals: say what it can't do and offer a next step
10. Evaluate with real tasks, not demo prompts
11. Suggested replies push everyone to the same bland answer
12. AI fills a form: mark which fields it guessed
13. Chat is the wrong interface for a repeated structured task
14. Showing model reasoning: useful evidence vs wall of text
15. Escalation from bot to human carries the context
16. AI search answer vs list of results for a navigational query
17. Voice input: confirm critical entities only
18. Cold start personalisation: ask one question vs guess
19. Agent handoff log: what it did while you were away
20. Autocomplete acceptance: easy to ignore, easy to dismiss

## b05 Working as a designer with AI and people (daily-131 to daily-150)
1. AI-generated UI looks finished: check states and edge cases first
2. Synthetic (AI) users offered in place of real research
3. AI-synthesised interview notes: verify against transcripts
4. Pasting customer data into a public AI tool
5. Ten AI variations: choose criteria before comparing
6. Vibe-coded prototype: throwaway or production?
7. AI-generated image of real-looking customers in a case study/marketing
8. Prompting with constraints and the design system vs "make it modern"
9. Portfolio case study: honest about AI and team contribution
10. Fidelity: polished mock invites colour comments on a rough idea
11. Stakeholder prescribes a solution: ask what problem it solves
12. HiPPO: the CEO's pet feature with contrary evidence
13. Disagree and commit after the decision is made
14. Giving critique to a senior colleague
15. Receiving vague feedback "make it pop"
16. Design by committee: twelve comment threads, name a decider
17. Scope cut: cut breadth, not quality of the core path
18. Estimating with unknowns: spike first
19. Presenting: start with the problem and decision needed, not the process
20. Documenting why a decision was made (decision record)

## b06 UX writing and forms (daily-151 to daily-170)
1. Button label says what happens (verb + object)
2. Double negative in a checkbox
3. Checkbox vs toggle vs radio (immediate vs saved)
4. Single column vs two-column form
5. Mark optional vs required
6. Date input: picker for birthdays vs typed fields
7. Address form for other countries (postcode, state)
8. Password rules shown up front; length over complexity (NIST)
9. Confirm-email field vs show and correct
10. Humour in an error message at a bad moment
11. "Oops, something went wrong": who, what, what next
12. Terminology: internal name vs customers' word
13. Front-loading the important word in links and notifications
14. Inclusive, direct wording: "whitelist", "guys"
15. Numeric input: spinner vs text with inputmode
16. Review page before submit in a long application
17. Save and resume for long forms
18. Placeholder dates ambiguous 03/04/05
19. Microcopy to answer a fear at the moment of action
20. Email subject line: clear vs clever

## b07 Navigation, search, mobile, flows (daily-171 to daily-190)
1. Zero search results page
2. Synonyms and typos in search
3. Faceted filters: apply instantly vs Apply button on mobile
4. Hamburger hides primary destinations on desktop/mobile
5. Breadcrumbs vs back button expectations
6. Back button breaks inside a multi-step flow or modal
7. Deep link lands on login then loses the destination
8. Bottom sheet vs full page on mobile
9. Thumb reach: destructive action beside the primary one
10. Mobile keyboard covers the submit button
11. Gesture-only action with no visible alternative
12. Pull to refresh/optimistic update and failure rollback
13. Sort default: relevance, newest or alphabetical
14. Guest checkout vs forced account
15. Onboarding tour vs learning by doing
16. Permission priming at launch vs in context (location, notifications)
17. Navigation labels: by org chart vs by user task
18. Wizard vs single page for expert repeated use
19. Selection and bulk actions: "all 25" vs "all 1,240"
20. Settings page: sensible default vs one more setting

## b08 Visual, type, motion, data viz (daily-191 to daily-210)
1. Dark mode is not inverted colours (elevation, saturation)
2. Too many weights and sizes on one screen
3. Tabular vs proportional figures in changing numbers
4. Truncated y axis on a line chart: when it is legitimate, label it
5. Dual-axis chart suggests a false relationship
6. Rainbow colour scale vs sequential scale
7. Direct labels vs legend
8. Icon style mix: stroke and fill inconsistency
9. Image cropping: focal point across aspect ratios
10. Layout shift when images load (reserve space; CLS)
11. Skeleton vs spinner vs nothing for 200 ms
12. Animation that delays a frequent action
13. Centre-aligned long paragraphs
14. Border overload: separate with space or background first
15. Low-density redesign of an expert tool
16. Brand colour fails as button colour: adjust role, not the brand
17. System font vs web font: performance trade-off
18. Text in images in emails/banners
19. Shadow and elevation used without meaning
20. Table vs chart: exact values vs trend

## b09 Ethics, privacy, pricing, growth (daily-211 to daily-230)
1. Confirmshaming decline link
2. Pre-ticked marketing box
3. Cookie banner: equal reject
4. Free trial that turns into a charge: reminder before it
5. Price anchoring with a fake "was" price
6. Decoy plan vs honest plan comparison
7. Pricing page: which plan is right for me
8. Collecting birth date "for later" (data minimisation)
9. Admin can see private messages: tell people
10. Children or teens on a product: high-privacy default
11. Referral reward attracts fake accounts
12. Countdown to a real deadline: say which deadline, whose timezone
13. Upgrade wall placed before first value
14. Infinite notifications to win back lapsed users vs reason to return
15. Fake reviews or edited testimonials
16. Export your data: lock-in vs trust
17. Price rise message to existing customers
18. Feature removal from the free plan
19. Ads that look like content
20. Account deletion vs deactivation wording

## b10 Systems, handoff, edge cases, service, localisation (daily-231 to daily-250)
1. Text expansion in translation breaks a fixed-width button
2. Right-to-left layout: what mirrors and what doesn't
3. Currency, number and date formats by locale
4. Concatenated strings and plurals
5. Time zones on a shared deadline
6. Handoff: spec the behaviour, not only the pixels
7. Designing on slow networks and old phones
8. Extreme content: 0, 1, 10,000 items and very long names
9. Concurrent editing conflict: two people save
10. Partial failure: 3 of 5 files uploaded
11. Service gap: great app screen, wrong follow-up email from another team
12. Outage communication: status page wording and cadence
13. Migration to a new design: opt-in period and way back
14. Naming a component by look vs purpose in shared vocabulary
15. Undo window for sent message/bulk action
16. Session handover between devices
17. Printed or exported version of a page
18. Role-based UI: hide or disable what you can't access
19. Design QA: which differences to fix before launch
20. Reuse an existing pattern vs a better one-off
