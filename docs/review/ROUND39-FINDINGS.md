# Round 39 — designer only, on e224fce (2026-12-16)

Designer: 2 high, 6 medium, 6 low — both high in edge cases of the saving fixes of rounds 26–38.

The owner chose to simplify saving rather than patch each case (D59). One path now serves decisions,
goals and settings: one save at a time; the pressed control keeps focus; a slow answer is resent once
with the same request; after any failure the stored state is read back; the result is spoken once,
through the live region, never also as an alert; if the person has left the page the result stays as a
page notice and focus is not moved. The automatic 10-second re-check was removed.

| Id | Sev | Finding | Status |
|---|---|---|---|
| D39-1 | HIGH | A failed refusal on another page was announced twice | FIXED by the single path |
| D39-2 | HIGH | Focus lost when a refusal was turned down as already decided | FIXED — focus goes back to the pressed control or the page title |
| D39-3 | MED | "Not recorded yet" wrong after an Undo or another decision | FIXED — removed; the read-back says what is stored |
| D39-4 | MED | The re-check could report a press that did not arrive | FIXED — re-check removed |
| D39-5 | MED | Errors relied on aria-describedby, which some readers skip | FIXED — every result is spoken through the live region (browser check) |
| D39-6 | MED | An identical second notice was silent | FIXED — notices are spoken by the save, not by their role |
| D39-7 | MED | Focus jumped to the h1 of the page the person moved to | FIXED — no focus change off the page; a redraw keeps focus on the same link (browser check with Back) |
| D39-8 | MED | Wide tables in closed sections not keyboard-scrollable | OPEN |
| D39-9…14 | LOW | heading levels on the item page; empty settings header; blocked shortcut silent; "show" while open; names across screens; goal draft after reload | OPEN |
