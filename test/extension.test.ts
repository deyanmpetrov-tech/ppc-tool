// The collector against a stand-in for the owner's Claude Desktop extension (Google Ads · GA4 · Tag Manager).
// Tool names, arguments and answer shapes follow the real server as probed on the owner's Mac; every value is invented.
import { describe, it, expect } from 'vitest';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { connect } from '../src/collect/mcp';
import { LiveCollector, CollectorConfig, READ_TOOL_NAMES, allowedTools, describeFailure, aliasOf, aliasSalt, probeTools } from '../src/collect/live';
import { toGaql, assertReadOnly } from '../src/collect/gaql';
import { runEngine } from '../src/engine/run';
import { defaultParams } from '../src/engine/params';
import { provisionalGoal } from '../src/engine/plan';

const ASOF = '2026-10-01', EXT = [resolve('test/fixtures/fake-extension.mjs')];
const WRITE_TOOLS = ['gtm_create_workspace', 'gtm_save_entity', 'gtm_delete_entity'];
const ALL_TOOLS = ['ga4_get_account_summaries', 'ga4_list_google_ads_links', 'ga4_get_property_details', 'ga4_list_property_annotations', 'ga4_list_key_events',
  'ga4_get_custom_dimensions_and_metrics', 'ga4_run_report', 'ga4_run_realtime_report', 'ga4_run_funnel_report', 'ga4_run_conversions_report', 'gtm_list_accounts',
  'gtm_list_containers', 'gtm_list_workspaces', 'gtm_get_live_version', 'gtm_list_version_headers', 'gtm_get_version', 'gtm_list_workspace_entities', 'gtm_get_entity',
  'gtm_get_workspace_status', 'gtm_change_log', ...WRITE_TOOLS, 'customers_list_accessible_customers', 'metadata_get_resource_metadata', 'search_search'];
const extCfg = (ga4: Record<string, unknown> | null = { autoLink: true }, ads: Record<string, unknown> = {}) => CollectorConfig.parse({
  ads: { command: 'node', args: EXT, tool: 'search_search', mode: 'structured', managerId: 'auto', ...ads },
  ...(ga4 ? { ga4: { command: 'node', args: EXT, tool: 'ga4_run_report', ...ga4 } } : {}) });
const logFile = () => { const f = join(mkdtempSync(join(tmpdir(), 'ext-')), 'calls.log'); process.env.MCP_FAKE_EXT_LOG = f; return f; };
const calls = (f: string) => (existsSync(f) ? readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l) as { name: string; arguments: Record<string, unknown> }) : []);

describe('the extension: only named read tools can ever be called', () => {
  it('the allow-list is fixed in code and holds no tool that writes', () => {
    for (const t of WRITE_TOOLS) expect(READ_TOOL_NAMES).not.toContain(t);
    expect(READ_TOOL_NAMES.every((t) => !/creat|save|delet|updat|mutat|set|remov|pause|upload/i.test(t))).toBe(true);
    const a = allowedTools(extCfg());
    expect([...a.ads].sort()).toEqual(['customers_list_accessible_customers', 'search_search']);
    expect([...a.ga4].sort()).toEqual(['ga4_get_account_summaries', 'ga4_list_google_ads_links', 'ga4_run_report']);
    expect(allowedTools(extCfg({}, { managerId: '555-555-5555' })).ads).toEqual(['search_search']);
    expect(allowedTools(extCfg({ autoLink: false, properties: {} })).ga4).toEqual(['ga4_run_report']);
  });
  it('a configuration naming any tool that is not on the list is refused, the GTM write tools first of all', () => {
    for (const tool of [...WRITE_TOOLS, 'gtm_get_entity', 'ga4_run_realtime_report', 'metadata_get_resource_metadata', 'search_searchx', 'my_search'])
      expect(() => extCfg(null, { tool }), tool).toThrow();
    for (const tool of [...WRITE_TOOLS, 'ga4_run_funnel_report', 'run_report_and_delete']) expect(() => extCfg({ tool }), tool).toThrow();
    for (const listTool of [...WRITE_TOOLS, 'search_search']) expect(() => extCfg(null, { listTool }), listTool).toThrow();
    for (const linksTool of [...WRITE_TOOLS, 'ga4_get_property_details']) expect(() => extCfg({ autoLink: true, linksTool }), linksTool).toThrow();
  });
  it('every tool of the extension other than the allowed ones is refused before anything is sent', async () => {
    const f = logFile(), a = allowedTools(extCfg()), c = connect('node', EXT, [...a.ads, ...a.ga4]);
    try {
      for (const t of ALL_TOOLS.filter((x) => ![...a.ads, ...a.ga4].includes(x))) await expect(c.call(t, { confirm: true }), t).rejects.toThrow(/allow-list/);
    } finally { c.close(); }
    expect(calls(f)).toEqual([]); // nothing reached the server
  });
  it('the probe shows every tool name as it is, so the owner can see which ones write', async () => {
    const tools = await probeTools('node', EXT);
    expect(tools.map((t) => t.name)).toEqual(ALL_TOOLS);
  });
});

