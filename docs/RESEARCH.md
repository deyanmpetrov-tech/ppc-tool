# Research: sources for every method adopted

Gathered by fresh-context research agents from published sources only. "(v)" = the citation was
confirmed online during research; "(u)" = cited from memory, to be confirmed before the method
ships. Numeric defaults marked *judgement* are ours, not the source's, and are exposed as
visible, bounded settings.

## 1. Environment and data access (verified in this session)

- No Google Ads or GA4 connection is available here. Connectors present: Gmail, Drive, Sheets,
  Docs, Notion. None is used for building the system.
- Consequence: everything is built and proven on synthetic accounts behind one collector
  interface. Checkpoint C (first run on real data) stays closed until real access exists.

## 2. Statistics

| Need | Method adopted | Why it fits small accounts | Limitation we must respect | Source |
|---|---|---|---|---|
| Interval for conversion rate | Wilson (or Jeffreys) interval, 90% | Wald coverage is erratic at small n; recommended for n ≤ 40 | Assumes independent clicks, constant rate; daily over-dispersion makes it too narrow | Brown, Cai, DasGupta 2001 (v) https://projecteuclid.org/euclid.ss/1009213286 |
| Interval for conversions, CPA | Gamma–Poisson: exact Poisson limits on the count; CPA limits = spend ÷ count limits | Honest asymmetric ranges: 10 conversions → 5.4–17.0 (CPA −41% / +84%); 30 → 21.6–40.7 | Treats spend as fixed | Gelman et al., BDA3 ch. 2 (u) |
| Interval for ROAS | Fieller or bootstrap over whole weeks; never the delta method | Becomes unbounded when the denominator is not clearly non-zero, which is the honest answer | Heavy-tailed order values | Franz 2007 (v) https://arxiv.org/abs/0710.2024 |
| Borrowing strength across similar clients | Empirical-Bayes shrinkage: weight n/(n+k) toward the peer-group rate | Standard remedy for many noisy small units | Exchangeability: never pool lead-gen with e-commerce; k is poorly estimated with ~20 accounts, so it is bounded | Efron & Morris 1975 (v) https://www.medicine.mcgill.ca/epidemiology/hanley/bios602/MultilevelData/EfronMorrisJASA1975.pdf ; Gelman BDA3 ch. 5 (u) |
| Many comparisons per day | Benjamini–Hochberg false-discovery control at q = 0.10 within a run | Controls the share of false alerts among those raised; Bonferroni has almost no power here | Valid under positive dependence; Benjamini–Yekutieli if not | BH 1995 (u) https://doi.org/10.1111/j.2517-6161.1995.tb02031.x ; BY 2001 (v) https://projecteuclid.org/euclid.aos/1013699998 |
| Repeated daily looks | Sequential monitoring (CUSUM) for sustained shifts; no re-testing of fixed-sample p-values each day; online FDR (LORD) if across-day control is needed | Daily peeking inflates false positives | CUSUM needs a stable in-control mean | Page 1954 (v) https://doi.org/10.1093/biomet/41.1-2.100 ; Johari et al. (v) https://arxiv.org/abs/1512.04922 ; Javanmard & Montanari 2018 (v) https://arxiv.org/abs/1502.06197 |
| Anomalies in spend / conversions | Same-weekday robust baseline (median, MAD) with Poisson / negative-binomial limits | Normal limits fail at 0–2 conversions a day | Promotions contaminate the baseline | Cleveland et al. 1990 (STL) (u) |
| Effect of one manual change | Interrupted time series on whole weeks, with a control campaign where one exists (difference-in-differences); structural time-series counterfactual as the richer model | The only designs available without randomisation | Concurrent changes are confounded; controls must be unaffected by the change (budget shifts violate this) | Bernal et al. 2017 (v) https://pmc.ncbi.nlm.nih.gov/articles/PMC5407170 ; Brodersen et al. 2015 (v) https://projecteuclid.org/euclid.aoas/1430226092 |
| Conversion lag | Exclude recent days until ≥ 90% of conversions have historically arrived for that account; result "final" only 30 days after the window | Recent days are right-censored | Needs the account's days-to-conversion distribution | Google Ads Help (v) https://support.google.com/google-ads/answer/9347141 , https://support.google.com/google-ads/answer/6239119 ; Chapelle 2014 (v) https://doi.org/10.1145/2623330.2623634 |
| Regression to the mean | Select on one period, measure the baseline on a different one; show a control | Items flagged for being extreme look better afterwards without any change | — | Barnett et al. 2005 (v) https://pubmed.ncbi.nlm.nih.gov/15333621/ |
| Calibration of stated ranges | Empirical coverage + interval score; conformal-style width multiplier | Finite-sample coverage guarantee | Needs ≥ 9 resolved outcomes for a 90% interval; noisy below ~50 | Gneiting & Raftery 2007 (v) https://doi.org/10.1198/016214506000001437 ; Angelopoulos & Bates (v) https://arxiv.org/abs/2107.07511 |
| Ranking | Expected value toward the goal in money per month, with its range; when the range spans zero the proposal becomes "wait / collect data" | Value-of-information framing | Only as good as the priors | Howard 1966 (u); no reputable PPC-specific source found |

