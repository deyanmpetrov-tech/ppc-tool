# Progress

## Round 0 — exploration and research (2026-12-11)

**State:** at checkpoint A (waiting for the owner's choice of scope, shape, architecture).

**Done**
- Verified the environment: empty repository; Node 22, Python 3.13; **no Google Ads / GA4
  connection** (only Gmail, Drive, Sheets, Docs, Notion). → synthetic-first (D1).
- Scorecard with concrete targets written (`SCORECARD.md`, D2).
- Research on statistics, human factors and accessibility with sources (`docs/RESEARCH.md` §2–3).
- Platform research (Google Ads API, GA4 Data API) — see `docs/RESEARCH.md` §4.
- Five product shapes and five architectures scored (`docs/ALTERNATIVES.md`).

**Scores:** none measured yet — nothing is built.

**Decisions:** D1–D4 in `docs/DECISIONS.md`.

**Next (after checkpoint A)**
1. Schemas (one per concept) and the collector interface.
2. Simulator with planted cases of known size + 90-day replay harness — before any feature.
3. Statistics core, test-first.
4. Monitoring checks, each with a firing and a quiet fixture.
5. 4–5 interface alternatives on the same synthetic data → checkpoint B.

**Open items carried forward**
- Citations marked (u) in `docs/RESEARCH.md` to be confirmed before the method ships.
- w3.org was unreachable from the research sandbox; WCAG wording verified from secondary sources only.
