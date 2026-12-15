# Round 32 — designer only, on 6944bd0 (2026-12-15)

Designer: **0 high**, 7 medium, 7 low. Saving of decisions, goals and settings, pressing again and restart
all verified as fine.

| Id | Sev | Finding | Status |
|---|---|---|---|
| D32-1 | MED | "listed just below" next to a closed list | FIXED — "(open the list below)" |
| D32-2 | MED | Errors re-announced on every redraw | FIXED — announced the first time only |
| D32-3 | MED | Settings reset gave no feedback | FIXED — locked, "Saving…", slow notice, "Put back to its default: …" |
| D32-4 | MED | Failed provisional goal shown in the other form | FIXED — shown beside its button; focus returns there |
| D32-5 | MED | A redraw during a save unlocked the buttons | FIXED — every redraw keeps the controls locked and the pressed label |
| D32-6 | MED | "Not confirmed" did not say pressing again is safe | FIXED |
| D32-7 | MED | A link opened in a new tab said the desk was not running | FIXED — names the missing start key and what to open |
| D32-8 | LOW | U undoes at once with shortcuts on | OPEN (shortcuts off by default) |
| D32-9 | LOW | Undo note named a different button | FIXED |
| D32-10 | LOW | Mixed budget verdict in green | OPEN |
| D32-11 | LOW | Zero parts in the in-motion line | FIXED |
| D32-12 | LOW | Goal limits differ between page and desk | FIXED |
| D32-13 | LOW | Settings and decisions shared one error | FIXED |
| D32-14 | LOW | Practice chip help only in a tooltip | OPEN |
