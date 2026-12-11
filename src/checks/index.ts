/**
 * The checks. Each returns candidates (with a p-value when the evidence is statistical) and
 * refusals (why it did not act). Multiplicity is handled once, across all checks, in run.ts.
 * Every number placed in `facts` or `evidence` is computed here from snapshot rows.
 */
import { addDays, dayDiff, daysInMonth } from '../schema/index';
import { cpaInterval, poissonInterval, poissonTailLE, wilson, shrinkRate, sum, median, mad } from '../stats/core';
import type { Ctx } from '../engine/context';
import { monthStart } from '../engine/context';
import type { Proposal, Refusal, Trace, ValueRange } from '../engine/types';

export interface CheckOut { candidates: Proposal[]; refusals: Refusal[]; tests: number }
const r2 = (x: number) => Math.round(x * 100) / 100;
const M = 30.4;
function widen(v: ValueRange, w: number): ValueRange {
  return { low: r2(v.mid - (v.mid - v.low) * w), mid: r2(v.mid), high: r2(v.mid + (v.high - v.mid) * w) };
}
function tr(metric: string, value: number | string, unit: Trace['unit'], query: string, from: string, to: string, formula: string): Trace {
  return { metric, value: typeof value === 'number' ? r2(value) : value, unit, query, from, to, formula };
}
function windowOf(ctx: Ctx, clientId: string): [string, string] {
  const to = ctx.safeEnd(clientId); return [addDays(to, -ctx.params.windowDays + 1), to];
}
function readOn(ctx: Ctx, clientId: string): string { return addDays(ctx.snap.asOf, 1 + ctx.params.postDays + ctx.lagDays(clientId)); }

/** Broken: conversions are no longer being recorded. */
export function trackingStopped(ctx: Ctx): CheckOut {
  const out: CheckOut = { candidates: [], refusals: [], tests: 0 };
  for (const c of ctx.snap.clients) {
    if (!ctx.sourceOk(c.id)) continue;
    const camps = ctx.campaignsByClient.get(c.id) ?? [];
    const yesterday = addDays(ctx.snap.asOf, -1);
    const removed = ctx.snap.conversionActions.find((a) => a.clientId === c.id && a.primary && a.status !== 'enabled');
    // days since the last recorded conversion
    const byDate = new Map<string, { conv: number; clicks: number }>();
    for (const k of camps) for (const r of ctx.rowsByCampaign.get(k.id) ?? []) {
      const d = byDate.get(r.date) ?? { conv: 0, clicks: 0 }; d.conv += r.conversions; d.clicks += r.clicks; byDate.set(r.date, d);
    }
    const dates = [...byDate.keys()].sort();
    let last = ''; for (const d of dates) if (byDate.get(d)!.conv > 0) last = d;
    if (!last) continue;
    const zeroFrom = addDays(last, 1), zeroDays = dayDiff(yesterday, last);
    if (zeroDays < 2 && !removed) continue;
    const clicksZero = sum(dates.filter((d) => d >= zeroFrom).map((d) => byDate.get(d)!.clicks));
    // baseline same-day conversion rate from the 8 weeks before the silence (same-day share only is conservative)
    const bFrom = addDays(zeroFrom, -56), bTo = addDays(zeroFrom, -1 - ctx.lagDays(c.id));
    const base = ctx.aggClient(c.id, bFrom, bTo);
    const rate = base.clicks > 0 ? base.conversions / base.clicks : 0;
    // only part of a day's conversions arrive on the day itself: use half the rate as a conservative expectation
    const expected = clicksZero * rate * 0.5;
    const p = Math.exp(-expected); out.tests++;
    const ga4 = sum(ctx.snap.ga4Daily.filter((g) => g.clientId === c.id && g.date >= zeroFrom).map((g) => g.keyEvents));
    const evidence = [
      tr('conversions', 0, 'count', 'daily rows, all campaigns', zeroFrom, yesterday, 'sum(conversions)'),
      tr('clicks', clicksZero, 'count', 'daily rows, all campaigns', zeroFrom, yesterday, 'sum(clicks)'),
      tr('expected_conversions', expected, 'count', 'daily rows, all campaigns', bFrom, bTo, 'clicks in silent days × (conversions ÷ clicks in the 8 weeks before) × 0.5'),
      tr('site_key_events', ga4, 'count', 'GA4 daily rows', zeroFrom, yesterday, 'sum(keyEvents)'),
    ];
    if (removed) evidence.unshift(tr('conversion_action_status', removed.status, 'text', 'conversion actions', ctx.snap.asOf, ctx.snap.asOf, 'status of the primary conversion action'));
    if (removed || p < ctx.params.maxP / 10) {
      out.candidates.push({
        id: `tracking_stopped:${c.id}`, kind: 'tracking_stopped', cls: 'broken', clientId: c.id, campaignId: null, term: null,
        facts: { zeroDays, zeroFrom, clicks: clicksZero, expected: r2(expected), siteEvents: ga4, statusKnown: removed ? 1 : 0, lastDate: last },
        evidence, strength: removed ? 'fact' : 'strong', pValue: removed ? null : p,
        action: { type: 'fix_tracking', clientId: c.id }, value: null, valueReasonKey: 'value_unknown_tracking',
        effortMin: 30, readOn: addDays(ctx.snap.asOf, 3), method: 'fact_restored', restartsLearning: false, gateOk: true,
      });
    } else if (zeroDays >= 3) {
      const perDay = base.days ? (base.clicks / base.days) * rate * 0.5 : 0;
      out.refusals.push({ clientId: c.id, campaignId: null, check: 'tracking_stopped', reasonKey: 'within_noise',
        facts: { zeroDays, expected: r2(expected), moreDays: perDay > 0 ? Math.max(1, Math.ceil((-Math.log(ctx.params.maxP / 10) - expected) / perDay)) : 0 } });
    }
  }
  return out;
}

