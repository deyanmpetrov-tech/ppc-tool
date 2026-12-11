/**
 * One schema per concept, shared by collector, engine, store and interface.
 * Everything that crosses a boundary is parsed with these.
 */
import { z } from 'zod';

export const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => { const t = new Date(d + 'T00:00:00Z'); return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d; }, 'not a calendar date');
const RESERVED = new Set(['constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty', 'isPrototypeOf', 'toLocaleString', 'propertyIsEnumerable']);
const Id = z.string().min(1).max(80).regex(/^[A-Za-z0-9][A-Za-z0-9_.-]*$/).refine((x) => !RESERVED.has(x) && !/^(AW|GTM|UA|G|DC)-/i.test(x) && !/^ya29\.|^eyJ|^\d{3}-\d{3}-\d{4}$|^\d{10}$/.test(x), 'reserved or identifier-like id');
/** External text is data: bounded length, kept verbatim, never interpreted. */
/** Characters that reorder or hide text on screen (bidi overrides, controls) are removed on entry. */
const INVISIBLE = /[\u0000-\u001F\u007F-\u009F\u00AD\u061C\u180E\u200B-\u200F\u2028-\u202F\u2060-\u206F\uFEFF\uFFF9-\uFFFB]|[\u{E0000}-\u{E007F}]|[\u0300-\u036F]{3,}/gu;
const SECRETS = /(?<![A-Za-z0-9])(?:AW[- ]?\d{6,}|G-[A-Z0-9]{8,}|GTM-[A-Z0-9]{4,}|UA-\d{4,}-\d+|DC-\d{6,}|ya29\.[\w.-]+|bearer\s+[A-Za-z0-9._~+/-]{16,}|AIza[\w-]{20,}|GOCSPX-[\w-]+|1\/\/0[\w-]{10,}|eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]+|\d{3}-\d{3}-\d{4})(?![A-Za-z0-9])/gi;
const QUOTES = /["'`\u00AB\u00BB\u2018\u2019\u201A\u201B\u201C\u201D\u201E\u201F\u2032\u2033\u2035\u2036\u2039\u203A\u275B\u275C\u275D\u275E\u276E\u276F\u301D\u301E\u301F\uFF02\uFF07\u05F3\u05F4\u02BA\u02B9\u02DD\u300C\u300D\u300E\u300F]/g;
const BRACKETS_OPEN = /[\[\u27E6\u3014\u2772\u2045\uFF3B\u3010]/g, BRACKETS_CLOSE = /[\]\u27E7\u3015\u2773\u2046\uFF3D\u3011]/g;
const FILLERS = /[\u3164\u115F\u1160\u2800\uFE00-\uFE0F\u0488\u0489\u20DD-\u20E4]/g;
/** Neutralise anything that could end a quotation or a bracket inside an instruction, in any script: removed, not replaced by a look-alike. */
function unquote(s: string): string { return s.replace(QUOTES, '').replace(BRACKETS_OPEN, '(').replace(BRACKETS_CLOSE, ')').replace(/\s+/g, ' ').trim(); }
/**
 * Names, reasons and notes from outside: normalised, invisible and direction-changing characters removed first,
 * then links, tracking IDs, tokens and account numbers replaced (until stable), then quotes and brackets neutralised.
 */
export function cleanText(input: string): string {
  let s = input.normalize('NFKC').replace(INVISIBLE, '').replace(FILLERS, '');
  s = s.replace(/(?:[a-z][a-z0-9+.-]*:\/\/|mailto:|www\.)\S+/gi, '(link removed)');
  for (let i = 0; i < 5; i++) { const next = s.replace(SECRETS, '(removed)'); if (next === s) break; s = next; }
  return unquote(s);
}
/**
 * Search terms are different: the user types them into Google Ads, so their words must stay exactly as searched.
 * Only invisible characters, quotes and brackets are neutralised; nothing is ever replaced by a placeholder.
 */
export function cleanTerm(input: string): string { return unquote(input.normalize('NFKC').replace(INVISIBLE, '').replace(FILLERS, '')); }
const ExternalText = z.string().max(300).transform(cleanText).refine((x) => x.length > 0 || true);
const TermText = z.string().min(1).max(300).transform(cleanTerm).refine((x) => x.length > 0, 'empty search term');

export const Vertical = z.enum(['leadgen', 'ecommerce']);
export const Client = z.object({
  id: Id, name: ExternalText, vertical: Vertical, currency: z.literal('EUR'),
  /** words that make a search a search for this client by name (from the plan). Such searches are never proposed for blocking. */
  brandTerms: z.array(TermText).max(20).default([]),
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
  clientId: Id, campaignId: Id, term: TermText, from: IsoDate, to: IsoDate,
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
  collector: z.object({ name: z.enum(['simulator', 'google_ads_ga4']), version: z.string().max(12).regex(/^\d+(\.\d+){0,2}$/) }),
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
