# Duolingo and habit: what to take, what to leave

Checked 21 December 2026. **Strong** = large or official evidence. **Moderate** = one good study or primary record. **Weak** = company result without full data, or a small source. **Opinion** = judgement. "Company" = company-reported.

**Short version:** copy Duolingo's method: find the retention rate that matters, ask for one small action, let people try first. Do not copy its daily pressure.

## 1. What steers Duolingo

**It sorts everyone into one state each day.** (Moderate, company) [Growth model](https://blog.duolingo.com/growth-model-duolingo/)

| State | Meaning |
|---|---|
| New | First day ever |
| Current | Active today and in the past week |
| Reactivated / resurrected | Back after 7 to 29 days / 30 or more |
| At-risk | Not here today, but active this past week or month (two groups) |
| Dormant | Away 30 days or more |

New, current, reactivated and resurrected add up to daily active users (DAU).

**CURR** (current user retention rate) is roughly the chance that a current user returns the next day. Duolingo simulated improving each rate. CURR moved DAU about five times as much as the next best rate, because the gain compounds. (Weak, company) [Former product chief](https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth)

**North star.** That article calls CURR the retention team's north star. The 2026 letters I checked name none, but say DAU is the main engagement measure. Duolingo also warns that CURR has become less precise, since about 90% of daily users are "current".

**Learning has its own measure.** Time spent learning well = minutes on the main path + half the minutes elsewhere. Counting sessions rewarded short, easy ones; counting all time mostly reflected heavy users. (Moderate, company) [Post](https://blog.duolingo.com/time-spent-learning-well)

**Latest figures, July to September 2026** (company, SEC filing): [Q3 letter](https://www.sec.gov/Archives/edgar/data/0001562088/000162828026069474/q3fy26duolingo9-30x26share.htm)
- DAU 64.9 million, up 29%. Monthly users 153.1 million, up 13%.
- DAU/MAU is about 42%, up from 37% (my calculation).
- About 43 million daily users had a 7-day streak or longer at the end of 2025. [Annual report](https://www.sec.gov/Archives/edgar/data/1562088/000162828026012494/duol-20251231.htm)

**The warning.** Duolingo blamed slower growth partly on friction added to sell subscriptions, and put user growth first for 2026. [Q4 2025 letter](https://www.sec.gov/Archives/edgar/data/1562088/000162828026012246/q4fy25duolingo12-31x25shar.htm)

## 2. Duolingo's habit loop, first visit to day 30

All results are company-reported and **weak**. The order is my reconstruction.

| Stage | What it does | Reported result |
|---|---|---|
| First visit | Lets people try before asking for an account | Moving sign-up later: about +20% DAU. Tuning skippable prompts and later walls: +8.2%. [Interview](https://review.firstround.com/the-tenets-of-a-b-testing-from-duolingos-master-growth-hacker/) |
| First lessons | One short lesson earns a streak, whatever the daily goal | Day 14 retention +3.3%, but fewer met their goal. [2020 post](https://blog.duolingo.com/improving-the-streak) |
| Days 1 to 7 | Celebrates the streak and asks for commitment | Animation: +1.7% still active after 7 days. [Post](https://blog.duolingo.com/how-duolingo-streak-builds-habit) "Commit to my goal" beat "continue", no number given. [Podcast notes](https://www.lennysnewsletter.com/p/behind-the-product-duolingo-streaks) |
| Next day | Reminder about 23.5 hours after the last session | The most personal wording: +5% DAU (same interview) |
| Weekends | Protects the streak | Use falls 5 to 10% at weekends. Protection: 4% more likely to return a week later. [2017 post](https://blog.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals) |
| Once regular | Weekly leagues | Learning time +17% (former product chief) |
| Alongside | Friend streaks and home screen widget | Friend streak users are 22% more likely to do the daily lesson. [Post](https://blog.duolingo.com/product-lessons-friend-streak/) Widget users stay longer. [Post](https://blog.duolingo.com/widget-feature) No controlled test described |

**What failed or drew criticism**
- Leagues drew the most complaints in a study of forum posts and 15 interviews. Some people wanted weekly streaks because daily ones did not fit their lives. (Weak) [Study](https://ar5iv.labs.arxiv.org/html/2203.16175)
- Hearts, lost through mistakes, discouraged beginners. [Duolingo](https://blog.duolingo.com/duolingo-energy/) Their replacement, energy, drains even on correct answers. 62% of 18,050 reader votes disliked it. (Weak, self-selected) [Android Authority](https://www.androidauthority.com/quitting-duolingo-energy-system-3599842/)

## 3. One lesson from each of the others

- **GitHub, avoid:** after it removed streak counters, weekend activity and one-contribution days fell. (Moderate) [Study](https://arxiv.org/abs/2006.02371)
- **Strava, take:** receiving kudos led runners in five Dutch clubs (329 people) to run more. (Moderate) [Study](https://doi.org/10.1016/j.socnet.2022.10.001) Encourage peers, not rankings.
- **Wordle, both:** streaks lived in the browser, tied to the web address. Moving to the New York Times site reset some. [Kotaku](https://kotaku.com/wordle-new-york-times-streaks-broken-nyt-migration-dail-1848525236) (Moderate) Take: months later, it offered a free account from the statistics panel to sync scores. [9to5Google](https://9to5google.com/2022/07/18/how-to-sync-wordle/)
- **Headspace, take:** it tells users that missing days is fine and nothing is lost when a streak resets. (Opinion) [Article](https://headspace.com/articles/building-a-meditation-practice)
- **Anki, avoid:** its manual says 20 new cards a day can mean about 200 daily reviews. Never let Casework build a backlog. (Moderate) [Manual](https://docs.ankiweb.net/manual/deck-options)
- **Uxcel, take:** one user liked its weekend streak protection but said it fails irregular schedules. (Weak) [Feedback board](https://feedback.uxcel.com/p/streak-feature)

## 4. Why design judgement is different

- **Smaller audience.** The US has about 132,700 web and interface designers. [US labour statistics](https://www.bls.gov/ooh/computer-and-information-technology/web-developers.htm) (Strong) To detect a rise from 20% to 25%, Casework needs roughly 1,100 people in each group (my calculation).
- **No need for daily practice.** (Opinion) Vocabulary is thousands of small items. Judgement is fewer, bigger ideas. The clinician programme in learning-and-habit.md sent at most two emails a week.
- **Feedback is less certain.** Expert intuition depends on a predictable environment and a chance to learn its patterns. (Moderate) [Kahneman and Klein](https://pubmed.ncbi.nlm.nih.gov/19739881/)
- **Broad transfer is unlikely.** A review of cognitive training found no overall far-transfer effect. (Strong, but indirect) [Gobet and Sala](https://pmc.ncbi.nlm.nih.gov/articles/PMC9903001/) Do not promise "better thinking".

## 5. When to ask for sign-in

**The evidence is mixed.**
- For waiting: Duolingo's +20%. Hard walls did much worse without skippable prompts first. (Weak, company) Usability tests found people resent login walls before seeing value. (Moderate, 2014) [NN/g](https://www.nngroup.com/articles/login-walls/)
- For asking early: in a randomised trial at a US photo shop, asking before shopping raised registration by 58% in relative terms, without reducing short-term purchases. (Moderate) [Abstract](https://ideas.repec.org/a/inm/orisre/v32y2021i3p914-931.html) Shoppers arrive ready to buy; Casework visitors may only be curious.

**My reading (opinion):** ask early, but let people say "Later". The code being built currently defaults to a compulsory gate for new players after one free case, with no skippable prompt first. Duolingo reported that pattern as weaker.

**Moving existing players safely.** Attach anonymous progress to the new account, which Firebase documents as [account linking](https://firebase.google.com/docs/auth/web/anonymous-auth). Casework's new code already merges answers, keeps a backup and only invites existing players.

**In-app browsers: yes, Google blocks them.** Its [support page](https://developers.google.com/identity/siwg/supported-browsers), updated 17 December 2026, says Android and iOS webviews are not supported. (Strong) It names no apps. A [2022 developer report](https://developer.apple.com/forums/thread/703985) shows the error inside LinkedIn. (Weak) The new code already avoids asking there. Google also says iPhone sign-in needs redirect mode. Casework uses the default popup, so test on a real iPhone.

## Proposed north star

**Two-day practisers:** the number of different people who finish a new case on at least two different days, Monday to Sunday.

- "Finish" means seeing the outcome of a case they have not answered before. Daily and track cases count; replays do not.
- Use the player's local date. Count by account, or by browser if signed out, and merge them after sign-in. Exclude yourself.
- Two days is my choice, not a proven threshold.

**Four inputs**
1. **First finish:** new visitors who finish a case on their first visit.
2. **Second day:** first-time finishers who finish another on a different day within 7 days.
3. **Kept:** last week's two-day practisers who qualify again this week. Your weekly CURR. Watch this most.
4. **Reachable:** two-day practisers with an account and any email option on.

Show counts beside percentages.

**Safety checks:** unsubscribes and "I disagree" reports.

**Why alternatives lose**
- **DAU, DAU/MAU, streak length:** reward daily use that designers may not need.
- **Sign-ups:** can rise while practice falls.
- **Time or cases finished:** heavy users dominate.
- **Strong-call percentage:** easier cases raise it.

## The loop Casework should aim for

1. **Cue:** an email at the chosen hour with the situation and its question. Later, add a two-a-week option.
2. **Action:** the link opens that case directly. One short case, no login screen.
3. **Reward:** outcome, principle and trap, then how other designers chose. Replace the big flame with "2 of 2 days this week".
4. **Investment:** one optional line, "Where could you use this at work?", saved to the Playbook. Then offer "Save your progress" and preview the next case.

**First month:** Day 1, finish one case. Days 2 to 7, reach a second day. Week 2, meet an old idea in a new story. Day 30, show a recap of principles and work notes.

## Ranked changes

Effort is a guess.

1. **Soften the gate (hours).** Prompt after case one with "Later". If you test a wall, wait until several cases are finished.
2. **Do not move the game to a new address yet (0 hours).** A domain for email only is fine. Moving the site would leave browser-only progress behind, as with Wordle. Build a transfer first (1 to 2 days).
3. **Add the north star and four inputs to the dashboard (1 to 2 days).**
4. **Change the streak to a weekly goal (1 to 2 days).** Two days completes a week. Keep daily streaks visible.
5. **Help in-app visitors (1 day).** Show "Open in your browser" after a result. Warn that progress may not follow.
6. **Test iPhone sign-in (hours).**
7. **Add the work note and month recap (2 to 3 days).**

## Do not copy

- Leagues or public rankings.
- Hearts, energy or limits on mistakes.
- Guilt messages or a panicking mascot.
- Small A/B tests. Watch five people play.

## What I could not verify

- **Duolingo's current onboarding order.** The teardowns I opened were incomplete.
- **Brilliant and Calm.** No usable results found, so I left them out.
- **Duolingo's test data.** Most claims lack sample sizes. The 20% test predates the person describing it.
- **LinkedIn and Instagram today.** I tested no real phones. For Instagram I found only second-hand reports.
- **Full studies.** I read abstracts for Strava, GitHub, registration, Kahneman and Klein, and cognitive training.
- **Whether two days a week works for designers.** I found no study.