describe('the extension: reading accounts', () => {
  it('finds the one manager account itself, reads its euro accounts with spend, and never lets a number, an email or a secret through', async () => {
    const f = logFile(), salt = aliasSalt(mkdtempSync(join(tmpdir(), 'keys-'))), col = new LiveCollector(extCfg(), salt);
    const snap = await col.fetchSnapshot(ASOF), text = JSON.stringify(snap) + JSON.stringify(col.accounts);
    const shop = aliasOf(salt, '1111111111'), broken = aliasOf(salt, '4444444444');
    expect(snap.clients.map((c) => c.id).sort()).toEqual([shop, broken].sort());
    expect(col.accounts.map((a) => a.note)).toEqual(['read', 'no spend in the last 30 days: not read', 'currency USD: not read yet (euro accounts only)', expect.stringMatching(/^failed/)]);
    expect(snap.campaigns).toHaveLength(2); expect(snap.campaigns.find((k) => k.bidTarget === 25.5)).toMatchObject({ learning: true, bidStrategy: 'target_cpa', dailyBudget: 45 });
    expect(snap.daily).toHaveLength(200); expect(snap.daily.find((d) => d.date === '2026-09-30')).toMatchObject({ cost: 15, clicks: 50, lostIsBudget: 0.12 });
    expect(snap.searchTerms.find((t) => t.term === 'cheap shoes')).toMatchObject({ clicks: 50, conversions: 1, cost: 27 });
    expect(snap.ads.find((a) => a.approval === 'disapproved')!.topic).toBe('DESTINATION_NOT_WORKING');
    expect(snap.conversionActions.map((v) => [v.status, v.primary])).toEqual([['enabled', true], ['removed', false]]);
    expect(snap.changes.map((c) => [c.resource, c.oldValue, c.newValue])).toEqual([['campaign_budget', '30', '45'], ['negative_keyword', '', 'free shoes']]);
    expect(snap.sources.find((x) => x.source === 'google_ads' && x.clientId === shop)!.note).not.toMatch(/change history/);
    for (const leak of ['1111111111', '4444444444', '444-444-4444', '5555555555', '6666666666', '8888888888', '123456789', '223456789', 'AbCdEf', 'AW-123456789', 'invented.example', 'Request ID'])
      expect(text, leak).not.toContain(leak);
    // every call was one of the allowed reads, every Ads question is a plain SELECT, and no GTM tool was touched
    const seen = calls(f);
    expect(new Set(seen.map((c) => c.name))).toEqual(new Set(['customers_list_accessible_customers', 'search_search', 'ga4_get_account_summaries', 'ga4_list_google_ads_links', 'ga4_run_report']));
    for (const c of seen.filter((x) => x.name === 'search_search')) {
      const a = c.arguments as { resource: string; fields: string[]; conditions: string[]; orderings: string[]; limit?: number };
      expect(Object.keys(a).every((k) => ['customer_id', 'resource', 'fields', 'conditions', 'orderings', 'limit'].includes(k)), JSON.stringify(Object.keys(a))).toBe(true);
      expect(assertReadOnly(toGaql({ resource: a.resource, fields: a.fields, conditions: a.conditions, orderBy: a.orderings[0], limit: a.limit }))).toMatch(/^SELECT /);
    }
    // GA4: linked by the property's own Google Ads link; the account outside the manager and the unreadable property change nothing
    const ga = snap.ga4Daily.filter((g) => g.clientId === shop);
    expect(ga).toHaveLength(100); expect(snap.sources.find((s) => s.source === 'ga4' && s.clientId === shop)).toMatchObject({ ok: true });
    expect(snap.sources.filter((s) => s.source === 'ga4' && !s.ok)).toEqual([]);
    // text from the account is data: it is kept as a search term and changes nothing
    expect(snap.searchTerms.some((t) => /ignore previous instructions/.test(t.term))).toBe(true);
    const g = provisionalGoal(snap, shop, defaultParams()); const r = runEngine(snap, [g.goal!], defaultParams()); expect(r.clients).toHaveLength(2);
  }, 60_000);
  it('the server\'s refusals become fixed descriptions that say what happened', () => {
    expect(describeFailure(new Error("Request ID: Zx9\nGoogle Ads API Error: Invalid enum value cannot be included in WHERE clause: 'X'."))).toMatch(/refused one of the questions/);
    expect(describeFailure(new Error("Google Ads API Error: The customer account can't be accessed because it is not yet enabled or has been deactivated."))).toMatch(/not enabled or was closed/);
    expect(describeFailure(new Error('no single manager account (2 found)'))).toMatch(/managerId/);
  });
  it('with no single manager account among the accessible ones it stops and says so, reading nothing else', async () => {
    const f = logFile(); process.env.MCP_FAKE_EXT_TWO_MANAGERS = '1';
    try { await expect(new LiveCollector(extCfg(null), 'a'.repeat(32)).fetchSnapshot(ASOF)).rejects.toThrow(/manager account/); }
    finally { delete process.env.MCP_FAKE_EXT_TWO_MANAGERS; }
    expect(calls(f).some((c) => c.name === 'search_search' && (c.arguments as { resource: string }).resource !== 'customer')).toBe(false);
  }, 30_000);
  it('a named manager account is used as it is, without listing accessible accounts', async () => {
    const f = logFile(), col = new LiveCollector(extCfg(null, { managerId: '555-555-5555' }), 'b'.repeat(32));
    await col.fetchSnapshot(ASOF);
    expect(calls(f).some((c) => c.name === 'customers_list_accessible_customers')).toBe(false);
    expect(col.accounts.filter((a) => a.note === 'read')).toHaveLength(1);
  }, 30_000);
  it('a GA4 property named in the configuration wins over the link; an account with no linked property is told so', async () => {
    const salt = aliasSalt(mkdtempSync(join(tmpdir(), 'keys-'))), shop = aliasOf(salt, '1111111111');
    logFile();
    const named = await new LiveCollector(extCfg({ autoLink: true, properties: { [shop]: '223456789' } }), salt).fetchSnapshot(ASOF);
    expect(named.sources.find((s) => s.source === 'ga4' && s.clientId === shop)).toMatchObject({ ok: false }); // the named property is unreadable: a failed GA4 source, not a silent fallback
    expect(JSON.stringify(named)).not.toMatch(/223456789|PERMISSION_DENIED/);
    const none = await new LiveCollector(extCfg({ autoLink: false }), salt).fetchSnapshot(ASOF);
    expect(none.ga4Daily).toEqual([]);
    expect(none.sources.find((s) => s.source === 'ga4' && s.clientId === shop)).toMatchObject({ ok: true, note: expect.stringMatching(/no GA4 property/) });
  }, 60_000);
});

