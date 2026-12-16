/**
 * Planning: where goals come from and where the month is heading.
 *  - parsePlan: reads a media plan table (one row per client). Cells are data: nothing is evaluated.
 *  - provisionalGoal: with no plan, suggests what the account achieved over the last 12 weeks,
 *    labelled provisional, or says there is not enough data.
 *  - forecastMonth: month-end spend and results as ranges, never as single promises.
 * Every number carries the rows, period and formula it came from.
 */
import { Goal, addDays, dayDiff, daysInMonth, type Snapshot } from '../schema/index';
import { buildContext, monthStart, monthEnd, type Ctx } from './context';
import type { Params } from './params';
import type { Trace } from './types';
import { normalQuantile, sum, mean } from '../stats/core';

const M = 30.4;
const r2 = (x: number) => Math.round(x * 100) / 100;
const tr = (metric: string, value: number | string, unit: Trace['unit'], query: string, from: string, to: string, formula: string): Trace => ({ metric, value: typeof value === 'number' ? r2(value) : value, unit, query, from, to, formula });

// ---------- media plan file ----------
export interface PlanError { line: number; message: string }
const COLUMNS = ['client_id', 'goal', 'target', 'monthly_budget', 'value_per_result', 'margin'] as const;
const REQUIRED = COLUMNS.slice(0, 4);

function splitRow(line: string, sep: string): string[] | null {
  const out: string[] = []; let cur = '', quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (quoted) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else quoted = false; } else cur += ch; }
    else if (ch === '"' && cur === '') quoted = true;
    else if (ch === sep) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  if (quoted) return null;
  out.push(cur); return out.map((c) => c.trim());
}
/** A plain amount: digits, optional spaces between thousands, at most two decimals after a point or comma. Nothing else. */
function amount(cell: string): number | null {
  const s = cell.replace(/[   ]/g, '');
  if (!/^\d{1,9}([.,]\d{1,2})?$/.test(s)) return null;
  return Number(s.replace(',', '.'));
}
export function parsePlan(text: string): { goals: Goal[]; errors: PlanError[] } {
  if (text.length > 65_536) throw new Error('media plan file is too large (limit 64 KB)');
  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  const goals: Goal[] = [], errors: PlanError[] = [], seen = new Set<string>();
  const head = lines[0] ?? '', sep = head.includes(';') ? ';' : head.includes('\t') ? '\t' : ',';
  const cols = (splitRow(head, sep) ?? []).map((c) => c.toLowerCase());
  const missing = REQUIRED.filter((c) => !cols.includes(c));
  if (missing.length) return { goals, errors: [{ line: 1, message: `missing column: ${missing.join(', ')}` }] };
  if (lines.length > 501) throw new Error('media plan file is too large (limit 500 rows)');
  for (let i = 1; i < lines.length; i++) {
    const raw = lines[i]!; if (raw.trim() === '') continue;
    const cells = splitRow(raw, sep), fail = (message: string) => { errors.push({ line: i + 1, message }); };
    if (!cells || cells.length < REQUIRED.length || cells.length > cols.length) { fail('wrong number of cells'); continue; }
    const cell = (name: string) => cells[cols.indexOf(name)] ?? '';
    const kind = cell('goal').toLowerCase(), target = amount(cell('target')), budget = amount(cell('monthly_budget'));
    const value = cell('value_per_result') === '' ? null : amount(cell('value_per_result')), margin = cell('margin') === '' ? null : amount(cell('margin'));
    if (target === null || budget === null) { fail('target and monthly_budget must be plain amounts such as 25.50'); continue; }
    if (target > 1e5 || budget > 1e7 || (value !== null && value > 1e6) || (margin !== null && margin > 1)) { fail('an amount is larger than any goal the desk accepts'); continue; }
    if ((cell('value_per_result') !== '' && value === null) || (cell('margin') !== '' && margin === null)) { fail('value_per_result and margin must be plain amounts or empty'); continue; }
    const g = Goal.safeParse({ clientId: cell('client_id'), kind, target, monthlyBudget: budget, valuePerConversion: value, marginRate: margin, status: 'confirmed', source: 'media plan file' });
    if (!g.success) { fail(g.error.issues[0]?.path.join('.') === 'clientId' ? 'client_id is not a valid account id' : `not a valid goal (${g.error.issues[0]?.path.join('.') ?? 'row'})`); continue; }
    if (cell('client_id') !== g.data.clientId) { fail('client_id is not a valid account id'); continue; }
    if (seen.has(g.data.clientId)) { fail('this client already has a row above'); continue; }
    seen.add(g.data.clientId); goals.push(g.data);
  }
  return { goals, errors };
}