### Starting defaults (all visible, bounded settings)

| Setting | Default | Bounds for learning | Basis |
|---|---|---|---|
| Interval level | 90% | fixed | judgement |
| Show a CPA comparison | ≥ 10 conversions per side | 10–20 | judgement from interval widths |
| Call a CPA "difference" | ≥ 30 conversions per side and BH-significant | 30–60 | judgement |
| Shrinkage strength k | fitted per peer group, bounded 0.5–2× the account's median monthly clicks; no pooling with < 5 peers | as stated | judgement |
| False-discovery level | q = 0.10 per run | 0.05–0.10 (may only tighten by learning) | BH; level is judgement |
| Seasonal baseline | same weekday, median of last 8 weeks | 6–8 weeks | judgement |
| Pre / post windows | pre ≥ 28 days (prefer 56), post ≥ 14 days, whole weeks | pre 28–84, post 14–28 | judgement |
| Lag cut-off | 90% arrival; fallback 7 days lead-gen, 14 days e-commerce | 85–95% | Google guidance + judgement |
| Recalibration | starts at ≥ 20 resolved outcomes; width multiplier 0.8–1.5×, ≤ 10% per update | as stated | conformal; bounds are judgement |
| Attention budget | ≤ 5 decisions per day across all clients; unchanged item not repeated for 7 days; broken items are never dropped, they displace optimisations | 3–7 | alert-fatigue evidence; number is judgement |

## 3. Human factors and accessibility

| Topic | What we adopt | Source |
|---|---|---|
| Alert fatigue | An explicit, enforced daily attention budget and suppression of repeats: safety alerts are overridden 49–96% of the time and acceptance falls with repetition | van der Sijs et al. 2006 (v) https://pubmed.ncbi.nlm.nih.gov/16357358/ ; Ancker et al. 2017 (v) https://pmc.ncbi.nlm.nih.gov/articles/PMC5387195 |
| Accessibility | WCAG 2.2 AA: text contrast 4.5:1, non-text 3:1, visible focus, focus not obscured, targets ≥ 24 CSS px — we build to 44 (the AAA / Apple figure) | W3C (secondary verification; w3.org was unreachable from the research sandbox) https://www.w3.org/TR/WCAG22/ |
| Motion / contrast preferences | `prefers-reduced-motion`, `prefers-contrast` | Media Queries Level 5 (u) |
| Progressive disclosure | Answer, then evidence, then raw data | Nielsen Norman Group (u) https://www.nngroup.com/articles/progressive-disclosure/ |
| Information scent | Labels predict what is behind them; counts and state in the label | Pirolli & Card 1999 (v) https://doi.org/10.1037/0033-295X.106.4.643 |
| Task-time estimate | Keystroke-level model next to scripted browser timings | Card, Moran & Newell 1980 https://doi.org/10.1145/358886.358895 |
| Reading level | English: Flesch–Kincaid grade. Bulgarian: no validated formula exists (Kazakov et al. 2025 is a first attempt), so we report mean sentence length, mean word length and share of long words | (v) https://aclanthology.org/2025.lowresnlp-1.18/ |

## 4. Google Ads and GA4 platform facts

Caveat: the official pages could not be opened directly from the research sandbox
(developers.google.com and support.google.com are outside its network allowlist). The facts
below come from search-result snippets of those official pages. **Every field name must be
re-checked against the live reference before the real collector is written** — the collector
verifies each field at start-up and degrades visibly if one is missing.

### What the design relies on

