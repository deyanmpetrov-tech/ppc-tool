/**
 * What the desk asks Google Ads for, and how the answers become a Snapshot.
 * Pure code: no input/output here. Every question is a read (a SELECT); there is no code path
 * that can form a write. Rows are accepted in the shapes MCP servers return them: nested objects
 * in camelCase or snake_case, or flat "resource.field" keys.
 *
 * Field names follow the Google Ads API reference (developers.google.com/google-ads/api/fields).
 * They were written without access to a live account and are confirmed only by the owner's first
 * local run; a field the API refuses surfaces as a failed source with its message, never as a guess.
 */
import { addDays, cleanTerm } from '../schema/index';

export interface Query { resource: string; fields: string[]; conditions: string[]; orderBy?: string; limit?: number }
export const toGaql = (q: Query): string =>
  `SELECT ${q.fields.join(', ')} FROM ${q.resource}${q.conditions.length ? ' WHERE ' + q.conditions.join(' AND ') : ''}${q.orderBy ? ' ORDER BY ' + q.orderBy : ''}${q.limit ? ' LIMIT ' + q.limit : ''}`;
/** The only statements the desk may send. Checked again right before sending. */
export function assertReadOnly(gaql: string): string {
  if (!/^SELECT [A-Za-z0-9_., ]+ FROM [a-z_]+( WHERE [A-Za-z0-9_.,' :()<>=!-]+)?( ORDER BY [a-z_.]+ (ASC|DESC))?( LIMIT \d{1,5})?$/.test(gaql)) throw new Error('refused: not a plain read query');
  return gaql;
}

const between = (from: string, to: string) => `segments.date BETWEEN '${from}' AND '${to}'`;
export function queries(asOf: string, historyDays = 120) {
  const y = addDays(asOf, -1), from = addDays(asOf, -historyDays), termFrom = addDays(asOf, -84), changeFrom = addDays(asOf, -29);
  return {
    children: { resource: 'customer_client', fields: ['customer_client.id', 'customer_client.descriptive_name', 'customer_client.currency_code', 'customer_client.manager', 'customer_client.status'], conditions: ['customer_client.level <= 1'] },
    manager: { resource: 'customer', fields: ['customer.id', 'customer.manager'], conditions: [] },
    spend30: { resource: 'customer', fields: ['customer.id', 'customer.descriptive_name', 'customer.currency_code', 'metrics.cost_micros'], conditions: [between(addDays(asOf, -30), y)] },
    campaigns: { resource: 'campaign', fields: ['campaign.id', 'campaign.name', 'campaign.status', 'campaign.advertising_channel_type', 'campaign.bidding_strategy_type', 'campaign.primary_status_reasons',
      'campaign.target_cpa.target_cpa_micros', 'campaign.maximize_conversions.target_cpa_micros', 'campaign.target_roas.target_roas', 'campaign.maximize_conversion_value.target_roas', 'campaign_budget.amount_micros'], conditions: ["campaign.status != 'REMOVED'"] },
    daily: { resource: 'campaign', fields: ['campaign.id', 'segments.date', 'metrics.impressions', 'metrics.clicks', 'metrics.cost_micros', 'metrics.conversions', 'metrics.conversions_value', 'metrics.search_budget_lost_impression_share'], conditions: [between(from, y)] },
    terms: { resource: 'search_term_view', fields: ['campaign.id', 'search_term_view.search_term', 'metrics.clicks', 'metrics.cost_micros', 'metrics.conversions'], conditions: [between(termFrom, y)] },
    conversionActions: { resource: 'conversion_action', fields: ['conversion_action.id', 'conversion_action.name', 'conversion_action.status', 'conversion_action.primary_for_goal'], conditions: [] },
    ads: { resource: 'ad_group_ad', fields: ['campaign.id', 'ad_group_ad.ad.id', 'ad_group_ad.policy_summary.approval_status', 'ad_group_ad.policy_summary.policy_topic_entries'], conditions: ["ad_group_ad.status = 'ENABLED'", "ad_group.status = 'ENABLED'", "campaign.status = 'ENABLED'"] },
    changes: { resource: 'change_event', fields: ['change_event.change_date_time', 'change_event.change_resource_type', 'change_event.campaign', 'change_event.changed_fields', 'change_event.old_resource', 'change_event.new_resource'],
      conditions: [`change_event.change_date_time >= '${changeFrom} 00:00:00'`, `change_event.change_date_time <= '${asOf} 23:59:59'`, "change_event.change_resource_type IN ('CAMPAIGN_BUDGET', 'CAMPAIGN', 'CAMPAIGN_CRITERION', 'AD_GROUP_AD')"], orderBy: 'change_event.change_date_time DESC', limit: 10000 },
  } satisfies Record<string, Query>;
}

// ---------- reading rows, whatever their shape ----------
export type Row = Record<string, unknown>;
const camel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
/** get(row, 'campaign.target_cpa.target_cpa_micros') from flat keys, nested snake_case or nested camelCase */
export function get(row: Row, path: string): unknown {
  if (path in row) return row[path];
  if (camel(path) in row) return row[camel(path)];
  let cur: unknown = row;
  for (const part of path.split('.')) {
    if (cur === null || typeof cur !== 'object') return undefined;
    const o = cur as Row; cur = part in o ? o[part] : o[camel(part)];
  }
  return cur;
}
/** never negative (Google can report retracted conversions as negative), never non-finite, never absurd */
const num = (v: unknown): number => { const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : 0; return Number.isFinite(n) ? Math.min(1e12, Math.max(0, n)) : 0; };
const str = (v: unknown): string => (typeof v === 'string' ? v.slice(0, 280) : typeof v === 'number' ? String(v) : '');
const micros = (v: unknown) => Math.round(num(v) / 10_000) / 100;
/** Extract rows from a tool result: JSON text or structured content; an array, or an object holding one. */
export function rowsOf(result: unknown): Row[] {
  const seen: unknown[] = [];
  const visit = (v: unknown): Row[] | null => {
    if (typeof v === 'string') { const t = v.trim(); if (!t.startsWith('[') && !t.startsWith('{')) return null; try { return visit(JSON.parse(t)); } catch { return null; } }
    if (Array.isArray(v)) {
      if (v.every((x) => x !== null && typeof x === 'object' && !Array.isArray(x)) && !(v.length && 'type' in (v[0] as Row) && 'text' in (v[0] as Row))) return v as Row[];
      for (const x of v) { const r = visit(x); if (r) return r; } return v.length === 0 ? [] : null;
    }
    if (v !== null && typeof v === 'object') {
      if (seen.includes(v)) return null; seen.push(v);
      const o = v as Row;
      for (const k of ['structuredContent', 'results', 'rows', 'data', 'result', 'content', 'text']) if (k in o) { const r = visit(o[k]); if (r) return r; }
    }
    return null;
  };
  const rows = visit(result);
  if (!rows) throw new Error('the answer was not a list of rows');
  return rows;
}

// ---------- mapping one account ----------
export interface AccountRows { campaigns: Row[]; daily: Row[]; terms: Row[]; conversionActions: Row[]; ads: Row[]; changes: Row[] }
/** Google's numeric ids are spelled in letters (0→a … 9→j): stable and unique, but never shaped like an account number or a tracking ID */
// only the last part of a resource name ("customers/123…/campaigns/5" → "5"), so a customer number never ends up in an id
const idOf = (alias: string, kind: string, raw: unknown) => `${alias}-${kind}${((str(raw).split(/[/~]/).pop() ?? '').replace(/[^0-9]/g, '').slice(-12) || '0').replace(/[0-9]/g, (d) => 'abcdefghij'[Number(d)]!)}`;
const lastSegment = (resourceName: unknown) => str(resourceName).split('/').pop() ?? '';

export function mapAccount(alias: string, name: string, vertical: 'leadgen' | 'ecommerce', asOf: string, rows: AccountRows) {
  const y = addDays(asOf, -1), termFrom = addDays(asOf, -84);
  const notes: string[] = [];
  const campaigns = rows.campaigns.flatMap((r) => {
    const type = str(get(r, 'campaign.advertising_channel_type')).toUpperCase(), status = str(get(r, 'campaign.status')).toUpperCase();
    const channel = type === 'SEARCH' ? 'search' as const : type === 'PERFORMANCE_MAX' ? 'pmax' as const : null;
    if (!channel || (status !== 'ENABLED' && status !== 'PAUSED')) return [];
    const strat = str(get(r, 'campaign.bidding_strategy_type')).toUpperCase();
    const tcpa = micros(get(r, 'campaign.target_cpa.target_cpa_micros')) || micros(get(r, 'campaign.maximize_conversions.target_cpa_micros'));
    const troas = num(get(r, 'campaign.target_roas.target_roas')) || num(get(r, 'campaign.maximize_conversion_value.target_roas'));
    const bidStrategy = tcpa > 0 || strat === 'TARGET_CPA' ? 'target_cpa' as const : troas > 0 || strat === 'TARGET_ROAS' ? 'target_roas' as const
      : strat === 'MAXIMIZE_CONVERSIONS' || strat === 'MAXIMIZE_CONVERSION_VALUE' ? 'max_conversions' as const : 'manual_cpc' as const;
    const reasons = get(r, 'campaign.primary_status_reasons');
    return [{ id: idOf(alias, 'k', get(r, 'campaign.id')), clientId: alias, name: str(get(r, 'campaign.name')) || 'campaign', channel, status: status === 'ENABLED' ? 'enabled' as const : 'paused' as const,
      dailyBudget: micros(get(r, 'campaign_budget.amount_micros')), bidStrategy, learning: Array.isArray(reasons) && reasons.some((x) => /LEARNING/.test(str(x))),
      role: 'unknown' as const, bidTarget: tcpa > 0 ? tcpa : troas > 0 ? troas : null }];
  });
  const unique = [...new Map(campaigns.map((k) => [k.id, k])).values()]; campaigns.length = 0; campaigns.push(...unique);
  const skipped = rows.campaigns.length - campaigns.length; if (skipped) notes.push(`${skipped} campaigns of other kinds or removed were left out`);
  const known = new Set(campaigns.map((k) => k.id));
  const dailyKey = new Map<string, { date: string; clientId: string; campaignId: string; impressions: number; clicks: number; cost: number; conversions: number; convValue: number; lostIsBudget: number | null }>();
  for (const r of rows.daily) {
    const campaignId = idOf(alias, 'k', get(r, 'campaign.id')), date = str(get(r, 'segments.date')); if (!known.has(campaignId) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !(date < asOf)) continue;
    const lost = get(r, 'metrics.search_budget_lost_impression_share');
    const row = dailyKey.get(campaignId + date) ?? { date, clientId: alias, campaignId, impressions: 0, clicks: 0, cost: 0, conversions: 0, convValue: 0, lostIsBudget: null };
    row.impressions += Math.round(num(get(r, 'metrics.impressions'))); row.clicks += Math.round(num(get(r, 'metrics.clicks'))); row.cost = Math.round((row.cost + micros(get(r, 'metrics.cost_micros'))) * 100) / 100;
    row.conversions += num(get(r, 'metrics.conversions')); row.convValue += num(get(r, 'metrics.conversions_value'));
    if (lost !== undefined && lost !== null && lost !== '') row.lostIsBudget = Math.min(1, Math.max(0, num(lost)));
    dailyKey.set(campaignId + date, row);
  }
  const termKey = new Map<string, { clientId: string; campaignId: string; term: string; from: string; to: string; clicks: number; cost: number; conversions: number }>();
  for (const r of rows.terms) {
    const campaignId = idOf(alias, 'k', get(r, 'campaign.id')), term = cleanTerm(str(get(r, 'search_term_view.search_term')).toLowerCase()); if (!known.has(campaignId) || !term) continue; // merged on the form that will be kept
    const row = termKey.get(campaignId + '|' + term) ?? { clientId: alias, campaignId, term, from: termFrom, to: y, clicks: 0, cost: 0, conversions: 0 };
    row.clicks += Math.round(num(get(r, 'metrics.clicks'))); row.cost = Math.round((row.cost + micros(get(r, 'metrics.cost_micros'))) * 100) / 100; row.conversions += num(get(r, 'metrics.conversions'));
    termKey.set(campaignId + '|' + term, row);
  }
  const conversionActions = rows.conversionActions.map((r) => { const s = str(get(r, 'conversion_action.status')).toUpperCase();
    return { id: idOf(alias, 'v', get(r, 'conversion_action.id')), clientId: alias, name: str(get(r, 'conversion_action.name')) || 'conversion action',
      status: s === 'ENABLED' ? 'enabled' as const : s === 'HIDDEN' ? 'hidden' as const : 'removed' as const, primary: get(r, 'conversion_action.primary_for_goal') === true || str(get(r, 'conversion_action.primary_for_goal')) === 'true' }; });
  const ads = rows.ads.flatMap((r) => {
    const campaignId = idOf(alias, 'k', get(r, 'campaign.id')); if (!known.has(campaignId)) return [];
    const entries = get(r, 'ad_group_ad.policy_summary.policy_topic_entries'), first = Array.isArray(entries) && entries.length ? str(get(entries[0] as Row, 'topic')) : '';
    return [{ id: idOf(alias, 'd', get(r, 'ad_group_ad.ad.id')), clientId: alias, campaignId, approval: str(get(r, 'ad_group_ad.policy_summary.approval_status')).toUpperCase() === 'DISAPPROVED' ? 'disapproved' as const : 'approved' as const, topic: first || null }];
  });
  const uniqueAds = [...new Map(ads.map((a) => [a.id, a])).values()];
  const changes = rows.changes.flatMap((r) => {
    const date = str(get(r, 'change_event.change_date_time')).slice(0, 10), type = str(get(r, 'change_event.change_resource_type')).toUpperCase();
    const camp = lastSegment(get(r, 'change_event.campaign')), campaignId = camp ? idOf(alias, 'k', camp) : null;
    const oldR = (get(r, 'change_event.old_resource') ?? {}) as Row, newR = (get(r, 'change_event.new_resource') ?? {}) as Row;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || (campaignId && !known.has(campaignId))) return [];
    const ev = (resource: 'campaign_budget' | 'negative_keyword' | 'conversion_action' | 'ad' | 'campaign_status' | 'bid_target', oldValue: string, newValue: string, k = campaignId) => [{ date, clientId: alias, campaignId: k, resource, oldValue, newValue }];
    if (type === 'CAMPAIGN_BUDGET') { const a = micros(get(oldR, 'campaign_budget.amount_micros')), b = micros(get(newR, 'campaign_budget.amount_micros')); return a > 0 && b > 0 && a !== b && campaignId ? ev('campaign_budget', String(a), String(b)) : []; } // both amounts known: a missing old amount is never read as €0
    if (type === 'CONVERSION_ACTION') { const a = str(get(oldR, 'conversion_action.status')).toLowerCase(), b = str(get(newR, 'conversion_action.status')).toLowerCase(); return a !== b && b ? ev('conversion_action', a, b, null) : []; }
    if (type === 'CAMPAIGN_CRITERION') { const neg = get(newR, 'campaign_criterion.negative'), text = str(get(newR, 'campaign_criterion.keyword.text')).toLowerCase().trim(); return (neg === true || str(neg) === 'true') && text && campaignId ? ev('negative_keyword', '', text) : []; }
    if (type === 'AD_GROUP_AD') return campaignId ? ev('ad', '', 'changed') : [];
    if (type === 'CAMPAIGN' && campaignId) {
      const t = (x: Row) => micros(get(x, 'campaign.target_cpa.target_cpa_micros')) || micros(get(x, 'campaign.maximize_conversions.target_cpa_micros')) || num(get(x, 'campaign.target_roas.target_roas')) || num(get(x, 'campaign.maximize_conversion_value.target_roas'));
      const out = []; if (t(oldR) !== t(newR) && t(newR) > 0) out.push(...ev('bid_target', t(oldR) ? String(t(oldR)) : '', String(t(newR))));
      const sa = str(get(oldR, 'campaign.status')).toLowerCase(), sb = str(get(newR, 'campaign.status')).toLowerCase(); if (sb && sa !== sb) out.push(...ev('campaign_status', sa, sb));
      return out;
    }
    return [];
  });
  return {
    client: { id: alias, name: str(name).slice(0, 280) || 'account', vertical, currency: 'EUR' as const, brandTerms: [] as string[] },
    campaigns, daily: [...dailyKey.values()], searchTerms: [...termKey.values()], conversionActions, ads: uniqueAds, changes, notes,
  };
}