// ---------- provisional goal ----------
export interface Suggestion { goal: Goal | null; reason: 'too_few_conversions' | null; have?: number; need?: number; evidence: Trace[] }
export function provisionalGoal(snap: Snapshot, clientId: string, params: Params): Suggestion {
  const ctx = buildContext(snap, [], params), c = ctx.client(clientId);
  const to = ctx.safeEnd(clientId), from = addDays(to, -83), a = ctx.aggClient(clientId, from, to);
  const y = addDays(snap.asOf, -1), recent = ctx.aggClient(clientId, addDays(y, -27), y, true);
  const need = params.minConvCompare;
  const evidence = [tr('cost', a.cost, 'eur', 'daily rows, all campaigns', from, to, 'sum(cost)'), tr('conversions', a.conversions, 'count', 'daily rows, all campaigns', from, to, 'sum(conversions)')];
  if (a.conversions < need || a.cost <= 0 || !ctx.sourceOk(clientId)) return { goal: null, reason: 'too_few_conversions', have: a.conversions, need, evidence };
  // a ratio that rounds to 0 is no target (round 44: a real shop with a few cents of value in 12 weeks); such a shop is judged by cost per result
  const kind = c.vertical === 'ecommerce' && r2(a.convValue / a.cost) > 0 ? 'roas' as const : 'cpa' as const;
  const target = r2(kind === 'cpa' ? a.cost / a.conversions : a.convValue / a.cost);
  const monthlyBudget = Math.max(1, Math.round(recent.days ? recent.cost / recent.days * M : a.cost / a.days * M));
  if (kind === 'roas') evidence.push(tr('conversion_value', a.convValue, 'eur', 'daily rows, all campaigns', from, to, 'sum(conversion value)'));
  evidence.push(tr('suggested_target', target, kind === 'cpa' ? 'eur' : 'ratio', 'daily rows, all campaigns', from, to, kind === 'cpa' ? 'sum(cost) ÷ sum(conversions)' : 'sum(conversion value) ÷ sum(cost)'),
    tr('suggested_monthly_budget', monthlyBudget, 'eur', 'daily rows, all campaigns', addDays(y, -27), y, 'sum(cost) ÷ days × 30.4'));
  return { goal: { clientId, kind, target, monthlyBudget, valuePerConversion: null, marginRate: null, status: 'provisional', source: 'suggested by the desk from the last 12 weeks' }, reason: null, evidence };
}

