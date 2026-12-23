# Daily b03 review

Blind score: 20/20 match the key. Rivals named: daily-107.

## Cases

- daily-91: OK
- daily-92: OK
- daily-93: FIXED: the 8-second message was only revealed in the outcome, which was unfair to that pick. It is now in the evidence.
- daily-94: OK
- daily-95: OK
- daily-96: OK
- daily-97: OK
- daily-98: OK
- daily-99: OK
- daily-100: OK
- daily-101: OK
- daily-102: FIXED: the source did not support the FTC order and $1 million claim. Source is now the FTC press release, which does.
- daily-103: OK
- daily-104: OK
- daily-105: OK
- daily-106: OK
- daily-107: FIXED: rival. An optional last name solved everything in the facts. Added a complaint from Hungary (greeted by family name) that only the single field plus 'What should we call you?' solves. Two outcomes updated to match.
- daily-108: OK
- daily-109: OK
- daily-110: OK

## Checks

- Every source page was fetched and searched for the wording each case relies on. This was a targeted check, not a full read of each page.
- `node scripts/validate-daily.mjs b03 --links`: 0 errors, no unreachable links.
- The fixed cases have not had a second blind read by someone else.

## Could not verify

- Launchly numbers and outcomes are fictional, so only their arithmetic was checked.
- daily-102: the FTC page supports the case against instant compliance claims. The advice to fix shared components first is professional judgment, not something that page says.
