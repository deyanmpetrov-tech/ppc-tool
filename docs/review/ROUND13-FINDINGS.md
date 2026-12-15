# Round 13 — fresh reviewers on commit 9962fd3 (2026-12-15)

## Senior PPC — 37 of 37 signed (100%), up from 89.2%; negatives 5/5, ads 14/14, tracking 8/8, overspend 9/9, target 1/1
No high findings. All overspend, negative, bid-target and ad-rejection arithmetic reconciled.
| # | Sev | Finding | Status |
|---|---|---|---|
| P13-1 | MED | "Tools → Change history" is the wrong path; it is "Campaigns" → "Change history" | FIXED (all cards, EN + BG) |
| P13-2 | MED | "People still send orders" while the site counter is below what the ads alone would bring | FIXED (softened; the form/checkout test comes first) |
| P13-3 | MED | Outages found after 30–40 days although Analytics kept recording | FIXED D35 (site witness weighted by arrival, not a flat half: 27 → 17 days to a card on small accounts, false alarms unchanged) |
| P13-4 | MED | High-volume rejections only wait for the web person | FIXED (≥ 1 result a day: tell the lead today; only the lead may point the ad to another working page) |
| P13-5 | LOW | Outage-days hint only for long outages | FIXED (every outage card) |
| P13-6 | LOW | "Bid strategy type column shows the target" | FIXED ("Target CPA" / "Target ROAS" column with the value) |
| P13-7 | LOW | "At least N" rounded up | FIXED (rounded down) |
| P13-8 | LOW | "not Account" in the negative-keyword dialog | FIXED (removed) |
| P13-9 | LOW | Generic status steps on a card that already knows the action was removed | OPEN |
| P13-10 | LOW | Ad-rejection baselines 3–5 weeks older than the rejection | OPEN (rejection date not in the data read) |
| P13-11 | LOW | Show the brand campaign's cost per result next to a cut | OPEN (suggestion) |

## Security — 2 high, 1 medium, 5 low
| # | Sev | Finding | Status |
|---|---|---|---|
| S13-1 | HIGH | A GA4 id joined by a character the cleaner removes (U+2010, minus, soft hyphen, quotes, brackets) survived | FIXED D35 (removed characters leave a space; separator-free GA4 rule; fail closed if the joined form holds more; tests) |
| S13-2 | HIGH | Link printed as localhost while the server holds only 127.0.0.1; on a Mac ::1 may be tried first | FIXED (link and Host allow-list are 127.0.0.1 only; test) |
| S13-3 | MED | "Fixed before" note built from any approval, also undone ones | FIXED (engine derives it from measured restorations only; test) |
| S13-4 | LOW | Over-plan percent computed in the interface with a hard-coded 15% | FIXED (engine computes it with the bounded overPlanFactor) |
| S13-5 | LOW | Account name over 300 characters dropped the account | FIXED (cut to 280; test) |
| S13-6 | LOW | MCP program inherited the whole environment | FIXED (allow-list: system variables and GOOGLE_/GA4_/MCP_ ones; test) |
| S13-7 | LOW | Resource names could put a customer number into ids | FIXED (last path segment only; test) |
| S13-8 | LOW | Watch line always suggested a form enquiry, also for shops | FIXED (test agreed with the lead; enquiry or a test order the client knows about) |

## Junior (on commit 4b0d1d0 screens) — 2 unsure / 7 unexplained / 3 of 5 not unaided (round 12: 3 / 4 / 1)
| # | Finding | Status |
|---|---|---|
| J13-1 | Counting card: "your part is done" in step 5, then steps 6–10 | FIXED (three exclusive branches, one shared ending with one button) |
| J13-2 | Failed form test pointed to a message about the tag | FIXED (form not working: tell the lead, press the button, stop) |
| J13-3 | "Switched off 25 Oct" vs "nothing counted since 24 Oct" | FIXED (says the date of the last counted result) |
| J13-4 | "Press I will do this" after it was already pressed | FIXED ("tell the lead again; nothing more to press") |
| J13-5 | ROAS card: check says stop if not "Maximize conversion value", step 5 says switch to it | FIXED (step only confirms; never changes the strategy) |
| J13-6 | Budget card: €636 did not match "€17 a day" | FIXED (the figure is for the whole account; its parts are shown) |
| J13-7 | "To watch" vs "Watching" | FIXED (chip renamed "Counting? Check", with a glyph) |
| J13-8 | Guide's outcome words differ from the screen | FIXED (guide uses the screen's words, EN + BG) |
| J13-9 | No screen shows Undo; "if the button is still there" unexplained | FIXED in text (guide and card say when it goes away); no screenshot yet |
| J13-10 | Formal "Вие" in new BG texts | FIXED |
| J13-11 | "automated bidding" vs the explained "automatic bidding" | FIXED |
| J13-12 | BG "След седмица" | FIXED ("Питай ме пак след седмица") |
| J13-13 | Broken mark gone while the fix is overdue | FIXED (stays until the fix is seen in the account) |
| J13-14 | Daily pace could tempt a raise | FIXED ("never raise a budget to reach this figure") |
| J13-15 | "Why nothing" named a campaign for a search | FIXED (names the search, then its campaign) |
| J13-16 | Very wide range on one blocked search | OPEN (range is honest; needs plain-words context) |
| J13-17 | Primary, Target ROAS, portfolio, Limited by budget, Maximize conversion value unexplained | FIXED (glossary entries) |
| J13-18 | Ad card "nothing to undo" while step edits the text | FIXED (write the old text down; restore it to undo) |
| J13-19 | Report draft: who sends it | FIXED ("for the account lead; do not send it yourself") |
| J13-20 | Wrong refusal reason for an accepted higher cost | FIXED (new reason "The client knowingly accepts this cost") |

## Designer — 1 high, 5 medium, 6 low; contrast passes AA in both themes
| # | Sev | Finding | Status |
|---|---|---|---|
| D13-1 | HIGH | "To watch" next to "Watching" | FIXED (renamed, glyph) |
| D13-2 | MED | Formal and informal BG mixed | FIXED |
| D13-3 | MED | Client page repeats the Clients legend (columns that are not there) | FIXED (own sentences for the client page) |
| D13-4 | MED | Undo and read date hidden behind "More", which had no marker | FIXED (always visible in the card body; marker ▸) |
| D13-5 | MED | Long ad-rejection step with a buried STOP | FIXED (one action per step, groups A/B/C, explicit end) |
| D13-6 | MED | Rows needing a message today sit mid-table | FIXED (sorted right after rows with open decisions) |
| D13-7 | LOW | Watch chip explained only by title | FIXED (hidden text for screen readers) |
| D13-8 | LOW | Followed column widths | OPEN |
| D13-9 | LOW | Followed on the client page was an h3 | FIXED (h2) |
| D13-10 | LOW | Focus ring on headings after a mouse click | FIXED |
| D13-11 | LOW | Glyph touching text | FIXED |
| D13-12 | LOW | Quiet page shows no check time | FIXED |
