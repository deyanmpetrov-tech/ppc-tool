import { addDays, daysInMonth, type Snapshot, type Goal, type Client, type Campaign, type DailyRow } from '../schema/index';
import type { Params } from './params';
import { sum } from '../stats/core';

export interface Agg { cost: number; clicks: number; conversions: number; convValue: number; impressions: number; days: number; lostIsBudget: number }
export interface Ctx {
  snap: Snapshot; params: Params; goals: Map<string, Goal>;
  rowsByCampaign: Map<string, DailyRow[]>;
  campaignsByClient: Map<string, Campaign[]>;
  client(id: string): Client;
  lagDays(clientId: string): number;
  /** last date (inclusive) whose conversions are considered complete enough */
  safeEnd(clientId: string): string;
  /** sums over a period; days when results were not counted are left out unless raw is true */
  agg(campaignId: string, from: string, to: string, raw?: boolean): Agg;
  aggClient(clientId: string, from: string, to: string, raw?: boolean): Agg;
  masked(clientId: string, date: string): boolean;
  /** money a conversion is worth; break-even-at-target when the plan gives none */
  netValue(clientId: string, a: { cost: number; conversions: number; convValue: number }): number;
  valuePerConv(clientId: string, a: Agg): number;
  sourceOk(clientId: string): boolean;
  /** campaigns whose budget was raised on the desk's own approved proposal */
  ownRaises: ReadonlySet<string>;
}

/** Date ranges per client during which results were not being counted; performance is not judged on those days. */
export type Masks = Record<string, [string, string][]>;

export function buildContext(snap: Snapshot, goals: Goal[], params: Params, masks: Masks = {}, ownRaises: ReadonlySet<string> = new Set()): Ctx {
  const rowsByCampaign = new Map<string, DailyRow[]>();
  for (const r of snap.daily) { let a = rowsByCampaign.get(r.campaignId); if (!a) rowsByCampaign.set(r.campaignId, a = []); a.push(r); }
  const campaignsByClient = new Map<string, Campaign[]>();
  for (const c of snap.campaigns) { let a = campaignsByClient.get(c.clientId); if (!a) campaignsByClient.set(c.clientId, a = []); a.push(c); }
  const clients = new Map(snap.clients.map((c) => [c.id, c]));
  const goalMap = new Map(goals.map((g) => [g.clientId, g]));
  const masked = (clientId: string, date: string) => (Object.hasOwn(masks, clientId) ? masks[clientId]! : []).some(([a, b]) => date >= a && date <= b);
  const agg = (campaignId: string, from: string, to: string, raw = false): Agg => {
    const out: Agg = { cost: 0, clicks: 0, conversions: 0, convValue: 0, impressions: 0, days: 0, lostIsBudget: 0 };
    let lost = 0;
    for (const r of rowsByCampaign.get(campaignId) ?? []) if (r.date >= from && r.date <= to && (raw || !masked(r.clientId, r.date))) {
      out.cost += r.cost; out.clicks += r.clicks; out.conversions += r.conversions; out.convValue += r.convValue; out.impressions += r.impressions; out.days++;
      lost += r.lostIsBudget ?? 0;
    }
    out.lostIsBudget = out.days ? lost / out.days : 0;
    return out;
  };
  const lagDays = (clientId: string) => clients.get(clientId)!.vertical === 'leadgen' ? params.lagDaysLeadgen : params.lagDaysEcommerce;
  const aovCache = new Map<string, number>();
  const ctx: Ctx = {
    snap, params, goals: goalMap, rowsByCampaign, campaignsByClient, ownRaises,
    client: (id) => clients.get(id)!,
    lagDays,
    safeEnd: (clientId) => addDays(snap.asOf, -1 - lagDays(clientId)),
    agg,
    masked,
    aggClient: (clientId, from, to, raw = false) => {
      const parts = (campaignsByClient.get(clientId) ?? []).map((c) => agg(c.id, from, to, raw));
      return { cost: sum(parts.map((p) => p.cost)), clicks: sum(parts.map((p) => p.clicks)), conversions: sum(parts.map((p) => p.conversions)),
        convValue: sum(parts.map((p) => p.convValue)), impressions: sum(parts.map((p) => p.impressions)), days: Math.max(0, ...parts.map((p) => p.days)), lostIsBudget: 0 };
    },
    netValue: (clientId, a) => a.conversions * ctx.valuePerConv(clientId, a as Agg) - a.cost,
    valuePerConv: (clientId) => {
      const g = goalMap.get(clientId); if (!g) return 0;
      if (g.kind === 'cpa') return g.valuePerConversion ?? g.target;
      // Shops: one order's value is taken from ALL the client's orders over 12 weeks, never from a
      // single campaign's few orders (order values vary a lot). Fewer than 10 orders: unknown.
      const cached = aovCache.get(clientId); if (cached !== undefined) return cached;
      const to = addDays(snap.asOf, -1 - lagDays(clientId)), all = ctx.aggClient(clientId, addDays(to, -83), to);
      const v = all.conversions >= 10 ? (all.convValue / all.conversions) * (g.marginRate ?? 1 / g.target) : 0;
      aovCache.set(clientId, v); return v;
    },
    sourceOk: (clientId) => snap.sources.filter((s) => s.clientId === clientId && s.source === 'google_ads').every((s) => s.ok),
  };
  return ctx;
}
export function monthStart(date: string): string { return date.slice(0, 8) + '01'; }
export function monthEnd(date: string): string { return date.slice(0, 8) + String(daysInMonth(date)).padStart(2, '0'); }
