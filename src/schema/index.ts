/**
 * One schema per concept, shared by collector, engine, store and interface.
 * Everything that crosses a boundary is parsed with these.
 */
import { z } from 'zod';

export const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => { const t = new Date(d + 'T00:00:00Z'); return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d; }, 'not a calendar date');
const RESERVED = new Set(['constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty', 'isPrototypeOf', 'toLocaleString', 'propertyIsEnumerable']);
/**
 * Text from outside is data. It is reduced to an ALLOW-LIST of characters, never filtered by a list of bad ones:
 * letters of the Latin, Cyrillic and Greek scripts, digits, spaces and a few plain punctuation marks.
 * Everything else — every kind of quotation mark, bracket, symbol, combining mark, invisible or direction-changing
 * character, in any script — is removed, so a name can never close a quotation or a bracket inside an instruction.
 * Brackets of every kind are removed too (round ones included), because the desk itself wraps names in brackets.
 * Only ASCII digits are kept, so every digit can be checked for account numbers.
 * Known limit, recorded: names in other scripts lose those characters.
 */
const KEEP = /[^\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}0-9 .,\-–—/&+%:;!?#@*=€$£_|]/gu, MODIFIERS = /[\p{Lm}\p{Sk}\p{M}]/gu;
function allow(input: string, gap = ' '): string {
  // a removed character leaves a space, never nothing: deleting it could join the parts of an identifier
  // ("G‐ABCDE12345" must not become "GABCDE12345", which no separator-based pattern would see)
  return input.normalize('NFKC').replace(/[\u0000-\u001F\u007F-\u009F\u2028\u2029\u00A0\u202F\u3000]/g, ' ').replace(MODIFIERS, '').replace(KEEP, gap).replace(/\s+/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim(); // no space before punctuation: never joins letters or digits
}
/** Letters of other scripts that look like Latin ones, folded only for DETECTING identifiers (the text itself is not changed). */
const FOLD: Record<string, string> = { 'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H', 'О': 'O', 'Р': 'P', 'С': 'C', 'Т': 'T', 'Х': 'X', 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'Ѕ': 'S', 'Ј': 'J', 'і': 'i', 'ј': 'j', 'ѕ': 's', 'Α': 'A', 'Β': 'B', 'Ε': 'E', 'Η': 'H', 'Ι': 'I', 'Κ': 'K', 'Μ': 'M', 'Ν': 'N', 'Ο': 'O', 'Ρ': 'P', 'Τ': 'T', 'Χ': 'X', 'ο': 'o', '–': '-', '—': '-' };
const fold = (s: string) => s.replace(/[^\u0000-\u007F]/g, (ch) => FOLD[ch] ?? ch);
/** Tracking IDs, tokens, client ids and account numbers. Deliberately broad: a name that loses a few characters is harmless, a displayed ID is not. */
/** any short run of separators: dashes, slashes, spaces, brackets, commas … between the parts of an identifier */
const SEP = '[^A-Za-z0-9]{0,3}', SEP1 = '[^A-Za-z0-9]{1,3}';
const SECRETS = new RegExp([
  `AW[^A-Za-z0-9]*\\d(?:${SEP}\\d){5,}(?:/[\\w-]+)?`, `GTM${SEP}[A-Z0-9]{5,}`, `UA${SEP}\\d{4,}(?:${SEP}\\d+)?`, `DC${SEP}\\d{6,}`,
  `G[-_:/](?=[A-Z0-9]*\\d)[A-Z0-9]{6,}`, `(?<![A-Za-z0-9])G[-_:/][A-Z0-9]{10}(?![A-Za-z0-9])`, `(?<![A-Za-z0-9])G${SEP1}(?=[A-Z0-9]*\\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{8,}`,
  // a GA4 id written with no separator at all: G and ten letters or digits, at least one a digit
  '(?<![A-Za-z0-9])G(?=[A-Z0-9]*\\d)[A-Z0-9]{10}(?![A-Za-z0-9])',
  `GT${SEP}[A-Z0-9]{6,}`, `MC${SEP}\\d{6,}`, `ya29${SEP}[\\w.-]{8,}`, `(?<![A-Za-z])bearer${SEP1}[A-Za-z0-9._~+/-]{16,}`, 'AIza[\\w-]{20,}', 'GOCSPX-[\\w-]+', '1//0[\\w-]{10,}', 'eyJ[\\w-]{10,}\\.[\\w-]{10,}(?:\\.[\\w-]+)?',
  '\\d+-[a-z0-9]+\\.apps\\.googleusercontent\\.com',
  // ten digits in a row, with or without separators between them: an account or customer number
  `(?<!\\d)\\d(?:[^A-Za-z0-9]*\\d){9}`,
  // any long run of letters AND digits: a developer token, key or client secret
  '(?=[A-Za-z0-9_-]*\\d)(?=[A-Za-z0-9_-]*[A-Za-z])[A-Za-z0-9_-]{20,}',
].join('|'), 'gi');
const LINKS = /(?:[a-z][a-z0-9+.-]*:\/\/|mailto:|www\.|\b(?:javascript|data|vbscript):)\S+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}\/\S*/gi;
/** True when the text contains something shaped like a tracking ID, token or account number (after folding look-alike letters). */
export function looksSecret(s: string): boolean { SECRETS.lastIndex = 0; return SECRETS.test(fold(s)); }
function scrub(s: string): string {
  for (let i = 0; i < 6; i++) {
    const shadow = fold(s); let out = '', at = 0, hit = false; // match on the folded copy, cut the same span from the original
    for (const m of shadow.matchAll(new RegExp(`${LINKS.source}|${SECRETS.source}`, 'gi'))) { out += s.slice(at, m.index) + (/^(?:[a-z][a-z0-9+.-]*:\/\/|mailto:|www\.)|\//i.test(m[0]) && !looksSecret(m[0]) ? '–link removed–' : '–removed–'); at = m.index + m[0].length; hit = true; }
    if (!hit) return s;
    s = (out + s.slice(at)).replace(/\s+/g, ' ').trim();
  }
  return '–removed–'; // never stabilised: show nothing rather than something unchecked
}
/** Names, reasons and notes from outside: reduced to the allowed characters FIRST, then links and identifiers are replaced until nothing is left to replace. */
export function cleanText(input: string): string {
  // digits of other scripts are not dropped silently: the reader is told something was taken out
  const marked = input.normalize('NFKC').replace(/(?:(?![0-9])\p{Nd})+/gu, ' –removed– ');
  let out = scrub(allow(marked));
  // fail closed: every identifier the same text holds with the removed characters simply deleted must be gone
  // from the output too — compared by its letters and digits, never by counting markers
  const core = (x: string) => fold(x).replace(/–(?:link )?removed–/g, '|').replace(/[^A-Za-z0-9|]/g, '').toLowerCase();
  const outCore = core(out), joined = fold(allow(marked, ''));
  for (const m of joined.matchAll(new RegExp(`${LINKS.source}|${SECRETS.source}`, 'gi'))) {
    const c = core(m[0]); if (c.length >= 4 && outCore.includes(c)) return '–removed–';
  }
  // one marker for a run of removed parts
  out = out.replace(/–removed–(?:[\s–-]*–removed–)+/g, '–removed–').replace(/–removed–[–-]+/g, '–removed–');
  return out;
}
/**
 * Search terms are typed back into Google Ads, so they are never rewritten with placeholders. A term is kept only if it
 * survives unchanged (apart from spacing and letter-compatibility forms) and holds nothing shaped like an identifier;
 * otherwise it becomes empty and its row is left out, because it could neither be shown safely nor typed exactly.
 */
export function cleanTerm(input: string): string {
  const plain = input.normalize('NFKC').replace(/\s+/g, ' ').trim(), kept = allow(input);
  return kept === plain && !looksSecret(kept) && !LINKS.test(kept) ? (LINKS.lastIndex = 0, kept) : (LINKS.lastIndex = 0, '');
}
const Id = z.string().min(1).max(80).regex(/^[A-Za-z0-9][A-Za-z0-9_.-]*$/).refine((x) => !RESERVED.has(x) && !looksSecret(x) && !/^\d{10}$/.test(x), 'reserved or identifier-like id');
const ExternalText = z.string().max(300).transform(cleanText).refine((x) => x.length > 0 || true);
const TermText = z.string().min(1).max(300).transform(cleanTerm); // '' = cannot be shown safely or typed exactly; such rows are left out of the snapshot

export const Vertical = z.enum(['leadgen', 'ecommerce']);
export const Client = z.object({
  id: Id, name: ExternalText, vertical: Vertical, currency: z.literal('EUR'),
  /** words that make a search a search for this client by name (from the plan). Such searches are never proposed for blocking. */
  brandTerms: z.array(z.string().max(60).transform(cleanText)).max(20).default([]),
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
  impressions: z.number().int().nonnegative().max(1e10), clicks: z.number().int().nonnegative().max(1e9),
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
  clients: z.array(Client).max(200), campaigns: z.array(Campaign).max(5000), daily: z.array(DailyRow).max(1_500_000),
  searchTerms: z.array(SearchTermRow).max(200_000).transform((rows) => rows.filter((r) => r.term !== '')), conversionActions: z.array(ConversionAction),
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
  // one row per campaign and day, nothing dated in the future: duplicates or future rows would be counted as real money
  const days = new Set<string>();
  for (const r of s.daily) { const k = r.campaignId + '|' + r.date; if (days.has(k) || r.date >= s.asOf) { ctx.addIssue({ code: 'custom', message: `duplicate or future daily row for ${r.campaignId}` }); break; } days.add(k); }
  const terms = new Set<string>();
  for (const t of s.searchTerms) { const k = `${t.campaignId}|${t.term}|${t.from}|${t.to}`; if (terms.has(k) || t.to > s.asOf || t.from > t.to) { ctx.addIssue({ code: 'custom', message: `duplicate or future search-term row for ${t.campaignId}` }); break; } terms.add(k); }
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