// ---------- month forecast ----------
export interface Range { low: number; mid: number; high: number }
export interface Forecast {
  clientId: string; daysLeft: number; spendSoFar: number; resultsSoFar: number; spend: Range; results: Range;
  plan: number | null; perDayNow: number; perDayToEndOnPlan: number | null; evidence: Trace[];
}
export function forecastMonth(ctx: Ctx, clientId: string): Forecast {
  const asOf = ctx.snap.asOf, y = addDays(asOf, -1), first = asOf.slice(8) === '01', start = monthStart(asOf), end = monthEnd(asOf);
  const daysLeft = daysInMonth(asOf) - Number(asOf.slice(8)) + 1, z = normalQuantile(0.5 + ctx.params.intervalLevel / 2);
  const mtd = first ? { cost: 0, conversions: 0 } : ctx.aggClient(clientId, start, y, true);
  const week = ctx.aggClient(clientId, addDays(y, -6), y, true), perDay = week.days ? week.cost / week.days : 0;
  // how much whole weeks of spend have differed from each other lately
  const weeks: number[] = [];
  for (let w = 0; w < 8; w++) { const a = ctx.aggClient(clientId, addDays(y, -6 - 7 * w), addDays(y, -7 * w), true); if (a.days === 7) weeks.push(a.cost); }
  const mW = mean(weeks), sdW = weeks.length >= 3 ? Math.max(Math.sqrt(sum(weeks.map((x) => (x - mW) ** 2)) / (weeks.length - 1)), 0.08 * mW) : 0.3 * perDay * 7;
  const k = daysLeft / 7, sdSpend = Math.sqrt(sdW * sdW * k + (sdW * k) ** 2); // week-to-week swings + not knowing the true pace from one week
  const spendMid = mtd.cost + perDay * daysLeft;
  const spend = { low: Math.max(mtd.cost, Math.round(spendMid - z * sdSpend)), mid: Math.round(spendMid), high: Math.round(spendMid + z * sdSpend) };
  // results: days whose late results have arrived are counted as they are; the rest of the month is predicted from the last 4 weeks' pace
  const safe = ctx.safeEnd(clientId), rf = addDays(safe, -27), rate = ctx.aggClient(clientId, rf, safe);
  const known = dayDiff(safe, start) >= 0 ? ctx.aggClient(clientId, start, safe, true).conversions : 0;
  const openFrom = dayDiff(safe, start) >= 0 ? addDays(safe, 1) : start, r = dayDiff(end, openFrom) + 1;
  const m = rate.days ? rate.conversions * r / rate.days : 0, cv = ctx.params.minWeeklyCv;
  // the pace itself drifts from month to month (seasons, promotions, regimes): how much did the daily rate of the last
  // three 4-week blocks differ? That uncertainty applies to every remaining day, so it is not averaged away.
  const blocks: number[] = [];
  for (let k = 0; k < 3; k++) { const b = ctx.aggClient(clientId, addDays(safe, -27 - 28 * k), addDays(safe, -28 * k)); if (b.days >= 20) blocks.push(b.conversions / b.days); }
  const bMean = blocks.length ? blocks.reduce((x, y) => x + y, 0) / blocks.length : 0;
  const sdLevel = blocks.length >= 2 ? Math.sqrt(blocks.reduce((x, y) => x + (y - bMean) ** 2, 0) / (blocks.length - 1)) * r : 0;
  const sdRes = Math.sqrt(m * (1 + r / Math.max(1, rate.days)) + (cv * m) ** 2 * Math.min(1, 7 / Math.max(1, r)) + (cv * m / 2) ** 2 + sdLevel ** 2);
  const counted = Math.floor(mtd.conversions); // what is already counted this month is a floor: results do not un-happen
  const results = { low: Math.max(counted, Math.floor(known + m - z * sdRes)), mid: Math.max(counted, Math.round(known + m)), high: Math.max(counted, Math.ceil(known + m + z * sdRes)) };
  const plan = ctx.goals.get(clientId)?.monthlyBudget ?? null;
  return {
    clientId, daysLeft, spendSoFar: Math.round(mtd.cost), resultsSoFar: Math.round(mtd.conversions), spend, results, plan, perDayNow: r2(perDay),
    perDayToEndOnPlan: plan === null ? null : r2(Math.max(0, plan - mtd.cost) / daysLeft),
    evidence: [
      tr('month_spend_so_far', mtd.cost, 'eur', 'daily rows, all campaigns', start, first ? start : y, 'sum(cost)'),
      tr('spend_per_day_now', perDay, 'eur', 'daily rows, all campaigns', addDays(y, -6), y, 'sum(cost) ÷ days'),
      tr('month_projected_spend', spendMid, 'eur', 'daily rows, all campaigns', start, y, 'spend so far + spend per day × days left; range from how much the last 8 weeks differed'),
      tr('results_pace', rate.days ? rate.conversions / rate.days : 0, 'count', 'daily rows, all campaigns', rf, safe, 'sum(conversions) ÷ days, days with late results still arriving left out'),
      tr('month_projected_results', known + m, 'count', 'daily rows, all campaigns', start, safe, 'results already complete + pace × remaining days; range allows for chance and week-to-week swings'),
    ],
  };
}
