# Round 34 — designer only, on 22a9535 (2026-12-15)

Designer: 3 high, 4 medium, 6 low.

| Id | Sev | Finding | Status |
|---|---|---|---|
| D34-1 | HIGH | A failed settings reset was hidden in a section that closed on every redraw | FIXED — the section keeps its open state and opens when it holds an error |
| D34-2 | HIGH | An overflowing table was given role=region and lost its table role (my round-33 change) | FIXED — the table is wrapped in a scrolling, labelled region and stays a table; browser check at 640 px |
| D34-3 | HIGH | Moving to another item during a save wiped the error and moved focus | FIXED — navigation waits while a decision saves ("Wait a moment — the last decision is still saving") |
| D34-4 | MED | Goal save without progress; redraws unlocked it; typing during the save was lost | FIXED — "Saving…" on the pressed button, announced, fields read-only, lock kept across redraws |
| D34-5 | MED | Refusing disabled the pressed reason button; the toggle still worked while saving | FIXED |
| D34-6 | MED | Error and focus could collide | FIXED — the error is linked to the focused button (aria-describedby) |
| D34-7 | MED | After "I will do this" on a broken item the primary button was "Next decision" | FIXED — secondary on the day of the decision; the steps come first |
| D34-8…13 | LOW | goal saved announced twice; error re-announced after a language switch; goal written then recalculation fails; theme button state; skip to the selected decision; "Show steps" collapses | OPEN |