/** Broken: ads disapproved and the campaign stopped showing. */
export function adsDisapproved(ctx: Ctx): CheckOut {
  const out: CheckOut = { candidates: [], refusals: [], tests: 0 };
  for (const ad of ctx.snap.ads) {
    if (ad.approval !== 'disapproved' || !ctx.sourceOk(ad.clientId)) continue;
    const y = addDays(ctx.snap.asOf, -1), recent = ctx.agg(ad.campaignId, addDays(y, -1), y);
    const [from, to] = windowOf(ctx, ad.clientId), base = ctx.agg(ad.campaignId, addDays(from, -14), addDays(to, -14));
    if (!base.days || recent.impressions > 0.5 * (base.impressions / base.days) * 2) continue; // other ads still carry the campaign
    const ci = poissonInterval(base.conversions, ctx.params.intervalLevel), vpc = ctx.valuePerConv(ad.clientId, base);
    const perMonth = (conv: number) => r2((conv * vpc - base.cost) / base.days * M);
    const v = widen({ low: perMonth(ci.low), mid: perMonth(base.conversions), high: perMonth(ci.high) }, ctx.params.rangeWidth);
    out.candidates.push({
      id: `ads_disapproved:${ad.campaignId}`, kind: 'ads_disapproved', cls: 'broken', clientId: ad.clientId, campaignId: ad.campaignId, term: null,
      facts: { topic: ad.topic ?? '', impressionsRecent: recent.impressions, impressionsUsual: r2(base.impressions / base.days), conversionsUsual: r2(base.conversions / base.days * M) },
      evidence: [
        tr('ad_approval', 'disapproved', 'text', 'ads', ctx.snap.asOf, ctx.snap.asOf, 'approval status of the ad'),
        tr('impressions_per_day', recent.impressions / 2, 'count', 'daily rows, this campaign', addDays(y, -1), y, 'sum(impressions) ÷ 2'),
        tr('impressions_per_day_usual', base.impressions / base.days, 'count', 'daily rows, this campaign', addDays(from, -14), addDays(to, -14), 'sum(impressions) ÷ days'),
        tr('conversions', base.conversions, 'count', 'daily rows, this campaign', addDays(from, -14), addDays(to, -14), 'sum(conversions)'),
      ],
      strength: 'fact', pValue: null, action: { type: 'fix_ads', campaignId: ad.campaignId },
      value: v.mid > 0 ? v : null, valueReasonKey: v.mid > 0 ? null : 'value_campaign_below_break_even',
      effortMin: 20, readOn: addDays(ctx.snap.asOf, 3), method: 'fact_restored', restartsLearning: false, gateOk: true,
    });
  }
  return out;
}

