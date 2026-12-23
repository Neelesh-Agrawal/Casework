# Audit: daily b09

Blind score: 20/20 match the key, before fixes. No rivals named. Fixed 2, flagged 1. Validator: 0 errors.

## Per-case verdicts

- daily-211 I Like Wasting Time: OK
- daily-212 The Ticked Box: OK
- daily-213 Accept or Settings: OK
- daily-214 Day Thirty-One: OK
- daily-215 Was $149: OK
- daily-216 The Plan Nobody Needs: OK
- daily-217 Which One Is Mine: OK
- daily-218 Date of Birth, Please: OK
- daily-219 Private to Whom: OK
- daily-220 Launchly for Schools: OK
- daily-221 Twenty Dollars a Friend: OK
- daily-222 Ends at Midnight: FIXED: wrong time zone logic. Customers in India who read "midnight" as local time would be early, not late, because the UTC deadline is 5:29am the next day there. The situation now says Brazil and the US, and the Mumbai outcome now uses Chicago (6:59pm). FLAG: close to daily-235 in b10, see that file.
- daily-223 Card Before Coffee: OK
- daily-224 We Miss You: OK
- daily-225 Half a Quote: FIXED: the best answer put changed words ("Setup was hard. Now we save hours a week") inside quotation marks, while its own source says quotation marks signal exact words. It now uses only the customer's words, joined by a cut, in 47 characters, with approval.
- daily-226 The Way Out: OK
- daily-227 An Exciting Update: OK
- daily-228 No More Free Guests: OK
- daily-229 Looks Like a Template: OK
- daily-230 Gone or Just Hidden: OK

## Not verified / limits

- Launchly numbers are fictional; I checked only that they add up. Outcomes are plausible, not evidence.
- I checked sources by fetching them and searching for the passages behind the claims. I did not read every page from start to end.
- Legal claims checked on the linked regulator page: CNIL (213), FTC pricing (215), ECHR (219), EU minors guidelines (220), FTC endorsements (225), Data Act (226), FTC native advertising (229). Visa rules (214, 24 October 2026 edition), Google (224, 227) and Apple (230) were also checked. These are summaries for designers, not legal advice.
- daily-212 and daily-218: EUR-Lex blocked automated reading. I checked recital 32 and Article 5 on gdpr-info.eu, a copy, not the official page. The Planet49 ruling (2019) is from my own knowledge and is not on the linked page.
- daily-216: the 19 studies and the numeric finding are in the paper. That other researchers dispute it is from my own knowledge.
- daily-225: joining two parts of a sentence without dots is still an edit, so the customer's approval matters.
- daily-225 and daily-222 were not tested blind again after the fix.
