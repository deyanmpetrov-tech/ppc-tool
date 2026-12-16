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
/**
 * Every tool the desk may ever call, by exact name. A configuration can only choose from this list, and the
 * MCP client refuses any other name before anything is sent. None of these can change anything.
 * Names: generic Google Ads / GA4 MCP servers, and the owner's Claude Desktop extension (probed 2026-12-16).
 */
export const READ_TOOLS = {
  /** one Google Ads read query: a GAQL string (mode gaql) or resource + fields + conditions (mode structured) */
  adsQuery: ['search', 'search_stream', 'execute_gaql', 'run_query', 'search_search'],
  /** the accounts the signed-in user can open, to find the manager account without writing its number down */
  adsAccessible: ['list_accessible_customers', 'customers_list_accessible_customers'],
  /** GA4 daily report */
  ga4Report: ['run_report', 'ga4_run_report'],
  /** GA4 properties the user can see, and each property's links to Google Ads accounts */
  ga4Summaries: ['get_account_summaries', 'ga4_get_account_summaries'],
  ga4Links: ['list_google_ads_links', 'ga4_list_google_ads_links'],
} as const;
export const READ_TOOL_NAMES: readonly string[] = Object.values(READ_TOOLS).flat();
const oneOf = (list: readonly string[]) => z.string().refine((x) => list.includes(x), `only one of these read tools may be configured: ${list.join(', ')}`);
export const CollectorConfig = z.object({
  ads: z.object({
    command: z.string().min(1).max(300), args: z.array(z.string().max(300)).max(30).default([]),
    /** the one query tool the desk may call, and how it takes its question */
    // a tool whose name says it changes something is refused, whatever the configuration says
    // only a tool on the fixed read list, whose name says it reads (search, query, GAQL, report) and says nothing about changing
    tool: z.string().regex(/^[A-Za-z0-9_.-]{1,80}$/).refine((x) => /search|query|gaql|report/i.test(x) && !/mutat|updat|creat|delet|remov|set|pause|enabl|upload|apply|writ|edit|add|chang|modif|post|put|patch|execute_m|api_request|request/i.test(x), 'only a read tool (search, query, GAQL, report) may be configured') // write-verb refusal list
      .pipe(oneOf(READ_TOOLS.adsQuery)),
    mode: z.enum(['gaql', 'structured']),
    argCustomer: z.string().regex(/^[A-Za-z_]{1,40}$/).default('customer_id'), argQuery: z.string().regex(/^[A-Za-z_]{1,40}$/).default('query'),
    extraArgs: z.record(z.string().max(40).refine((k) => /^(login_customer_id|loginCustomerId|page_size|pageSize|summary_row_setting|use_raw_enum_values|format)$/.test(k), 'argument not allowed'), // write-verb refusal list
      z.union([z.string().max(100).refine((v) => !/mutat|operation|post|put|patch|delete|update|create|remove/i.test(v), 'value not allowed'), z.number(), z.boolean()])).default({}),
    /** the manager account to list client accounts from ("auto": the one manager account the signed-in user can open), or a fixed list of accounts */
    managerId: z.union([z.literal('auto'), Digits]).optional(), customers: z.array(Digits).max(200).default([]),
    /** used only with managerId "auto" */
    listTool: oneOf(READ_TOOLS.adsAccessible).default('customers_list_accessible_customers'),
  }).strict(),
  /** optional: GA4 through its own local MCP server, as a second witness for "counting stopped". Read-only like Ads. */
  ga4: z.object({
    command: z.string().min(1).max(300), args: z.array(z.string().max(300)).max(30).default([]),
    tool: z.string().regex(/^[A-Za-z0-9_.-]{1,80}$/).refine((x) => /report|query|search/i.test(x) && !/mutat|updat|creat|delet|remov|set|pause|enabl|upload|apply|writ|edit|add|chang|modif|post|put|patch|execute_m|api_request|request|archiv|link/i.test(x), 'only a reading tool may be configured') // write-verb refusal list
      .pipe(oneOf(READ_TOOLS.ga4Report)),
    argProperty: z.string().regex(/^[A-Za-z_]{1,40}$/).default('property_id'),
    /** account alias (from accounts.csv) → GA4 property number; these win over links found by autoLink */
    properties: z.record(z.string().regex(/^acc-[a-p]{10}$/), z.string().regex(/^\d{6,12}$/)).default({}),
    /** find each account's GA4 property from the properties' own links to Google Ads; an account linked to several is not guessed */
    autoLink: z.boolean().default(false),
    summariesTool: oneOf(READ_TOOLS.ga4Summaries).default('ga4_get_account_summaries'),
    linksTool: oneOf(READ_TOOLS.ga4Links).default('ga4_list_google_ads_links'),
  }).strict().optional(),
  /** leadgen or ecommerce per account alias; when absent it is read from the data: an account with sales value is a shop */
  verticals: z.record(z.string().max(40), z.enum(['leadgen', 'ecommerce'])).default({}),
  historyDays: z.number().int().min(90).max(180).default(120),
}).strict();
/** The tools each connection may call: exactly what this configuration needs, all from READ_TOOLS. */
export function allowedTools(cfg: CollectorConfig): { ads: string[]; ga4: string[] } {
  const ads = [cfg.ads.tool, ...(cfg.ads.managerId === 'auto' ? [cfg.ads.listTool] : [])];
  const ga4 = cfg.ga4 ? [cfg.ga4.tool, ...(cfg.ga4.autoLink ? [cfg.ga4.summariesTool, cfg.ga4.linksTool] : [])] : [];
  for (const t of [...ads, ...ga4]) if (!READ_TOOL_NAMES.includes(t)) throw new Error(`refused: tool "${t}" is not on the read-only allow-list`);
  return { ads, ga4 };
}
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
  if (/no single manager account/.test(m)) return 'no single manager account was found among the accounts you can open: write its number as managerId in collector.json';
  if (/deactivated|not yet enabled/i.test(m)) return 'the account is not enabled or was closed';
  if (/PERMISSION|UNAUTHENTICATED|not authori[sz]ed|access denied|401|403/i.test(m)) return 'no permission to read this account';
  if (/QUOTA|RESOURCE_EXHAUSTED|rate limit|429/i.test(m)) return 'the daily request allowance was used up';
  if (/UNRECOGNI[SZ]ED_FIELD|INVALID_ARGUMENT|query|field|PROHIBITED|WHERE clause|enum value/i.test(m)) return 'the account refused one of the questions (a field name or filter is not accepted)';
  if (/not a list of rows/i.test(m)) return 'the answer was not in a form the desk can read';
  if (/did not answer|stopped|could not start/i.test(m)) return 'the MCP server did not answer';
  return 'the account could not be read';
}

