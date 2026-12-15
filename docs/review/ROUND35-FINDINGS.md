# Round 35 — designer only, on a78c5b7 (2026-12-15)

Designer: **0 high**, 4 medium, 6 low.

| Id | Sev | Finding | Status |
|---|---|---|---|
| D35-1 | MED | Back button during a save could lose a failed decision | FIXED — the error state survives a route change during a save, and a result whose card is no longer on screen is shown as a page-wide notice until dismissed |
| D35-2 | MED | Goal and settings saves could be lost by moving on | FIXED — navigation waits for them as for decisions |
| D35-3 | MED | Errors read out twice (alert + description of the focused button) | FIXED — decision errors are carried by the focused button only (browser check: error tied to the focused button) |
| D35-4 | MED | Escape during a refusal save lost focus | FIXED — Escape does nothing while a decision saves |
| D35-5 | LOW | Error link after a failed Undo pointed at nothing | FIXED |
| D35-9 | LOW | "1 step(s)" | FIXED |
| D35-6/7/8/10 | LOW | undo after change seen; skip-link landing mark; mixed verdict colour; unsure wording after read-back | OPEN |
