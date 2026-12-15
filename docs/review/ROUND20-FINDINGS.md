# Round 20 — fresh senior PPC, junior and designer on commit 61c8d88 (2026-12-15)

## Senior PPC — 33 of 37 signed (89.2%); every refusal on the changed counting cards
| # | Sev | Finding | Status |
|---|---|---|---|
| P20-1 | HIGH | "Removal was planned → Already handled" closed a counting alarm without checking the replacement counts | FIXED (only when the newer action is Primary and has conversions after the removal date; never when the site counter is silent too) |
| P20-2 | HIGH | A real paid test order as the first step for a shop | FIXED (checkout only up to payment; any test purchase is arranged by the lead with the client) |
| P20-3 | MED | Test enquiry passes on the thank-you page alone; may be sent through an ad | FIXED (type the address; the lead confirms the client received it) |
| P20-4 | MED | No check of the conversion action's Source (GA4 import → not the website person) | FIXED (Source step) |
| P20-5 | LOW | Certainty label vs cautious expectation | OPEN |
| P20-6 | LOW | Cautious expectation on long windows | OPEN |
| P20-7 | LOW | "switched off or removed" vs exact status | OPEN |
| P20-8 | LOW | Formula period text | OPEN |
| P20-9 | LOW | Budget cut before the lead or team lead confirms | FIXED |
| P20-10 | LOW | "Target CPA" column not default | FIXED (Settings → Bidding) |
| P20-11 | LOW | Urgency threshold; same Final URL in other ads | OPEN |

## Junior — 0 unsure / 1 unexplained ("conversion event") / 1 of 5 not unaided (Tag Assistant without clicks)
| # | Finding | Status |
|---|---|---|
| J20-1 | "Still to do" note right after the decision | FIXED (from the next morning) |
| J20-2 | "or sent the message" on a card without a message | FIXED |
| J20-3 | Tag Assistant steps without clicks; "conversion event", "tag" unexplained | FIXED (Add domain → Connect → Tags fired → Google Ads → "conversion"; "tag" explained) |
| J20-4 | Postponing to wait for the lead hides the card a week | FIXED (how to bring it back sooner) |
| J20-5 | Stale text assumes a message or a change | PARTLY |
| J20-6 | Broken overdue row looks like an old budget step | OPEN |
| J20-7 | Brand searches judged while counting is broken | OPEN |
| J20-8 | A/B/C read as alternatives | FIXED ("step 1 of 3") |
| J20-9 | "отхвърлена" vs "неодобрена" | FIXED (one word, explained) |
| J20-10 | Keys in the guide vs the app | OPEN |
| J20-11 | BG "отговорника" alone unexplained | FIXED (short form explained) |
| J20-12 | A big shop shows "Not enough data" without a reason | OPEN |

## Designer — 0 high, 5 medium, 8 low; contrast and focus AA
| # | Sev | Finding | Status |
|---|---|---|---|
| D20-1 | MED | Four names for one state | FIXED ("I will do this" everywhere) |
| D20-2 | MED | Stop/continue mixed in long step 1 | FIXED (test step rewritten; pass/fail explicit) |
| D20-3 | MED | Very long list items | PARTLY |
| D20-4 | MED | Loud Today line pointing by colour | FIXED (muted; names the notes) |
| D20-5 | MED | Arrows from any button jump to the next card | FIXED (list and decision buttons only) |
| D20-6–13 | LOW | selection ring, list order for screen readers, disclosure styles, title vs headline, Followed density, theme label, grey figures, "Каза „да“" | D20-13 FIXED; others OPEN |
