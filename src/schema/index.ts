/**
 * One schema per concept, shared by collector, engine, store and interface.
 * Everything that crosses a boundary is parsed with these.
 */
import { z } from 'zod';

export const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => { const t = new Date(d + 'T00:00:00Z'); return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d; }, 'not a calendar date');
const RESERVED = new Set(['constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty', 'isPrototypeOf', 'toLocaleString', 'propertyIsEnumerable']);
const Id = z.string().min(1).max(80).regex(/^[A-Za-z0-9][A-Za-z0-9_.-]*$/).refine((x) => !RESERVED.has(x) && !/^(AW|GTM|UA|G)-/i.test(x), 'reserved or identifier-like id');
/** External text is data: bounded length, kept verbatim, never interpreted. */
/** Characters that reorder or hide text on screen (bidi overrides, controls) are removed on entry. */
const INVISIBLE = /[\u0000-\u001F\u007F-\u009F\u00AD\u061C\u180E\u200B-\u200F\u2028-\u202F\u2060-\u206F\uFEFF\uFFF9-\uFFFB]|[\u{E0000}-\u{E007F}]|[\u0300-\u036F]{3,}/gu;
const SECRETS = /(?:AW-\d{6,}|G-[A-Z0-9]{8,}|GTM-[A-Z0-9]{4,}|UA-\d{4,}-\d+|ya29\.[\w.-]+|bearer\s+\S+|AIza[\w-]{20,}|GOCSPX-[\w-]+|1\/\/0[\w-]{10,}|\b\d{3}-\d{3}-\d{4}\b)/gi;
/**
 * Every outside string passes through here: normalised, invisible and direction-changing characters
 * removed first, then tracking IDs, tokens and account numbers replaced (repeated until stable), then
 * characters that could end a quotation or bracket in an instruction swapped for harmless look-alikes.
 */
