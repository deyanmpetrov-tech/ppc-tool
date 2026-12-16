# Round 43 — designer only, on 026222c (2026-12-16)

Designer: 2 high (rare cases), 3 medium, 4 low.

| Id | Sev | Finding | Status |
|---|---|---|---|
| D43-1 | HIGH | A new start link pasted into the same tab after a restart was not taken; every save kept failing | FIXED — the key is taken as at load, leaves the address bar, and the desk is read again (browser check) |
| D43-2 | HIGH | "Proposals were recalculated" could be untrue when the recompute after a stored goal failed (my round-42 change made the goal show as saved) | FIXED — the server says the recompute is pending; the page says "proposals will be recalculated at the next morning check" (test) |
| D43-3 | MED | "Use provisional goal" discarded a goal typed in the form | FIXED |
| D43-4 | MED | A goal form error showed on another client's page | FIXED — the error belongs to its client |
| D43-5 | MED | A refusal from an earlier day could not be found or undone | FIXED — the client page lists "Postponed or said no" with links |
| D43-6 | LOW | Dismissing a notice dropped focus | FIXED — focus goes to the page title |
| D43-8 | LOW | Error focus fallback could pick another part's error | FIXED — scoped to its place |
| D43-7/9 | LOW | "Saving…" possibly spoken twice; scope on some table headers | OPEN |