/** Broken: the month is heading well over the agreed budget, and the extra money is not earning. */
export function budgetOverpace(ctx: Ctx): CheckOut {
  const out: CheckOut = { candidates: [], refusals: [], tests: 0 };
  for (const c of ctx.snap.clients) {
    const g = ctx.goals.get(c.id); if (!g || !ctx.sourceOk(c.id)) continue;
    const y = addDays(ctx.snap.asOf, -1);
    const run = ctx.aggClient(c.id, addDays(y, -6), y); if (run.days < 7) continue;
    const mtd = ctx.aggClient(c.id, monthStart(ctx.snap.asOf), y);
    const remaining = daysInMonth(ctx.snap.asOf) - Number(ctx.snap.asOf.slice(8)) + 1;
    const projected = (ctx.snap.asOf.slice(8) === '01' ? 0 : mtd.cost) + (run.cost / 7) * remaining;
    const monthlyRunRate = (run.cost / 7) * M;
    if (projected <= g.monthlyBudget * ctx.params.overPlanFactor || monthlyRunRate <= g.monthlyBudget * ctx.params.overPlanFactor) continue;
    // which campaign jumped the most against its own earlier level
    const camps = ctx.campaignsByClient.get(c.id) ?? [];
    let best: { id: string; jump: number; before: number; now: number } | null = null;
    for (const k of camps) {
      const now = ctx.agg(k.id, addDays(y, -6), y).cost / 7, b = ctx.agg(k.id, addDays(y, -41), addDays(y, -14));
      const before = b.days ? b.cost / b.days : 0;
      if (!best || now - before > best.jump) best = { id: k.id, jump: now - before, before, now };
    }
    if (!best || best.jump <= 0) continue;
    const camp = camps.find((k) => k.id === best!.id)!;
    // is the extra spend earning? compare lag-safe recent days with the earlier level
    const lag = ctx.lagDays(c.id), sFrom = addDays(y, -6 - lag), sTo = addDays(y, -lag);
    const recent = ctx.agg(camp.id, sFrom, sTo), before = ctx.agg(camp.id, addDays(y, -41 - lag), addDays(y, -14 - lag));
    const change = ctx.snap.changes.filter((ch) => ch.campaignId === camp.id && ch.resource === 'campaign_budget').sort((a, b) => a.date.localeCompare(b.date)).pop();
    const newBudget = Math.max(1, Math.round(change && Number(change.oldValue) > 0 && Number(change.oldValue) < camp.dailyBudget ? Number(change.oldValue) : best.before * 1.2));
    // is the jump beyond the campaign's own week-to-week variation? (robust: median and MAD of earlier weeks)
    const weeks: number[] = [];
    for (let w = 2; w <= 9; w++) { const a = ctx.agg(camp.id, addDays(y, -6 - 7 * w), addDays(y, -7 * w)); if (a.days === 7) weeks.push(a.cost); }
    // spread floor: with few clicks a week, chance alone moves spend a lot (Poisson), whatever the past weeks happened to show
    const wkClicks = ctx.agg(camp.id, addDays(y, -62), addDays(y, -14)).clicks / 7;
    const poissonFloor = wkClicks > 0 ? 1.5 * median(weeks) / Math.sqrt(wkClicks) : Infinity;
    const wMed = median(weeks), wSpread = Math.max(1.4826 * mad(weeks), poissonFloor, 0.08 * wMed, 1), z = weeks.length >= 4 ? (best.now * 7 - wMed) / wSpread : 0;
    const raisedOnRecord = !!change && Number(change.newValue) > Number(change.oldValue) && change.date >= addDays(y, -29);
    out.tests++;
    // what the proposed budget would save per day, and the conversions that go with that share of spend
    const spendNow = best.now, savedDay = Math.max(0, spendNow - newBudget), share = spendNow > 0 ? savedDay / spendNow : 0;
    const vpc = ctx.valuePerConv(c.id, before.conversions > 0 ? before : recent);
    const ci = poissonInterval(recent.conversions, ctx.params.intervalLevel);
    const net = (convRecent: number) => r2((savedDay - share * (convRecent / Math.max(1, recent.days)) * vpc) * M);
    const v = widen({ low: net(ci.high), mid: net(recent.conversions), high: net(ci.low) }, ctx.params.rangeWidth);
    if (!(raisedOnRecord && best.now >= 1.3 * best.before) && (z < ctx.params.spendJumpZ || best.now < 1.5 * best.before)) {
      out.refusals.push({ clientId: c.id, campaignId: camp.id, check: 'budget_overpace', reasonKey: 'within_noise', facts: { projected: r2(projected), plan: g.monthlyBudget } });
      continue;
    }
    if (savedDay <= 0) continue;
    const earning = v.low <= 0; // cannot show that the extra money is wasted: the breach of the plan is still a fact
    out.candidates.push({
      id: `budget_overpace:${camp.id}`, kind: 'budget_overpace', cls: 'broken', clientId: c.id, campaignId: camp.id, term: null,
      facts: { projected: r2(projected), plan: g.monthlyBudget, overBy: r2(projected - g.monthlyBudget), spendNow: r2(best.now), spendBefore: r2(best.before),
        budgetNow: camp.dailyBudget, budgetNew: newBudget, changedOn: change?.date ?? '', budgetOld: change ? Number(change.oldValue) : 0, mayBeEarning: earning ? 1 : 0 },
      evidence: [
        tr('month_projected_spend', projected, 'eur', 'daily rows, all campaigns', monthStart(ctx.snap.asOf), y, 'spend so far this month + (spend of last 7 days ÷ 7) × days left'),
        tr('month_plan', g.monthlyBudget, 'eur', 'media plan', monthStart(ctx.snap.asOf), monthStart(ctx.snap.asOf), 'monthly budget in the plan'),
        tr('spend_per_day_now', best.now, 'eur', 'daily rows, this campaign', addDays(y, -6), y, 'sum(cost) ÷ 7'),
        tr('spend_per_day_before', best.before, 'eur', 'daily rows, this campaign', addDays(y, -41), addDays(y, -14), 'sum(cost) ÷ days'),
        tr('conversions', recent.conversions, 'count', 'daily rows, this campaign', sFrom, sTo, 'sum(conversions)'),
      ],
      strength: 'strong', pValue: null, action: { type: 'set_budget', campaignId: camp.id, dailyBudget: newBudget },
      value: earning ? null : v, valueReasonKey: earning ? 'value_plan_breach' : null, effortMin: 5, readOn: readOn(ctx, c.id), method: 'pre_post_with_control', restartsLearning: false, gateOk: true,
    });
  }
  return out;
}

