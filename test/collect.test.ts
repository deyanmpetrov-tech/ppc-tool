import { describe, it, expect } from 'vitest';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { queries, toGaql, assertReadOnly, get, rowsOf, mapAccount } from '../src/collect/gaql';
import { connect } from '../src/collect/mcp';
import { LiveCollector, CollectorConfig, aliasOf, aliasSalt, probeTools, shapeOf } from '../src/collect/live';
import { runEngine } from '../src/engine/run';
import { defaultParams } from '../src/engine/params';
import { provisionalGoal } from '../src/engine/plan';

const ASOF = '2026-10-01', FAKE = ['test/fixtures/fake-mcp.mjs'];
const cfg = (extra: Record<string, unknown> = {}) => CollectorConfig.parse({ ads: { command: 'node', args: FAKE, tool: 'search', mode: 'gaql', managerId: '999-999-9999', ...extra } });

describe('questions the desk may ask', () => {
  it('are all plain read queries, and anything else is refused before it is sent', () => {
    for (const q of Object.values(queries(ASOF))) expect(assertReadOnly(toGaql(q))).toMatch(/^SELECT /);
    for (const bad of ['UPDATE campaign SET x', 'SELECT campaign.id FROM campaign; DROP', 'select campaign.id from campaign', "SELECT campaign.id FROM campaign WHERE campaign.name = 'x'; y", 'SELECT * FROM campaign', ''])
      expect(() => assertReadOnly(bad), bad).toThrow(/refused/);
  });
  it('rows are read the same in camelCase, snake_case and flat shapes', () => {
    for (const row of [{ campaign: { targetCpa: { targetCpaMicros: '5000000' } } }, { campaign: { target_cpa: { target_cpa_micros: 5000000 } } }, { 'campaign.target_cpa.target_cpa_micros': '5000000' }])
      expect(Number(get(row, 'campaign.target_cpa.target_cpa_micros'))).toBe(5000000);
    const rows = [{ a: 1 }];
    for (const shape of [{ content: [{ type: 'text', text: JSON.stringify(rows) }] }, { structuredContent: { results: rows } }, { content: [{ type: 'text', text: JSON.stringify({ rows }) }] }, rows]) expect(rowsOf(shape)).toEqual(rows);
    expect(() => rowsOf({ content: [{ type: 'text', text: 'Error: quota' }] })).toThrow();
    expect(rowsOf({ content: [{ type: 'text', text: '[]' }] })).toEqual([]);
  });
  it('one account maps to schema rows: money in euro, search terms merged per campaign, other campaign kinds left out', () => {
    const m = mapAccount('acc-abc', 'Shop', 'ecommerce', ASOF, {
      campaigns: [{ 'campaign.id': '11', 'campaign.name': 'A', 'campaign.status': 'ENABLED', 'campaign.advertising_channel_type': 'SEARCH', 'campaign.bidding_strategy_type': 'MAXIMIZE_CONVERSION_VALUE', 'campaign.maximize_conversion_value.target_roas': 4.5, 'campaign_budget.amount_micros': '12340000' },
        { 'campaign.id': '12', 'campaign.status': 'ENABLED', 'campaign.advertising_channel_type': 'DISPLAY' }],
      daily: [{ 'campaign.id': '11', 'segments.date': '2026-09-30', 'metrics.impressions': '10', 'metrics.clicks': '3', 'metrics.cost_micros': '1500000', 'metrics.conversions': 0.5, 'metrics.conversions_value': 20 },
        { 'campaign.id': '11', 'segments.date': '2026-10-01', 'metrics.clicks': '9' }, { 'campaign.id': '12', 'segments.date': '2026-09-30', 'metrics.clicks': '9' }],
      terms: [{ 'campaign.id': '11', 'search_term_view.search_term': 'Red Shoes', 'metrics.clicks': '2', 'metrics.cost_micros': '1000000' }, { 'campaign.id': '11', 'search_term_view.search_term': 'red shoes', 'metrics.clicks': '3', 'metrics.cost_micros': '500000' }],
      conversionActions: [], ads: [], changes: [] });
    expect(m.campaigns).toHaveLength(1); expect(m.campaigns[0]).toMatchObject({ dailyBudget: 12.34, bidStrategy: 'target_roas', bidTarget: 4.5, status: 'enabled' });
    expect(m.daily).toEqual([{ date: '2026-09-30', clientId: 'acc-abc', campaignId: m.campaigns[0]!.id, impressions: 10, clicks: 3, cost: 1.5, conversions: 0.5, convValue: 20, lostIsBudget: null }]);
    expect(m.searchTerms).toHaveLength(1); expect(m.searchTerms[0]).toMatchObject({ term: 'red shoes', clicks: 5, cost: 1.5 });
    expect(m.notes.join(' ')).toMatch(/1 campaigns/);
  });
});