| Design need | Platform fact | Consequence for the design | Source |
|---|---|---|---|
| Detect that the human made the approved change | `change_event` gives field-level changes, but only for the **past 30 days**, max 10,000 rows, date filter required. `change_status` reaches 90 days but returns only the latest change per resource | The collector reads change history **daily** and the system keeps its own history; a gap of more than 30 days between runs is shown as a loss of change history, never hidden | https://developers.google.com/google-ads/api/docs/change-event , https://developers.google.com/google-ads/api/docs/change-status |
| Read-only by construction | Google publishes an official Google Ads MCP server for "reporting and diagnostics" with `list_accessible_customers` and `search` (query language), and an official Analytics MCP server with read-only scope | A real collector can be built on query-only tools; there is no write tool to misuse. Exact tool lists to be confirmed at checkpoint C | https://developers.google.com/google-ads/api/docs/developer-toolkit/mcp-server , https://developers.google.com/analytics/devguides/MCP |
| Budget pacing and "lost to budget" | Daily spend may reach 2× the daily budget; monthly charge is capped at 30.4× daily. Search impression share and share lost to budget / to rank are available as metrics (campaign level confirmed; lower levels reported unreliable) | Pacing is judged on the month, never on a single day; lost-share checks run at campaign level only | https://support.google.com/google-ads/answer/2375423 , https://developers.google.com/google-ads/api/reference/rpc/v26/Metrics |
| Do not judge during learning | Bid-strategy status exposes learning states; "Learning" never lasts more than seven days; performance converges within one to two conversion cycles. Triggers: new strategy, setting change, composition change | No performance proposal for a campaign while its strategy is learning; every proposal that would restart learning says so in its consequences | https://support.google.com/google-ads/answer/13020501 , https://support.google.com/google-ads/answer/6263057 , https://developers.google.com/google-ads/api/docs/campaigns/bidding/strategy-status |
| Conversion lag | Conversions can be reported by conversion date with a lag bucket segment; Google advises excluding the recent delay window when evaluating; consent-mode modelled conversions can take up to 5 days and rise retroactively | Recent days are excluded from every comparison by the account's own lag; a result is provisional until the lag has passed | https://developers.google.com/google-ads/api/docs/conversions/reporting , https://support.google.com/google-ads/answer/7074566 , https://support.google.com/google-ads/answer/10548233 |
| Minimum volume to evaluate bidding | Google: evaluate over periods with at least 30 conversions (50 for value-based targets) | Matches our "≥ 30 conversions per side" default for calling a difference | https://support.google.com/google-ads/answer/7065882 |
| Broken tracking | `conversion_action` exposes status, primary-for-goal, counting type, attribution model | "Conversions stopped", "goal action switched off", "counting changed" are checkable facts, not inferences | https://developers.google.com/google-ads/api/fields/v26/conversion_action |
| Disapproved ads | `ad_group_ad.policy_summary` sub-fields (approval status, topics); selecting the whole object is reported to fail | Select sub-fields; treat as "broken" class | https://developers.google.com/google-ads/api/reference/rpc/v26/AdGroupAdPolicySummary |
| Search terms | `search_term_view` excludes Performance Max (separate view); a match-source segment distinguishes advertiser keywords from AI Max / dynamic sources | Wasted-spend checks state which campaign types they cover; uncovered types are labelled "not visible", not "clean" | https://developers.google.com/google-ads/api/fields/v24/search_term_view |
| GA4 as second witness | Data API: 200,000 tokens/day and 40,000/hour per property, 10 concurrent; freshness 12–48 h; responses flag thresholding and sampling; `keyEvents` replaced `conversions` | 20 properties × a handful of daily reports is far inside quota; every GA4 number carries its freshness and any thresholding flag | https://developers.google.com/analytics/devguides/reporting/data/v1/quotas , https://support.google.com/analytics/answer/11198161 |
| Campaign drafts for manual upload | Google Ads Editor imports CSV (header row in English; blank = no change). Responsive search ads: up to 15 headlines × 30 characters, 4 descriptions × 90, paths 15 | Drafts are exported as Editor CSV and validated against these limits before export. Exact column headers to be copied from a real Editor export | https://support.google.com/google-ads/editor/answer/56368 , https://support.google.com/google-ads/answer/7684791 |
| API churn | v26 current (Oct 2026); versions live about a year; developer tokens sunset Sept 2026 (access now tied to the cloud project) | The real collector pins a version and reports it in every run | https://developers.google.com/google-ads/api/docs/sunset-dates |

### Commonly assumed, not confirmed — not used as rules

- "Learning needs ~50 conversions" and "30 conversions in 30 days minimum for target CPA".
- Budget or conversion-action changes as documented learning triggers.
- A numeric consent-mode modelling threshold.
- GA4 `sessionGoogleAds*` dimension names (to be checked with the metadata call at checkpoint C).
- Lost-impression-share fields below campaign level.
