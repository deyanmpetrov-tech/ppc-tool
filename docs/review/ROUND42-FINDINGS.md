# Round 42 — designer only, on df9a466 (2026-12-16)

Designer: 1 high (rare), 3 medium, 6 low.

| Id | Sev | Finding | Status |
|---|---|---|---|
| D42-1 | HIGH | A goal stored in the log was reported "not saved" if the recompute after it failed | FIXED — the view always shows the stored goal; test with a failing recompute fails on the previous code |
| D42-2 | MED | A repeated Enter right after a decision could jump past the confirmation | FIXED — "Next decision" ignores a keyboard press within 0.4 s of the decision; mouse clicks are unaffected |
| D42-3 | MED | One goal draft for all clients; leaving warned even without changes | FIXED — drafts are kept per client; the page asks before closing only when a typed goal differs from the stored one |
| D42-4 | MED | Settings hard to find | FIXED — the client page links to them |
| D42-8 | LOW | Saving bar said "the result will appear here" | FIXED — "on this page" |
| D42-5/6/7/9/10 | LOW | repeated "still saving"; reading buttons locked during a save; two wordings of the taken-on state; faint h1 focus bar; spacing in the Followed status cell | OPEN |
