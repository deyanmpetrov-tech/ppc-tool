# Round 21 — fresh senior PPC, junior and designer on commit 76ab4d4 (2026-12-15)

**Regression found:** a comment placed inside an expression in round 20 removed the numbered steps from
every card (the heading stayed, the list was gone). Unit tests passed; no browser check looked for the
list. The designer (D21-1, HIGH) and the junior (J21-1, blocker; 5 unsure screens, 2 of 5 tasks stuck)
both found it. Fixed, and a browser check now fails if any open or decided card lacks its steps
(proven to fail on the broken commit).

## Senior PPC — 32 of 37 signed (86.5%); no high
| # | Sev | Finding | Status |
|---|---|---|---|
| P21-1 | MED | Brand budget cards: "snooze a week" and "tell the team lead today" both offered | FIXED (team lead the same day; change nothing until answered) |
| P21-2 | MED | Card with a silent site counter both allowed and forbade closing; impossible "afterwards" | FIXED (cannot be closed on the lead's word; afterwards = a Primary action Active) |
| P21-3 | MED | Broken cards could be refused as "bad timing", "not convinced", "client asked" | FIXED (only "Already handled another way"; budget also "client approved") |
| P21-4 | LOW | "Afterwards" names the old action | FIXED (with P21-2) |
| P21-5 | LOW | Replacement check without "in the campaign's goals" | FIXED |
| P21-6–11 | LOW | Change-history step on P8; phrase negatives; baseline windows; window labels; main lever when others overspend; wording of the test reason | OPEN |

## Junior — 5 unsure / 0 unexplained / 2 of 5 not unaided (all from the missing steps)
| # | Finding | Status |
|---|---|---|
| J21-1 | Steps never render | FIXED (+ browser check) |
| J21-4 | Refuse after "I will do this" without undo | FIXED (undo first) |
| J21-6 | BG "restores" a removed action | FIXED ("creates it again") |
| J21-7 | Where a postponed card can be found | FIXED ("Postponed" on the client page) |
| others | test reference, message references, keys list, wording | OPEN or covered by the fixes above |

## Designer — 1 high, 3 medium, 5 low
| # | Sev | Finding | Status |
|---|---|---|---|
| D21-1 | HIGH | Steps never render | FIXED (+ browser check) |
| D21-2–9 | MED/LOW | lead messages underweighted; repeated glossary chips; forecast while counting is watched; refuse group; long result cells; centred ghost text; faint borders; English wording | OPEN |
