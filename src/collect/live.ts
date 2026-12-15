/**
 * The collector for real accounts. It runs only on the owner's computer, asks the owner's own
 * MCP server read-only questions, and turns the answers into a validated Snapshot.
 * - No credentials here: the MCP server keeps its own login.
 * - Account numbers are used only to address the MCP server. They never become ids, never reach
 *   the screen or the log: each account gets a local alias made with a local secret.
 * - Only accounts in euro with spend in the last 30 days are read (owner's decision, D26).
 */
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { Snapshot, addDays, cleanText, looksSecret, type Collector } from '../schema/index';
import { connect, type McpClient, type ToolInfo } from './mcp';
import { queries, toGaql, assertReadOnly, rowsOf, get, mapAccount, type Query, type AccountRows, type Row } from './gaql';

const Digits = z.string().regex(/^\d{3}-?\d{3}-?\d{4}$/).transform((x) => x.replace(/-/g, ''));
export const CollectorConfig = z.object({
  ads: z.object({
    command: z.string().min(1).max(300), args: z.array(z.string().max(300)).max(30).default([]),
    /** the one tool the desk may call, and how it takes its question */
    // a tool whose name says it changes something is refused, whatever the configuration says
    // only a tool whose name says it reads (search, query, GAQL, report) — and says nothing about changing — may be configured
    tool: z.string().regex(/^[A-Za-z0-9_.-]{1,80}$/).refine((x) => /search|query|gaql|report/i.test(x) && !/mutat|updat|creat|delet|remov|set|pause|enabl|upload|apply|writ|edit|add|chang|modif|post|put|patch|execute_m|api_request|request/i.test(x), 'only a read tool (search, query, GAQL, report) may be configured'), // write-verb refusal list
    mode: z.enum(['gaql', 'structured']),
    argCustomer: z.string().regex(/^[A-Za-z_]{1,40}$/).default('customer_id'), argQuery: z.string().regex(/^[A-Za-z_]{1,40}$/).default('query'),
    extraArgs: z.record(z.string().max(40).refine((k) => /^(login_customer_id|loginCustomerId|page_size|pageSize|summary_row_setting|use_raw_enum_values|format)$/.test(k), 'argument not allowed'), // write-verb refusal list
      z.union([z.string().max(100).refine((v) => !/mutat|operation|post|put|patch|delete|update|create|remove/i.test(v), 'value not allowed'), z.number(), z.boolean()])).default({}),
    /** the manager account to list client accounts from, or a fixed list of accounts */
    managerId: Digits.optional(), customers: z.array(Digits).max(200).default([]),
  }).strict(),
  /** optional: GA4 through its own local MCP server, as a second witness for "counting stopped". Read-only like Ads. */
  ga4: z.object({
    command: z.string().min(1).max(300), args: z.array(z.string().max(300)).max(30).default([]),
    tool: z.string().regex(/^[A-Za-z0-9_.-]{1,80}$/).refine((x) => /report|query|search/i.test(x) && !/mutat|updat|creat|delet|remov|set|pause|enabl|upload|apply|writ|edit|add|chang|modif|post|put|patch|execute_m|api_request|request|archiv|link/i.test(x), 'only a reading tool may be configured'), // write-verb refusal list
    argProperty: z.string().regex(/^[A-Za-z_]{1,40}$/).default('property_id'),
    /** account alias (from accounts.csv) → GA4 property number; only these accounts get GA4 */
    properties: z.record(z.string().regex(/^acc-[a-p]{10}$/), z.string().regex(/^\d{6,12}$/)).default({}),
  }).strict().optional(),
  /** leadgen or ecommerce per account alias; when absent it is read from the data: an account with sales value is a shop */
  verticals: z.record(z.string().max(40), z.enum(['leadgen', 'ecommerce'])).default({}),
  historyDays: z.number().int().min(90).max(180).default(120),
}).strict();
export type CollectorConfig = z.infer<typeof CollectorConfig>;