/**
 * Shop or lead account, read from the data when the configuration does not say. A shop reports sales value in the
 * last 30 days. A value equal to the number of results is Google's default of 1 per result, not sales (round 44:
 * one real account had exactly that; another had value only months ago and none since).
 */
export function inferVertical(daily: Row[], asOf: string): 'leadgen' | 'ecommerce' {
  const from = addDays(asOf, -30); let conversions = 0, value = 0;
  for (const r of daily) {
    const d = String(get(r, 'segments.date') ?? ''); if (d < from || d >= asOf) continue;
    const c = Number(get(r, 'metrics.conversions') ?? 0), v = Number(get(r, 'metrics.conversions_value') ?? 0);
    if (Number.isFinite(c) && c > 0) conversions += c; if (Number.isFinite(v) && v > 0) value += v;
  }
  return value > 0 && Math.abs(value - conversions) > 0.01 * Math.max(1, conversions) ? 'ecommerce' : 'leadgen';
}
/** Account numbers in an "accessible customers" answer: bare 10-digit strings or "customers/…" names, anywhere in it. */
export function customerIdsOf(result: unknown): string[] {
  const out = new Set<string>(), seen: unknown[] = [];
  const visit = (v: unknown, depth: number): void => {
    if (depth > 6) return;
    if (typeof v === 'number' && Number.isInteger(v)) v = String(v);
    if (typeof v === 'string') { const t = v.trim(); const m = /^(?:customers\/)?(\d{10})$/.exec(t); if (m) out.add(m[1]!); else if (t.startsWith('[') || t.startsWith('{')) { try { visit(JSON.parse(t), depth + 1); } catch { /* plain text */ } } return; }
    if (v !== null && typeof v === 'object') { if (seen.includes(v)) return; seen.push(v); for (const x of Object.values(v as Record<string, unknown>)) visit(x, depth + 1); }
  };
  visit(result, 0);
  return [...out];
}
/** GA4 property numbers from account summaries (property_summaries[].property = "properties/…"). */
export function ga4PropertiesOf(rows: Row[]): string[] {
  const out = new Set<string>();
  for (const r of rows) { const list = get(r, 'property_summaries'); if (Array.isArray(list)) for (const p of list) { const m = /^properties\/(\d{6,12})$/.exec(String(get((p ?? {}) as Row, 'property') ?? '')); if (m) out.add(m[1]!); } }
  return [...out];
}
/** Google Ads account numbers a property links to. Only customer_id is read; nothing else in a link (names, emails) is kept. */
export function linkedCustomersOf(rows: Row[]): string[] {
  return [...new Set(rows.map((r) => String(get(r, 'customer_id') ?? '').replace(/-/g, '')).filter((x) => /^\d{10}$/.test(x)))];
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
  constructor(private cfg: CollectorConfig, private salt: string, private open: () => McpClient = () => connect(cfg.ads.command, cfg.ads.args, allowedTools(cfg).ads)) {}

  private async ask(client: McpClient, customerId: string, q: Query) {
    const gaql = assertReadOnly(toGaql(q)), a = this.cfg.ads;
    const args = a.mode === 'gaql' ? { ...a.extraArgs, [a.argCustomer]: customerId, [a.argQuery]: gaql }
      : { ...a.extraArgs, [a.argCustomer]: customerId, resource: q.resource, fields: q.fields, conditions: q.conditions, orderings: q.orderBy ? [q.orderBy] : [], ...(q.limit ? { limit: q.limit } : {}) };
    return rowsOf(await client.call(a.tool, args));
  }

  /**
   * GA4 daily sessions and key events for the accounts that were read. The property is the one named in the
   * configuration, or else (autoLink) the one property whose own Google Ads link names this account. Several
   * linked properties are never guessed between. Every read account gets a GA4 line saying what happened.
   * A failure is a failed GA4 source only; its Google Ads checks still run.
   */
  private async readGa4(snap: { clients: unknown[]; ga4Daily: unknown[]; sources: unknown[] }, asOf: string, fetchedAt: string) {
    const g = this.cfg.ga4!, read = this.accounts.filter((a) => a.note === 'read').map((a) => a.alias); if (!read.length) return;
    const from = addDays(asOf, -this.cfg.historyDays), to = addDays(asOf, -1);
    const source = (clientId: string, ok: boolean, note: string) => snap.sources.push({ source: 'ga4', clientId, ok, fetchedAt, note });
    let client: McpClient | null = null;
    try { client = this.openGa4(); } catch (e) { for (const alias of read) source(alias, false, describeFailure(e)); return; }
    try {
      const linked = new Map<string, Set<string>>(); let unchecked = 0, listed = true;
      if (g.autoLink) {
        try {
          const props = ga4PropertiesOf(rowsOf(await client.call(g.summariesTool, {})));
          for (const p of props) {
            try { for (const cid of linkedCustomersOf(rowsOf(await client.call(g.linksTool, { [g.argProperty]: p })))) { const alias = aliasOf(this.salt, cid); if (!linked.has(alias)) linked.set(alias, new Set()); linked.get(alias)!.add(p); } }
            catch { unchecked++; }
          }
        } catch { listed = false; }
      }
      for (const alias of read) {
        const found = [...(linked.get(alias) ?? [])], property = g.properties[alias] ?? (found.length === 1 ? found[0] : undefined);
        if (!property) {
          if (found.length > 1) source(alias, false, 'several GA4 properties are linked to this account: name one in collector.json');
          else if (g.autoLink && !listed) source(alias, false, 'the GA4 properties could not be listed');
          else source(alias, true, `no GA4 property is linked to this account${unchecked ? ` (${unchecked} properties could not be checked)` : ''}: the counting alarm has one witness`);
          continue;
        }
        try {
          const rows = rowsOf(await client.call(g.tool, { [g.argProperty]: property, date_ranges: [{ start_date: from, end_date: to }], dimensions: ['date'], metrics: ['sessions', 'keyEvents'] }));
          const days = ga4Rows(alias, rows, from, to);
          const ok = Snapshot.shape.ga4Daily.safeParse(days);
          if (!ok.success) throw new Error('the answer was not in a form the desk can read');
          snap.ga4Daily.push(...ok.data);
          source(alias, true, days.length ? '' : 'GA4 returned no days');
        } catch (e) { source(alias, false, describeFailure(e)); }
      }
    } finally { client.close(); }
  }
  /** The one manager account among those the signed-in user can open. Its number is used only to address the server. */
  private async findManager(client: McpClient, q: Query): Promise<string> {
    const managers: string[] = [];
    for (const id of customerIdsOf(await client.call(this.cfg.ads.listTool, {}))) {
      try { if ((await this.ask(client, id, q)).some((r) => String(get(r, 'customer.manager')) === 'true')) managers.push(id); } catch { /* a closed or unreachable account is not the manager */ }
    }
    if (managers.length !== 1) throw new Error(`no single manager account (${managers.length} found)`);
    return managers[0]!;
  }
  private openGa4(): McpClient { const g = this.cfg.ga4!; return connect(g.command, g.args, allowedTools(this.cfg).ga4); }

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
        const manager = this.cfg.ads.managerId === 'auto' ? await this.findManager(client, Q.manager) : this.cfg.ads.managerId;
        const kids = await this.ask(client, manager, Q.children);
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
          const vertical = this.cfg.verticals[alias] ?? inferVertical(rows.daily, asOf);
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
  try { const list = await client.tools(); if (!Array.isArray(list)) throw new Error('the answer was not a list of rows'); return list.map((t) => ({ name: toolName(t.name), description: cleanText(t.description ?? '').slice(0, 300), inputSchema: sanitize(t.inputSchema) })); } catch (e) { throw new Error(describeFailure(e)); } finally { client.close(); }
}
/** A tool name is shown as it is when it is a plain lower-case identifier with no run of digits (an account or tracking number cannot hide in it); anything else is cleaned like other text. */
const toolName = (n: unknown) => { const s = String(n); return /^[a-z][a-z0-9_]{1,79}$/.test(s) && !/\d{3,}/.test(s) ? s : cleanText(s).slice(0, 80); };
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
