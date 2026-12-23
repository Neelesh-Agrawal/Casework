# Daily b04 review

Blind score: 20/20 match the key. Rivals named: daily-121, daily-130.

## Cases

- daily-111: OK
- daily-112: OK
- daily-113: OK
- daily-114: OK
- daily-115: FIXED: an outcome called the outdated drawing a 'safety drawing', which the facts never say.
- daily-116: OK
- daily-117: OK
- daily-118: OK
- daily-119: OK
- daily-120: FIXED: a set chosen for its failures cannot say how ready the AI is. The ask is now what to test on, and the insight says the beta gives the overall rate.
- daily-121: FIXED: rival. Suggestions after a few typed words was arguable. Added a test finding that people delete their own start and tap a suggestion. Outcome matched.
- daily-122: OK
- daily-123: OK
- daily-124: OK
- daily-125: OK
- daily-126: OK
- daily-127: FIXED: the 20 wrong orders had no period, but the outcome compared them with a month. The label now says last month.
- daily-128: OK
- daily-129: OK
- daily-130: FIXED: rival. A side panel was arguable and nothing said the model knows when it is confident. Added the acceptance rate for confident suggestions (61% of 9 a page) and that people like not looking away from the line. Panel option no longer calls itself easy to ignore. Outcome matched.

## Checks

- Every source page was fetched and searched for the wording each case relies on. This was a targeted check, not a full read of each page.
- `node scripts/validate-daily.mjs b04 --links`: 0 errors, no unreachable links.
- The fixed cases have not had a second blind read by someone else.

## Could not verify

- Launchly numbers and outcomes are fictional, so only their arithmetic was checked.
- daily-115, 117, 118, 121, 124 and Turpin in 124: checked against abstracts or summary pages, not the full papers.
- daily-128: Apple's advice is for setup a feature cannot work without. It supports asking once and briefly, but not directly that asking beats showing popular templates.