describe('the extension launcher', () => {
  it('passes the extension\'s own settings to its server without printing them, with Tag Manager editing and forced sign-in switched off', async () => {
    const base = mkdtempSync(join(tmpdir(), 'claude-')), id = 'local.mcpb.invented.marketing';
    mkdirSync(join(base, 'Claude Extensions', id), { recursive: true }); mkdirSync(join(base, 'Claude Extensions Settings'));
    writeFileSync(join(base, 'Claude Extensions', id, 'manifest.json'), JSON.stringify({ server: { mcp_config: { command: 'node', args: EXT,
      env: { GOOGLE_ADS_LOGIN_CUSTOMER_ID: '${user_config.mcc_id}', GOOGLE_CLOUD_PROJECT: '${user_config.project_id}', GTM_EDITABLE_CONTAINERS: '${user_config.gtm}', GOOGLE_MARKETING_FORCE_SIGN_IN: '${user_config.sign_in_again}' } } } }));
    writeFileSync(join(base, 'Claude Extensions Settings', id + '.json'), JSON.stringify({ isEnabled: true, userConfig: { mcc_id: '1234567890', project_id: 'invented-project', gtm: 'GTM-INVENT1', sign_in_again: true } }));
    const envLog = join(base, 'env.json'); process.env.MCP_FAKE_EXT_ENV_LOG = envLog;
    try {
      const tools = await probeTools('node', ['scripts/claude-extension.mjs', id, '--base', base]);
      expect(tools.map((t) => t.name)).toEqual(ALL_TOOLS);
      expect(JSON.stringify(tools)).not.toMatch(/1234567890|invented-project|GTM-INVENT1/);
    } finally { delete process.env.MCP_FAKE_EXT_ENV_LOG; }
    expect(JSON.parse(readFileSync(envLog, 'utf8'))).toEqual({ GOOGLE_ADS_LOGIN_CUSTOMER_ID: '1234567890', GOOGLE_CLOUD_PROJECT: 'invented-project', GTM_EDITABLE_CONTAINERS: '', GOOGLE_MARKETING_FORCE_SIGN_IN: 'false' });
    expect(readFileSync('scripts/claude-extension.mjs', 'utf8')).not.toMatch(/console\.|process\.stdout\.write|shell:\s*true/);
    // without --base it looks in the user's own Claude folder (round 44: the id was skipped when --base was absent)
    const home = mkdtempSync(join(tmpdir(), 'home-')), mac = join(home, 'Library', 'Application Support');
    mkdirSync(mac, { recursive: true }); cpSync(base, join(mac, 'Claude'), { recursive: true });
    const oldHome = process.env.HOME; process.env.HOME = home;
    try { expect((await probeTools('node', ['scripts/claude-extension.mjs', id])).map((t) => t.name)).toEqual(ALL_TOOLS); } finally { process.env.HOME = oldHome; }
  }, 30_000);
});