/** Opportunity: a campaign that beats the goal is held back by its daily budget. */
export function budgetLimitedWinner(ctx: Ctx): CheckOut {
  const out: CheckOut = { candidates: [], refusals: [], tests: 0 };
  for (const k of ctx.snap.campaigns) {
    const g = ctx.goals.get(k.clientId); if (!g || k.status !== 'enabled' || !ctx.sourceOk(k.clientId)) continue;
    let [from, to] = windowOf(ctx, k.clientId), a = ctx.agg(k.id, from, to);
    if (a.days < ctx.params.windowDays || a.lostIsBudget < ctx.params.lostBudgetShareMin) continue;
    for (const span of [56, 84]) { // small campaigns: look further back until there are enough conversions
      if (a.conversions >= ctx.params.minConvCompare) break;
      const f2 = addDays(to, -span + 1), a2 = ctx.agg(k.id, f2, to);
      if (a2.days === span && a2.lostIsBudget >= ctx.params.lostBudgetShareMin) { from = f2; a = a2; }
    }
    if (k.learning) { out.refusals.push({ clientId: k.clientId, campaignId: k.id, check: 'budget_limited_winner', reasonKey: 'learning', facts: {} }); continue; }
    // "beats the goal": probability of this few-or-fewer conversions if the campaign were exactly at target, reversed tail
    const vpc = ctx.valuePerConv(k.clientId, a);
    const breakEvenConv = vpc > 0 ? a.cost / vpc : Infinity; // conversions needed to pay for the spend
    const p = 1 - poissonTailLE(a.conversions - 1, breakEvenConv); out.tests++;
    if (a.conversions < ctx.params.minConvCompare) {
      out.refusals.push({ clientId: k.clientId, campaignId: k.id, check: 'budget_limited_winner', reasonKey: 'too_few_conversions', facts: { conversions: a.conversions, need: ctx.params.minConvCompare, lost: r2(a.lostIsBudget) } });
      continue;
    }
    const step = Math.min(ctx.params.budgetStepMax, a.lostIsBudget / (1 - a.lostIsBudget));
    const newBudget = Math.max(k.dailyBudget + 1, Math.round(k.dailyBudget * (1 + step)));
    const extraCost = (newBudget - k.dailyBudget) * M;
    // plan check
    const y = addDays(ctx.snap.asOf, -1), runRate = ctx.aggClient(k.clientId, addDays(y, -6), y).cost / 7 * M;
    if (runRate + extraCost > g.monthlyBudget * 1.05) {
      out.refusals.push({ clientId: k.clientId, campaignId: k.id, check: 'budget_limited_winner', reasonKey: 'would_exceed_plan', facts: { runRate: r2(runRate), extra: r2(extraCost), plan: g.monthlyBudget } });
      continue;
    }
    const ci = poissonInterval(a.conversions, ctx.params.intervalLevel);
    const net = (conv: number, eff: number) => r2(extraCost * ((conv * vpc / a.cost) * eff - 1));
    const v = widen({ low: net(ci.low, ctx.params.marginalEffLow), mid: net(a.conversions, (ctx.params.marginalEffLow + ctx.params.marginalEffHigh) / 2), high: net(ci.high, ctx.params.marginalEffHigh) }, ctx.params.rangeWidth);
    const gateOk = net(ci.low, (ctx.params.marginalEffLow + ctx.params.marginalEffHigh) / 2) > 0;
    const goalNow = g.kind === 'cpa' ? a.cost / a.conversions : a.convValue / a.cost;
    const gi = cpaInterval(a.cost, a.conversions, ctx.params.intervalLevel);
    out.candidates.push({
      id: `budget_limited_winner:${k.id}`, kind: 'budget_limited_winner', cls: 'opportunity', clientId: k.clientId, campaignId: k.id, term: null,
      facts: { lost: r2(a.lostIsBudget), goalNow: r2(goalNow), cpaLow: r2(gi.low), cpaHigh: r2(gi.high), target: g.target, goalKind: g.kind, budgetNow: k.dailyBudget, budgetNew: newBudget, conversions: a.conversions, cost: r2(a.cost), extraCost: r2(extraCost) },
      evidence: [
        tr('lost_to_budget', a.lostIsBudget, 'share', 'daily rows, this campaign', from, to, 'mean(share of searches missed because the daily budget ran out)'),
        tr(g.kind === 'cpa' ? 'cost_per_conversion' : 'revenue_per_cost', goalNow, g.kind === 'cpa' ? 'eur' : 'ratio', 'daily rows, this campaign', from, to, g.kind === 'cpa' ? 'sum(cost) ÷ sum(conversions)' : 'sum(conversion value) ÷ sum(cost)'),
        tr('conversions', a.conversions, 'count', 'daily rows, this campaign', from, to, 'sum(conversions)'),
        tr('cost', a.cost, 'eur', 'daily rows, this campaign', from, to, 'sum(cost)'),
      ],
      strength: p < 0.001 ? 'strong' : 'moderate', pValue: p, action: { type: 'set_budget', campaignId: k.id, dailyBudget: newBudget },
      value: v, valueReasonKey: null, effortMin: 5, readOn: readOn(ctx, k.clientId), method: 'pre_post_with_control', restartsLearning: false, gateOk,
    });
  }
  return out;
}

