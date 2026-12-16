# Round 38 — designer only, on 5a26152 (2026-12-16)

Designer: 1 high, 4 medium, 7 low.

| Id | Sev | Finding | Status |
|---|---|---|---|
| D38-1 | HIGH | A failed provisional-goal save was never announced (my round-37 change removed the alert without linking the error) | FIXED — the error is linked to the focused button |
| D38-2 | MED | A goal saved after leaving the page was never confirmed | FIXED — page-wide notice "Goal saved" with the client's name |
| D38-3 | MED | "Not recorded yet" could become wrong when a slow press arrived later | FIXED — the desk checks again 10 s later and says "it arrived after all"; wording says it may still arrive |
| D38-4 | MED | Reloading or closing during a save gave no warning | FIXED — the browser asks before leaving while something saves |
| D38-5 | MED | The item page always pointed back to Followed actions | FIXED — back link and highlighted tab follow where the item was opened from |
| D38-6 | LOW | A dismissed notice was not announced when it came again | FIXED |
| D38-7 | LOW | The pressed, saving button looked fully active | FIXED — progress cursor and muted look |
| D38-8 | LOW | No visible mark where "Skip to content" lands | FIXED |
| D38-10 | LOW | Mixed result in green | FIXED — warning colour |
| D38-9/11/12 | LOW | U/A with shortcuts on; settings hard to find; shortcuts panel at 200% | OPEN |
