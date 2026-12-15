# Round 26 — fresh reviewers on 597d918 (2026-12-15)

Senior PPC: **37 of 37 signed (100%)**, no refusals; LOW findings only.
Junior: 1 unsure screen / 0 unexplained terms / 0 of 5 tasks not unaided.
Designer: **0 high** (second round in a row), 5 medium, 7 low.

## Senior PPC (37 / 37)
| Id | Finding | Status |
|---|---|---|
| P26-1 | Budget cards: "going over the agreed budget is a fact either way" — it is a forecast | FIXED |
| P26-2…12 | #22 confidence wording; #33 one order in one day; results vs spend windows; rejected-ad baseline windows; detection delay on low-volume accounts; "expected gain" read as profit; appeal dialog wording; Final URL location; wording branch scope; #3 two places in one sentence; Secondary status branch on #28/#33 | OPEN (LOW) |

## Designer (0 high)
| Id | Sev | Finding | Status |
|---|---|---|---|
| D26-1 | MED | "I will do this" had five names (taken on, approved, agreed…) | FIXED — "said 'I will do this'" everywhere |
| D26-2 | MED | Three labels for broken; at-risk chip shares the "!" glyph | PARTLY — at-risk chip now "↓" |
| D26-3 | MED | Long card; step 1 is a 9-line paragraph; bar not sticky when narrow | OPEN |
| D26-4 | MED | No visible saving state; a hung save locks every decision | FIXED — "Saving…" on the pressed button and announced; save given up after 10 s as "Not saved" |
| D26-5 | MED | "After the cards" block sits above the cards | PARTLY — progress line counts the work without a card; block kept above so it is not missed |
| D26-6…12 | LOW | arrows on Next; red edge on taken-on items; primary focus ring; faint outlines; table semantics; short windows; list semantics | red edge FIXED; rest OPEN |

## Junior (1 / 0 / 0)
| Id | Finding | Status |
|---|---|---|
| J26-1 | Unsure screen: a client over plan again after a measured budget step got no message line, while another did | FIXED — a measured or closed budget step no longer covers the month; if spend is over again, Today asks for a message |
| J26-2 | "click an ad" meant two different things in one step | FIXED — "open the ad's row … inside Google Ads" |
| J26-3 | Step 1 one long paragraph | OPEN (= D26-3) |
| J26-4 | Work without a card not counted in progress | FIXED — "+ n to do without a card" |
| J26-5 | BG used "цел" for both the client's goal and Google's target | FIXED — "целевата стойност (Target)" |
| J26-6 | Shortcut letters are English initials in BG | OPEN |
| J26-7 | "Отложено" vs "Отложени" | NO CHANGE — status vs section name |