export function loadConfig(dataDir: string): CollectorConfig {
  const f = join(dataDir, 'collector.json');
  if (!existsSync(f)) throw new Error(`No collector.json in ${dataDir}. See README, "Connecting real accounts".`);
  return CollectorConfig.parse(JSON.parse(readFileSync(f, 'utf8')));
}
/** A local secret that turns account numbers into aliases. Kept beside the signing key, never in the repository. */
export function aliasSalt(keyDir: string): string {
  const f = join(keyDir, 'alias.salt');
  if (!existsSync(f)) writeFileSync(f, randomBytes(16).toString('hex'), { mode: 0o600, flag: 'wx' });
  if (!lstatSync(f).isFile() || (lstatSync(f).mode & 0o077) !== 0) throw new Error('alias.salt must be a private regular file');
  const s = readFileSync(f, 'utf8').trim(); if (!/^[0-9a-f]{32}$/.test(s)) throw new Error('alias.salt is damaged');
  return s;
}
/** letters only, so an alias can never look like an account number or a tracking ID */
export const aliasOf = (salt: string, customerId: string) => 'acc-' + createHash('sha256').update(salt).update(customerId).digest('hex').slice(0, 10).replace(/[0-9a-f]/g, (h) => 'abcdefghijklmnop'[parseInt(h, 16)]!);

/**
 * An error from the MCP server can quote account numbers or tokens. It is never passed on as it is:
 * only one of these fixed descriptions reaches the snapshot, the screen or the log.
 */
/** One line of accounts.csv: cleaned, never starting like a spreadsheet formula, never more than one line. */
export function csvCell(x: string): string { const c = cleanText(x).replace(/^[=+\-@]+/, '').trim(); return `"${c}"`; }
export function describeFailure(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  if (/PERMISSION|UNAUTHENTICATED|not authori[sz]ed|access denied|401|403/i.test(m)) return 'no permission to read this account';
  if (/QUOTA|RESOURCE_EXHAUSTED|rate limit|429/i.test(m)) return 'the daily request allowance was used up';
  if (/UNRECOGNI[SZ]ED_FIELD|INVALID_ARGUMENT|query|field|PROHIBITED/i.test(m)) return 'the account refused one of the questions (a field name or filter is not accepted)';
  if (/not a list of rows/i.test(m)) return 'the answer was not in a form the desk can read';
  if (/did not answer|stopped|could not start/i.test(m)) return 'the MCP server did not answer';
  return 'the account could not be read';
}

