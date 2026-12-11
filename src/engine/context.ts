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
  agg(campaignId: string, from: string, to: string): Agg;
  aggClient(clientId: string, from: string, to: string): Agg;
  /** money a conversion is worth; break-even-at-target when the plan gives none */
  netValue(clientId: string, a: { cost: number; conversions: number; convValue: number }): number;
  valuePerConv(clientId: string, a: Agg): number;
  sourceOk(clientId: string): boolean;
}

export function buildContext(snap: Snapshot, goals: Goal[], params: Params): Ctx {
  const rowsByCampaign = new Map<string, DailyRow[]>();
  for (const r of snap.daily) { let a = rowsByCampaign.get(r.campaignId); if (!a) rowsByCampaign.set(r.campaignId, a = []); a.push(r); }
  const campaignsByClient = new Map<string, Campaign[]>();
  for (const c of snap.campaigns) { let a = campaignsByClient.get(c.clientId); if (!a) campaignsByClient.set(c.clientId, a = []); a.push(c); }
  const clients = new Map(snap.clients.map((c) => [c.id, c]));
  const goalMap = new Map(goals.map((g) => [g.clientId, g]));
  const agg = (campaignId: string, from: string, to: string): Agg => {
    const out: Agg = { cost: 0, clicks: 0, conversions: 0, convValue: 0, impressions: 0, days: 0, lostIsBudget: 0 };
    let lost = 0;
    for (const r of rowsByCampaign.get(campaignId) ?? []) if (r.date >= from && r.date <= to) {
      out.cost += r.cost; out.clicks += r.clicks; out.conversions += r.conversions; out.convValue += r.convValue; out.impressions += r.impressions; out.days++;
      lost += r.lostIsBudget ?? 0;
    }
    out.lostIsBudget = out.days ? lost / out.days : 0;
    return out;
  };
  const lagDays = (clientId: string) => clients.get(clientId)!.vertical === 'leadgen' ? params.lagDaysLeadgen : params.lagDaysEcommerce;
  const ctx: Ctx = {
    snap, params, goals: goalMap, rowsByCampaign, campaignsByClient,
    client: (id) => clients.get(id)!,
    lagDays,
    safeEnd: (clientId) => addDays(snap.asOf, -1 - lagDays(clientId)),
    agg,
    aggClient: (clientId, from, to) => {
      const parts = (campaignsByClient.get(clientId) ?? []).map((c) => agg(c.id, from, to));
      return { cost: sum(parts.map((p) => p.cost)), clicks: sum(parts.map((p) => p.clicks)), conversions: sum(parts.map((p) => p.conversions)),
        convValue: sum(parts.map((p) => p.convValue)), impressions: sum(parts.map((p) => p.impressions)), days: Math.max(0, ...parts.map((p) => p.days)), lostIsBudget: 0 };
    },
    netValue: (clientId, a) => {
      const g = goalMap.get(clientId); if (!g) return NaN;
      if (g.kind === 'cpa') return a.conversions * (g.valuePerConversion ?? g.target) - a.cost;
      return a.convValue * (g.marginRate ?? 1 / g.target) - a.cost;
    },
    valuePerConv: (clientId, a) => {
      const g = goalMap.get(clientId)!;
      if (g.kind === 'cpa') return g.valuePerConversion ?? g.target;
      return a.conversions > 0 ? (a.convValue / a.conversions) * (g.marginRate ?? 1 / g.target) : 0;
    },
    sourceOk: (clientId) => snap.sources.filter((s) => s.clientId === clientId && s.source === 'google_ads').every((s) => s.ok),
  };
  return ctx;
}
export function monthStart(date: string): string { return date.slice(0, 8) + '01'; }
export function monthEnd(date: string): string { return date.slice(0, 8) + String(daysInMonth(date)).padStart(2, '0'); }