export function cleanText(input: string): string {
  let s = input.normalize('NFKC').replace(INVISIBLE, '');
  s = s.replace(/(?:https?:\/\/|www\.)\S+/gi, '(link removed)'); // a name or reason never needs a link; a link in a forwarded message is a phishing risk
  for (let i = 0; i < 5; i++) { const next = s.replace(SECRETS, '[removed]'); if (next === s) break; s = next; }
  return s.replace(/["“”„«»]/g, '\u02BA').replace(/\[/g, '(').replace(/\]/g, ')').replace(/\s+/g, ' ').trim();
}
/** Search terms keep their words exactly (they are typed into Google Ads), minus anything that could break out of the brackets. */
const ExternalText = z.string().max(300).transform(cleanText);

export const Vertical = z.enum(['leadgen', 'ecommerce']);
export const Client = z.object({
  id: Id, name: ExternalText, vertical: Vertical, currency: z.literal('EUR'),
});
export const Goal = z.object({
  clientId: Id,
  kind: z.enum(['cpa', 'roas']),
  /** cpa: target cost per conversion in currency; roas: target revenue / cost. */
  target: z.number().positive(),
  monthlyBudget: z.number().positive(),
  /** Money a conversion is worth (leadgen) or share of revenue kept (ecommerce). Null = break-even-at-target assumption. */
  valuePerConversion: z.number().positive().nullable(),
  marginRate: z.number().positive().max(1).nullable(),
  status: z.enum(['confirmed', 'provisional']),
  source: ExternalText,
});
export const Campaign = z.object({
  id: Id, clientId: Id, name: ExternalText,
  channel: z.enum(['search', 'pmax']),
  status: z.enum(['enabled', 'paused']),
  dailyBudget: z.number().nonnegative(),
  bidStrategy: z.enum(['max_conversions', 'target_cpa', 'target_roas', 'manual_cpc']),
  learning: z.boolean(),
  /** what the campaign is for, from the media plan — never guessed from its name */
  role: z.enum(['brand', 'other', 'unknown']),
  /** target cost per result or target return set on the bid strategy; null when none */
  bidTarget: z.number().positive().nullable(),
});
export const DailyRow = z.object({
  date: IsoDate, clientId: Id, campaignId: Id,
  impressions: z.number().nonnegative(), clicks: z.number().nonnegative(),
  cost: z.number().nonnegative().max(1e9), conversions: z.number().nonnegative().max(1e9),
  convValue: z.number().nonnegative().max(1e12),
  lostIsBudget: z.number().min(0).max(1).nullable(),
});
export const SearchTermRow = z.object({
  clientId: Id, campaignId: Id, term: ExternalText, from: IsoDate, to: IsoDate,
  clicks: z.number().nonnegative(), cost: z.number().nonnegative(), conversions: z.number().nonnegative(),
});
export const ConversionAction = z.object({
  id: Id, clientId: Id, name: ExternalText,
  status: z.enum(['enabled', 'removed', 'hidden']), primary: z.boolean(),
});
export const Ad = z.object({
  id: Id, clientId: Id, campaignId: Id,
  approval: z.enum(['approved', 'disapproved']), topic: ExternalText.nullable(),
});
export const ChangeEvent = z.object({
  date: IsoDate, clientId: Id, campaignId: Id.nullable(),
  resource: z.enum(['campaign_budget', 'negative_keyword', 'conversion_action', 'ad', 'campaign_status', 'bid_target']),
  oldValue: ExternalText, newValue: ExternalText,
});
export const Ga4Daily = z.object({ date: IsoDate, clientId: Id, sessions: z.number().nonnegative(), keyEvents: z.number().nonnegative() });
export const SourceStatus = z.object({
  source: z.enum(['google_ads', 'ga4']), clientId: Id, ok: z.boolean(), fetchedAt: z.string().max(40).regex(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z?$/), note: ExternalText,
});
export const Snapshot = z.object({
  schemaVersion: z.literal(1),
  asOf: IsoDate,
  collector: z.object({ name: z.string().max(40).regex(/^[a-z0-9_-]+$/), version: z.string().max(20).regex(/^[A-Za-z0-9._-]+$/) }),
  clients: z.array(Client), campaigns: z.array(Campaign), daily: z.array(DailyRow),
  searchTerms: z.array(SearchTermRow), conversionActions: z.array(ConversionAction),
  ads: z.array(Ad), changes: z.array(ChangeEvent), ga4Daily: z.array(Ga4Daily),
  sources: z.array(SourceStatus),
}).superRefine((s, ctx) => {
  // ids must be unique and every reference must resolve: a row can never be attributed to another client
  const clients = new Set<string>(), camps = new Map<string, string>();
  for (const c of s.clients) { if (clients.has(c.id)) ctx.addIssue({ code: 'custom', message: `duplicate client id ${c.id}` }); clients.add(c.id); }
  for (const k of s.campaigns) {
    if (camps.has(k.id) || clients.has(k.id)) ctx.addIssue({ code: 'custom', message: `duplicate id ${k.id}` });
    if (!clients.has(k.clientId)) ctx.addIssue({ code: 'custom', message: `campaign ${k.id} has no client` });
    camps.set(k.id, k.clientId);
  }
  for (const r of s.daily) if (camps.get(r.campaignId) !== r.clientId) { ctx.addIssue({ code: 'custom', message: `daily row for ${r.campaignId} does not match its client` }); break; }
  for (const r of s.searchTerms) if (camps.get(r.campaignId) !== r.clientId) { ctx.addIssue({ code: 'custom', message: `search term row does not match its client` }); break; }
});

export type Vertical = z.infer<typeof Vertical>;
export type Client = z.infer<typeof Client>;
export type Goal = z.infer<typeof Goal>;
export type Campaign = z.infer<typeof Campaign>;
export type DailyRow = z.infer<typeof DailyRow>;
export type SearchTermRow = z.infer<typeof SearchTermRow>;
export type ConversionAction = z.infer<typeof ConversionAction>;
export type Ad = z.infer<typeof Ad>;
export type ChangeEvent = z.infer<typeof ChangeEvent>;
export type Ga4Daily = z.infer<typeof Ga4Daily>;
export type SourceStatus = z.infer<typeof SourceStatus>;
export type Snapshot = z.infer<typeof Snapshot>;

/**
 * The only way data enters the system. Read-only by construction: the interface has no
 * method that could change an account, so no implementation can be asked to.
 */
export interface Collector {
  readonly name: string;
  readonly version: string;
  fetchSnapshot(asOf: string): Promise<Snapshot>;
}

// ---------- dates ----------
export function addDays(date: string, n: number): string {
  const d = new Date(date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function dayDiff(a: string, b: string): number {
  return Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 86400000);
}
export function weekday(date: string): number { return new Date(date + 'T00:00:00Z').getUTCDay(); }
export function daysInMonth(date: string): number {
  const [y, m] = date.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