/** GA4 report rows (date, sessions, key events) → one row per day; odd rows are left out, never guessed. */
export function ga4Rows(alias: string, rows: Row[], from: string, to: string) {
  const byDate = new Map<string, { date: string; clientId: string; sessions: number; keyEvents: number }>();
  const vals = (r: Row, k: string) => { const v = (r as Record<string, unknown>)[k] ?? (r as Record<string, unknown>)[k.replace(/_(\w)/g, (_, c: string) => c.toUpperCase())]; return Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' ? (x as { value?: unknown }).value : x)) : []; };
  for (const r of rows) {
    const [d] = vals(r, 'dimension_values'), [se, ke] = vals(r, 'metric_values');
    const m = /^(\d{4})(\d{2})(\d{2})$/.exec(String(d ?? '')), sessions = Number(se), keyEvents = Number(ke);
    if (!m) continue; const date = `${m[1]}-${m[2]}-${m[3]}`;
    if (date < from || date > to || !Number.isFinite(sessions) || !Number.isFinite(keyEvents) || sessions < 0 || keyEvents < 0 || sessions > 1e9 || keyEvents > 1e8) continue;
    byDate.set(date, { date, clientId: alias, sessions: Math.round(sessions), keyEvents });
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export class LiveCollector implements Collector {
  readonly name = 'google_ads_ga4'; readonly version = '0.1';
  /** alias → account name, for the owner's own terminal and the plan file; filled by fetchSnapshot */
  accounts: { alias: string; name: string; note: string }[] = [];
  constructor(private cfg: CollectorConfig, private salt: string, private open: () => McpClient = () => connect(cfg.ads.command, cfg.ads.args, [cfg.ads.tool])) {}

  private async ask(client: McpClient, customerId: string, q: Query) {
    const gaql = assertReadOnly(toGaql(q)), a = this.cfg.ads;
    const args = a.mode === 'gaql' ? { ...a.extraArgs, [a.argCustomer]: customerId, [a.argQuery]: gaql }
      : { ...a.extraArgs, [a.argCustomer]: customerId, resource: q.resource, fields: q.fields, conditions: q.conditions, orderings: q.orderBy ? [q.orderBy] : [], ...(q.limit ? { limit: q.limit } : {}) };
    return rowsOf(await client.call(a.tool, args));
  }

  /** GA4 daily sessions and key events for the accounts that were read and have a property. A failure is a failed GA4 source only. */
  private async readGa4(snap: { clients: unknown[]; ga4Daily: unknown[]; sources: unknown[] }, asOf: string, fetchedAt: string) {
    const g = this.cfg.ga4!, read = new Set(this.accounts.filter((a) => a.note === 'read').map((a) => a.alias));
    const todo = Object.entries(g.properties).filter(([alias]) => read.has(alias)); if (!todo.length) return;
    const from = addDays(asOf, -this.cfg.historyDays), to = addDays(asOf, -1);
    let client: McpClient | null = null;
    try { client = this.openGa4(); } catch (e) { for (const [alias] of todo) snap.sources.push({ source: 'ga4', clientId: alias, ok: false, fetchedAt, note: describeFailure(e) }); return; }
    try {
      for (const [alias, property] of todo) {
        try {
          const rows = rowsOf(await client.call(g.tool, { [g.argProperty]: property, date_ranges: [{ start_date: from, end_date: to }], dimensions: ['date'], metrics: ['sessions', 'keyEvents'] }));
          const days = ga4Rows(alias, rows, from, to);
          const ok = Snapshot.shape.ga4Daily.safeParse(days);
          if (!ok.success) throw new Error('the answer was not in a form the desk can read');
          snap.ga4Daily.push(...ok.data);
          snap.sources.push({ source: 'ga4', clientId: alias, ok: true, fetchedAt, note: days.length ? '' : 'GA4 returned no days' });
        } catch (e) { snap.sources.push({ source: 'ga4', clientId: alias, ok: false, fetchedAt, note: describeFailure(e) }); }
      }
    } finally { client.close(); }
  }
  private openGa4(): McpClient { const g = this.cfg.ga4!; return connect(g.command, g.args, [g.tool]); }

  async fetchSnapshot(asOf: string): Promise<Snapshot> {
    try { return await this.read(asOf); } catch (e) { throw new Error(describeFailure(e)); } // server text never leaves as it is
  }
  private async read(asOf: string): Promise<Snapshot> {
    const client = this.open(), Q = queries(asOf, this.cfg.historyDays), fetchedAt = new Date().toISOString();
    const snap = { schemaVersion: 1 as const, asOf, collector: { name: this.name, version: this.version }, clients: [] as unknown[], campaigns: [] as unknown[], daily: [] as unknown[], searchTerms: [] as unknown[],
      conversionActions: [] as unknown[], ads: [] as unknown[], changes: [] as unknown[], ga4Daily: [] as unknown[], sources: [] as unknown[] };
    this.accounts = [];
    try {
      let ids = [...this.cfg.ads.customers];
      if (this.cfg.ads.managerId) {
        const kids = await this.ask(client, this.cfg.ads.managerId, Q.children);
        ids.push(...kids.filter((r) => get(r, 'customer_client.manager') !== true && String(get(r, 'customer_client.manager')) !== 'true' && String(get(r, 'customer_client.status') ?? 'ENABLED').toUpperCase() === 'ENABLED')
          .map((r) => String(get(r, 'customer_client.id') ?? '').replace(/\D/g, '')).filter((x) => /^\d{10}$/.test(x)));
      }
      ids = [...new Set(ids)];
      const started = Date.now(), LIMITS = { clients: 200, campaigns: 5000, daily: 1_500_000, searchTerms: 200_000 };
      for (const id of ids) {
        const alias = aliasOf(this.salt, id);
        if (Date.now() - started > 30 * 60_000) { this.accounts.push({ alias, name: '', note: 'not read: the morning read took over 30 minutes' }); continue; }
        try {
          const head = await this.ask(client, id, Q.spend30), first = head[0] ?? {};
          const spend = head.reduce((s, r) => s + Number(get(r, 'metrics.cost_micros') ?? 0), 0) / 1e6, name = String(get(first, 'customer.descriptive_name') ?? ''), currency = String(get(first, 'customer.currency_code') ?? '');
          if (!(spend > 0)) { this.accounts.push({ alias, name, note: 'no spend in the last 30 days: not read' }); continue; }
          if (currency !== 'EUR') { this.accounts.push({ alias, name, note: `currency ${currency.slice(0, 3)}: not read yet (euro accounts only)` }); continue; }
          const rows: AccountRows = { campaigns: await this.ask(client, id, Q.campaigns), daily: await this.ask(client, id, Q.daily), terms: await this.ask(client, id, Q.terms),
            conversionActions: await this.ask(client, id, Q.conversionActions), ads: await this.ask(client, id, Q.ads), changes: [] };
          let note = '';
          try { rows.changes = await this.ask(client, id, Q.changes); } catch (e) { note = 'change history could not be read: ' + describeFailure(e); }
          const vertical = this.cfg.verticals[alias] ?? (rows.daily.some((r) => Number(get(r, 'metrics.conversions_value') ?? 0) > 0) ? 'ecommerce' : 'leadgen');
          const m = mapAccount(alias, name, vertical, asOf, rows);
          // this account alone must pass every check before it joins the others: one odd row never stops the morning for everyone
          const alone = Snapshot.safeParse({ ...snap, clients: [m.client], campaigns: m.campaigns, daily: m.daily, searchTerms: m.searchTerms, conversionActions: m.conversionActions, ads: m.ads, changes: m.changes, ga4Daily: [], sources: [] });
          if (!alone.success) throw new Error('the answer was not in a form the desk can read');
          // totals across accounts: the account that would cross a limit is left out with a reason, never the whole morning
          if (snap.clients.length + 1 > LIMITS.clients || snap.campaigns.length + m.campaigns.length > LIMITS.campaigns || snap.daily.length + m.daily.length > LIMITS.daily || snap.searchTerms.length + alone.data.searchTerms.length > LIMITS.searchTerms) { this.accounts.push({ alias, name, note: 'not read: too large to read together with the others' }); continue; }
          snap.clients.push(m.client); snap.campaigns.push(...m.campaigns); snap.daily.push(...m.daily); snap.searchTerms.push(...m.searchTerms);
          snap.conversionActions.push(...m.conversionActions); snap.ads.push(...m.ads); snap.changes.push(...m.changes);
          snap.sources.push({ source: 'google_ads', clientId: alias, ok: true, fetchedAt, note: [note, ...m.notes].filter(Boolean).join('. ').slice(0, 290) });
          this.accounts.push({ alias, name, note: 'read' });
        } catch (e) {
          // one account failing never hides the others; it shows as a failed source with the reason
          const msg = describeFailure(e);
          snap.clients.push({ id: alias, name: 'account that could not be read', vertical: 'leadgen', currency: 'EUR', brandTerms: [] });
          snap.sources.push({ source: 'google_ads', clientId: alias, ok: false, fetchedAt, note: msg });
          this.accounts.push({ alias, name: '', note: 'failed: ' + msg });
        }
      }
    } finally { client.close(); }
    if (this.cfg.ga4) await this.readGa4(snap, asOf, fetchedAt);
    return Snapshot.parse(snap);
  }
}

/** What the owner runs once on the Mac: the names and argument shapes of the MCP server's tools. No account data is requested or printed. */
export async function probeTools(command: string, args: string[]): Promise<ToolInfo[]> {
  const client = connect(command, args, []); // empty allow-list: nothing can be called
  try { const list = await client.tools(); if (!Array.isArray(list)) throw new Error('the answer was not a list of rows'); return list.map((t) => ({ name: cleanText(String(t.name)).slice(0, 80), description: cleanText(t.description ?? '').slice(0, 300), inputSchema: sanitize(t.inputSchema) })); } catch (e) { throw new Error(describeFailure(e)); } finally { client.close(); }
}
/** The shape of one answer with every value replaced by its type, so it can be shared without sharing data. */
/** A key is shown only if it is plain letters, dots and underscores and holds nothing identifier-shaped. */
const safeNum = (n: number) => (looksSecret(String(n)) || Math.abs(n) >= 1e6 ? 'number' : n);
const safeKey = (k: string) => (/^[A-Za-z_.]{1,60}$/.test(k) && !looksSecret(k) ? k : 'key');
/** Tool descriptions and schemas from the MCP server, with every text cleaned and every unsafe key replaced. */
export function sanitize(v: unknown, depth = 0): unknown {
  if (depth > 8) return 'object';
  if (Array.isArray(v)) return v.slice(0, 50).map((x) => sanitize(x, depth + 1));
  if (v !== null && typeof v === 'object') return Object.fromEntries(Object.entries(v as Record<string, unknown>).slice(0, 100).map(([k, x]) => [safeKey(k), sanitize(x, depth + 1)]));
  if (typeof v === 'string') return cleanText(v).slice(0, 300);
  return typeof v === 'number' ? safeNum(v) : typeof v === 'boolean' ? v : null;
}
export function shapeOf(v: unknown, depth = 0): unknown {
  if (Array.isArray(v)) return v.length ? [shapeOf(v[0], depth + 1), `… ${v.length} item(s)`] : [];
  if (v !== null && typeof v === 'object') return depth > 6 ? 'object' : Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [safeKey(k), shapeOf(x, depth + 1)]));
  if (typeof v === 'string') { const t = v.trim(); if ((t.startsWith('{') || t.startsWith('[')) && depth < 6) { try { return { 'JSON text holding': shapeOf(JSON.parse(t), depth + 1) }; } catch { /* plain text */ } } return `text (${v.length} characters)`; }
  return typeof v;
}
export { addDays };