describe('talking to a local MCP server', () => {
  it('only tools on the allow-list can be called; the probe lists tools without calling any', async () => {
    const log = join(mkdtempSync(join(tmpdir(), 'mcp-')), 'calls.log');
    process.env.FAKE_MCP_LOG = log;
    const tools = await probeTools('node', FAKE); expect(tools.map((t) => t.name)).toEqual(['search', 'update_campaign_budget']);
    const c = connect('node', FAKE, ['search']);
    await expect(c.call('update_campaign_budget', { amount: 1 })).rejects.toThrow(/allow-list/);
    c.close(); expect(existsSync(log)).toBe(false); // nothing reached the server
    expect(() => connect('node; rm -rf /', [], [])).toThrow(/unexpected characters/);
    expect(JSON.stringify(shapeOf({ content: [{ type: 'text', text: JSON.stringify([{ campaign: { id: '123', name: 'Secret client' } }]) }] }))).not.toMatch(/Secret client|123/);
  });
  it('reads only euro accounts with spend, keeps going when one account fails, and never lets an account number or a secret through', async () => {
    const log = join(mkdtempSync(join(tmpdir(), 'mcp-')), 'calls.log'); process.env.FAKE_MCP_LOG = log;
    const salt = aliasSalt(mkdtempSync(join(tmpdir(), 'keys-'))), col = new LiveCollector(cfg(), salt);
    const snap = await col.fetchSnapshot(ASOF), text = JSON.stringify(snap);
    const shop = aliasOf(salt, '1111111111'), broken = aliasOf(salt, '4444444444');
    expect(snap.clients.map((c) => c.id).sort()).toEqual([shop, broken].sort());
    expect(col.accounts.map((a) => a.note)).toEqual(['read', 'no spend in the last 30 days: not read', 'currency USD: not read yet (euro accounts only)', expect.stringMatching(/^failed/)]);
    expect(snap.sources.find((s) => s.clientId === broken)).toMatchObject({ ok: false }); expect(snap.sources.find((s) => s.clientId === shop)!.ok).toBe(true);
    for (const leak of ['1111111111', '4444444444', '444-444-4444', '9999999999', 'AbCdEfGhIjKlMnOpQrStUv', 'AW-123456789', 'ya29', '20000000001', '2000000002']) expect(text, leak).not.toContain(leak);
    expect(snap.campaigns).toHaveLength(2); expect(snap.campaigns.find((k) => k.bidTarget === 25.5)).toMatchObject({ learning: true, bidStrategy: 'target_cpa', dailyBudget: 45 });
    expect(snap.campaigns[0]!.name).not.toMatch(/"/); expect(snap.daily).toHaveLength(200);
    expect(snap.searchTerms.map((t) => t.term)).toEqual(['cheap shoes']); expect(snap.searchTerms[0]).toMatchObject({ clicks: 50, conversions: 1 });
    expect(snap.ads.find((a) => a.approval === 'disapproved')!.topic).toBe('DESTINATION_NOT_WORKING');
    expect(snap.changes.map((c) => [c.resource, c.oldValue, c.newValue])).toEqual([['campaign_budget', '30', '45'], ['negative_keyword', '', 'free shoes']]);
    // every call that reached the server was a read through the one allowed tool
    const calls = readFileSync(log, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(calls.length).toBeGreaterThan(8); expect(calls.every((c) => c.name === 'search' && /^SELECT /.test(c.arguments.query))).toBe(true);
    // the desk runs on it: a shop with no plan gets a provisional goal from its own figures, and the engine does not throw
    const g = provisionalGoal(snap, shop, defaultParams()); expect(g.goal).toMatchObject({ kind: 'roas', status: 'provisional' });
    const r = runEngine(snap, [g.goal!], defaultParams()); expect(r.clients).toHaveLength(2);
  }, 30_000);
  it('a server that cannot be started or does not answer gives a plain error, not a hang', async () => {
    const col = new LiveCollector(cfg({ command: 'definitely-not-a-program' }), 'a'.repeat(32));
    await expect(col.fetchSnapshot(ASOF)).rejects.toThrow(/MCP server/);
  });
});
