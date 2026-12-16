# Round 40 — designer only, on ead13f5 (simplified saving, 2026-12-16)

Designer: **0 high**, 3 medium, 6 low. The simplified saving path held up.

| Id | Sev | Finding | Status |
|---|---|---|---|
| D40-1 | MED | A restart of the desk during a save showed the "new tab" key message | FIXED — "The desk was restarted while this was saving … open the new link; pressing again there is safe" |
| D40-2 | MED | A broken connection was called "the desk reported an error" | FIXED — treated as unknown: "check that the desk is still running, then reload" |
| D40-3 | MED | An unchanged goal still recomputed the whole morning, so resends piled up | FIXED — an unchanged goal answers at once with the current view |
| D40-4 | LOW | "Saving…" spoken on every save, close to the result | FIXED — spoken only after one second; a new announcement cancels a pending one |
| D40-5 | LOW | Undo looked like "Next decision" | FIXED — Undo is a quiet, underlined button |
| D40-6 | LOW | A typed goal lost on reload without warning | FIXED — the browser asks before leaving with a typed goal |
| D40-7…9 | LOW | headers do not stick when tables scroll sideways; postpone naming and item-page title; narrow client column | OPEN |
