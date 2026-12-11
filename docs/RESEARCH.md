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

Pending — the platform research report is appended here when it arrives.
