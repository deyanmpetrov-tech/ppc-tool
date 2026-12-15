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

Junior and designer: not yet run this round.