/** Opportunity: a search term keeps costing money and has never led to a conversion. */
export function wastedSearchTerm(ctx: Ctx): CheckOut {
  const out: CheckOut = { candidates: [], refusals: [], tests: 0 };
  const byCamp = new Map<string, typeof ctx.snap.searchTerms>();
  for (const t of ctx.snap.searchTerms) { let a = byCamp.get(t.campaignId); if (!a) byCamp.set(t.campaignId, a = []); a.push(t); }
  for (const [campId, terms] of byCamp) {
    const clientId = terms[0]!.clientId; if (!ctx.sourceOk(clientId) || !ctx.goals.get(clientId)) continue;
    const clientTerms = ctx.snap.searchTerms.filter((t) => t.clientId === clientId);
    const cClicks = sum(clientTerms.map((t) => t.clicks)), cConv = sum(clientTerms.map((t) => t.conversions));
    if (cConv === 0) { continue; } // nothing to compare against (or tracking is down)
    const clientRate = cConv / cClicks;
    for (const t of terms) {
      if (t.conversions > 0 || t.clicks < 20) continue;
      const others = terms.filter((x) => x !== t), oClicks = sum(others.map((x) => x.clicks)), oConv = sum(others.map((x) => x.conversions));
      // rate of the rest of the campaign, shrunk toward the client's rate (strength = 200 clicks)
      const p0 = shrinkRate(oConv, oClicks, clientRate, 200);
      // Terms differ naturally. To call one wasted it must be clearly worse than HALF the usual rate,
      // not merely below average: p = chance of zero conversions if it converted at half the usual rate.
      const p = Math.pow(1 - p0 * ctx.params.termNullFactor, t.clicks); out.tests++;
      const days = dayDiff(t.to, t.from) + 1, costMonth = t.cost / days * M;
      const upper = wilson(0, t.clicks, ctx.params.intervalLevel).high;
      const all = ctx.agg(campId, t.from, t.to), vpc = ctx.valuePerConv(clientId, all);
      // money saved if the term is blocked, minus conversions it might still have brought (at most the usual rate)
      const lostAtWorst = Math.min(upper, p0) * t.clicks / days * M * vpc;
      const ck = poissonInterval(t.clicks, ctx.params.intervalLevel); // next month's clicks on the term are themselves uncertain
      const v = widen({ low: r2(costMonth * ck.low / t.clicks - lostAtWorst), mid: r2(costMonth - lostAtWorst / 2), high: r2(costMonth * ck.high / t.clicks) }, ctx.params.rangeWidth);
      out.candidates.push({
        id: `wasted_search_term:${campId}:${t.term}`, kind: 'wasted_search_term', cls: 'opportunity', clientId, campaignId: campId, term: t.term,
        facts: { term: t.term, clicks: t.clicks, cost: r2(t.cost), days, usualRate: r2(p0 * 100), expected: r2(p0 * t.clicks), expectedAtHalf: r2(p0 * ctx.params.termNullFactor * t.clicks), weakerPct: Math.round((1 - ctx.params.termNullFactor) * 100), costMonth: r2(costMonth) },
        evidence: [
          tr('term_clicks', t.clicks, 'count', 'search terms, this campaign', t.from, t.to, 'sum(clicks) for this search term'),
          tr('term_cost', t.cost, 'eur', 'search terms, this campaign', t.from, t.to, 'sum(cost) for this search term'),
          tr('term_conversions', 0, 'count', 'search terms, this campaign', t.from, t.to, 'sum(conversions) for this search term'),
          tr('usual_conversion_rate', p0, 'share', 'search terms, this campaign and client', t.from, t.to, '(conversions of other terms + client rate × 200) ÷ (clicks of other terms + 200)'),
        ],
        strength: p < 0.001 ? 'strong' : 'moderate', pValue: p, action: { type: 'add_negative', campaignId: campId, term: t.term },
        value: v, valueReasonKey: null, effortMin: 3, readOn: readOn(ctx, clientId), method: 'pre_post_with_control', restartsLearning: false, gateOk: v.low > 0, maxP: ctx.params.termMaxP,
      });
    }
  }
  return out;
}

