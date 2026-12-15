# Round 14 — fresh junior and designer on the screens of commit 026713e (2026-12-15)

## Junior — 1 unsure / 3 unexplained / 2 of 5 not unaided (round 13: 2 / 7 / 3)
| # | Finding | Status |
|---|---|---|
| J14-1 | Client already €200 over the budget, yet "within normal variation" and no note | FIXED (note shown whenever spend is over and no budget card; the refusal says what it really means) |
| J14-2 | "€0 a day for the remaining days" hides an overspend | FIXED (already over: says so with the figures; no per-day pace) |
| J14-3 | "Ask the client for budget" sends the junior to the client | FIXED (tell the account lead; the lead asks) |
| J14-4 | "Counting? Check" not in the guide and not on any screen | FIXED in the guide (EN + BG); no practice day shows it yet |
| J14-5 | No path when the lead says the removal was planned | FIXED (on every counting card) |
| J14-6 | "Ask the lead" without saying whether to wait | FIXED ("start the steps without waiting") |
| J14-7 | Switched off 25 Oct, last counted 23 Oct | FIXED (results are dated by the click day; said on the card) |
| J14-8 | "after your message" on a path with no message | FIXED |
| J14-9 | Dossier accounts differ from the screenshots | FIXED (the dossier says its cards come from a replay) |
| J14-10 | Guide: "verdict once, four weeks after" | FIXED (fixes within days; other changes 2–4 weeks, sometimes in two readings) |
| J14-11 | Guide misses "effect not measurable yet" | FIXED |
| J14-12 | Budget fixes judged in money ("cannot tell if it helped") | FIXED (judged as the card says: daily spend back within the new budget) |
| J14-13 | No goal shows "Not enough data" | FIXED ("No goal yet") |
| J14-14 | BG "закъснелите конверсии" not explained | FIXED (text uses the explained form) |
| J14-15 | EN "lost showings" not explained | FIXED ("times shown") |
| J14-16 | Value footnote opaque; "value of results" unexplained | FIXED (glossary entry with an example; clearer footnote) |
| J14-17 | Synthetic term "product free" clashes with the product-name rule | OPEN (practice data only) |

## Designer — 0 high, 6 medium, 9 low; contrast passes AA in both themes
| # | Sev | Finding | Status |
|---|---|---|---|
| D14-1 | MED | No "next" after a decision | FIXED ("Next decision →" in the banner; browser check) |
| D14-2 | MED | Whole "Check first" bullets in bold | FIXED (normal weight, warning rule) |
| D14-3 | MED | Overdue rows buried; Result column cramped | FIXED (overdue first; column widths) |
| D14-4 | MED | Hand-over recipient in small grey text | FIXED (body text, bold label) |
| D14-5 | MED | Same campaign "short of budget" and "too expensive" | FIXED (one line: the numbers point both ways, both within chance) |
| D14-6 | MED | "€0 a day" pace | FIXED (with J14-2) |
| D14-7 | LOW | Stale line and "in progress" look alike | OPEN |
| D14-8 | LOW | Focus ring on headings | FIXED |
| D14-9 | LOW | Shortcut hint in English only | FIXED |
| D14-10 | LOW | Theme toggle name | FIXED ("Dark theme" / "Тъмна тема") |
| D14-11 | LOW | "✓ Да" in the list | FIXED (Approved / Refused / Postponed; glyph hidden from screen readers) |
| D14-12 | LOW | "екипът ви"; masculine-only forms | FIXED |
| D14-13 | LOW | Client column repeated on a client's page | FIXED |
| D14-14 | LOW | Table headers without scope | PARTLY (Followed table) |
| D14-15 | LOW | Help in title only on the goal column | OPEN |

## Statistics (own finding)
- The one harmful proposal in the harsh world was a blocked search that converts at about half the
  usual rate. `termNullFactor` 0.7 → 0.6 (inside its bounds, tighten-only): harmful 1 → 0, harsh value
  range coverage 84% → 93%, decision value −3% (D37).
