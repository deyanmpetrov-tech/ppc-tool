# Round 9 — fresh reviewers on commit 0032175 (2026-12-11)

## Senior PPC — 32 of 37 signed (86.5%); by kind: negatives 5/5, target 1/1, ads 14/14, counting off 3/3, over budget 6/9, no results 3/5
| # | Sev | Finding | Status |
|---|---|---|---|
| P9-1 | HIGH | "Too late / already spent" told to the client on the 14th of the month: the saving assumed spend equals the restored cap, against the campaign's own history (1 refusal) | FIXED D27: "too late" only when the agreed budget is already spent; saving assumes the campaign returns to its earlier spend |
| P9-2 | HIGH | Analytics witness read as yes/no: any non-zero count became "visitors still convert, only counting broke" although the count was below the level expected from ads alone; no form test in those cards (2 refusals) | FIXED D27: the site counter is compared with what the ads alone should bring; site test is the first step; message asks for it |
| P9-3 | MED | No budget card states where the month ends AFTER the step, nor the daily amount that would land on plan; two cards still end over plan without saying so (2 refusals) | FIXED D27: month-end after the step, what is still over, and the daily amount that would land on plan |
| P9-4 | MED | Overspend card and tracking card for one account still contradict ("do not change budgets"); overspend card shows "0 results" without naming the outage when the outage card was shown weeks earlier | FIXED D27: one wording on both cards; overspend card detects a silent week from the data itself |
| P9-5 | MED | Outages on small accounts surface late; no "tell the lead today" under 16 days; results window (3 d) vs spend window (9 d) unexplained | PARTLY: "tell the lead today" from 3 silent days; lateness on small accounts OPEN |
| P9-6 | MED | Ad-rejected card: message lacks the page address; "page down for people too" should go to the lead at once; no "chase tomorrow"; "orders now lost" overstates for brand/remarketing | FIXED (wording): add page address, lead at once if the page is down, ask again tomorrow, "at risk" not "lost" |
| P9-7 | MED | Negative card: no check whether the search also triggers other campaigns; "up to X (between … and more than X)" contradicts itself; rate rounded to whole percent in the table; "a typo is not blocked" is out of date | FIXED (wording): other-campaign check, no contradictory range, no typo claim; rounding fixed earlier |
| P9-8 | MED | Target card: 79-day average used as "today"; account goal applied to a competitor campaign without the blended figure; the "Maximise conversion value" pre-check leads to a step that does not exist | PARTLY: period named and a 30-day check added; blended account figure and the conversion-value branch OPEN |

Security, designer and statistician reviews of round 9 were stopped before they reported (the owner redirected the work to real data); they have not been re-run.