/** Opportunity: a campaign costs clearly more per conversion than the goal allows. */
export function campaignOverTarget(ctx: Ctx): CheckOut {
  const out: CheckOut = { candidates: [], refusals: [], tests: 0 };
  for (const k of ctx.snap.campaigns) {
    const g = ctx.goals.get(k.clientId); if (!g || k.status !== 'enabled' || !ctx.sourceOk(k.clientId)) continue;
    const to = ctx.safeEnd(k.clientId); let from = addDays(to, -83), a = ctx.agg(k.id, from, to);
    if (a.days < 84) { from = addDays(to, -55); a = ctx.agg(k.id, from, to); }
    if (a.days < 56 || a.cost <= 0) continue;
    const vpc = ctx.valuePerConv(k.clientId, a.conversions > 0 ? a : ctx.aggClient(k.clientId, from, to));
    if (!(vpc > 0)) continue;
    const allowed = a.cost / (vpc * ctx.params.overTargetFactor); // conversions it should have produced, with tolerance
    const p = poissonTailLE(a.conversions, allowed); out.tests++;
    const point = a.cost / Math.max(a.conversions, 0.5) / vpc; // how many times over the allowed cost
    if (k.learning) { if (point > ctx.params.overTargetFactor) out.refusals.push({ clientId: k.clientId, campaignId: k.id, check: 'campaign_over_target', reasonKey: 'learning', facts: {} }); continue; }
    const spendDay = a.cost / a.days, newBudget = Math.max(1, Math.round(spendDay * 0.7)), saved = (spendDay - newBudget) * M;
    if (saved <= 0) continue;
    const ci = poissonInterval(a.conversions, ctx.params.intervalLevel), share = 1 - newBudget / spendDay;
    // A campaign picked for looking bad is partly unlucky: its true rate is nearer the client's usual
    // rate than what we observed (regression to the mean). Value the lost conversions at the shrunk rate.
    const cl = ctx.aggClient(k.clientId, from, to), clientRate = cl.clicks > 0 ? cl.conversions / cl.clicks : 0;
    const lift = a.clicks > 0 ? shrinkRate(a.conversions, a.clicks, clientRate, ctx.params.shrinkClicks) * a.clicks - a.conversions : 0;
    const net = (conv: number, part: number) => r2(saved - (conv + Math.max(0, lift) * part) / a.days * M * share * vpc);
    const v = widen({ low: net(ci.high, 1), mid: net(a.conversions, 0.5), high: net(ci.low, 0) }, ctx.params.rangeWidth);
    const gi = cpaInterval(a.cost, a.conversions, ctx.params.intervalLevel);
    const cand: Proposal = {
      id: `campaign_over_target:${k.id}`, kind: 'campaign_over_target', cls: 'opportunity', clientId: k.clientId, campaignId: k.id, term: null,
      facts: { goalKind: g.kind, target: g.target, cpa: a.conversions > 0 ? r2(a.cost / a.conversions) : 0, cpaLow: r2(gi.low), cpaHigh: Number.isFinite(gi.high) ? r2(gi.high) : 0,
        roas: a.cost > 0 ? r2(a.convValue / a.cost) : 0, conversions: a.conversions, cost: r2(a.cost), spendDay: r2(spendDay), budgetNow: k.dailyBudget, budgetNew: newBudget, shouldHave: r2(a.cost / vpc) },
      evidence: [
        tr('cost', a.cost, 'eur', 'daily rows, this campaign', from, to, 'sum(cost)'),
        tr('conversions', a.conversions, 'count', 'daily rows, this campaign', from, to, 'sum(conversions)'),
        tr('conversions_needed_at_goal', a.cost / vpc, 'count', 'daily rows, this campaign; media plan', from, to, 'sum(cost) ÷ value of one conversion at the goal'),
      ],
      strength: p < 0.001 ? 'strong' : 'moderate', pValue: p, action: { type: 'set_budget', campaignId: k.id, dailyBudget: newBudget },
      value: v, valueReasonKey: null, effortMin: 5, readOn: readOn(ctx, k.clientId), method: 'pre_post_with_control', restartsLearning: true, gateOk: v.low > 0,
    };
    out.candidates.push(cand);
    if (p >= ctx.params.maxP && point > ctx.params.overTargetFactor) {
      out.refusals.push({ clientId: k.clientId, campaignId: k.id, check: 'campaign_over_target', reasonKey: 'within_noise', facts: { conversions: a.conversions, shouldHave: r2(a.cost / vpc), days: a.days } });
    }
  }
  return out;
}

export const ALL_CHECKS = [trackingStopped, adsDisapproved, budgetOverpace, budgetLimitedWinner, wastedSearchTerm, campaignOverTarget];
