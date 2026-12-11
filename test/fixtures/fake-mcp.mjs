// A stand-in for a Google Ads MCP server, for tests only. Invented accounts; speaks MCP over stdin/stdout.
// It records every call it receives in the file named by FAKE_MCP_LOG, so tests can prove what was (not) asked.
import { appendFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
const day = (n) => new Date(Date.UTC(2026, 8, 30) - n * 86400000).toISOString().slice(0, 10); // asOf in tests: 2026-10-01
const ACCOUNTS = { '1111111111': { name: 'Invented Shop', currency: 'EUR', spend: 900 }, '2222222222': { name: 'Invented Dormant', currency: 'EUR', spend: 0 },
  '3333333333': { name: 'Invented Dollar Shop', currency: 'USD', spend: 500 }, '4444444444': { name: 'Invented Broken', currency: 'EUR', spend: 300, fail: true } };
function answer(customer, q) {
  const a = ACCOUNTS[customer];
  if (/FROM customer_client/.test(q)) return [...Object.keys(ACCOUNTS).map((id) => ({ customerClient: { id, descriptiveName: ACCOUNTS[id].name, currencyCode: ACCOUNTS[id].currency, manager: false, status: 'ENABLED' } })), { customerClient: { id: '9999999999', manager: true, status: 'ENABLED' } }];
  if (!a) throw new Error('unknown customer');
  if (/FROM customer /.test(q)) return a.spend ? [{ customer: { id: customer, descriptiveName: a.name, currencyCode: a.currency }, metrics: { costMicros: String(a.spend * 1e6) } }] : [{ customer: { id: customer, descriptiveName: a.name, currencyCode: a.currency }, metrics: { costMicros: '0' } }];
  if (a.fail) throw new Error('PERMISSION_DENIED for customer 444-444-4444 (developer token AbCdEfGhIjKlMnOpQrStUv)');
  if (/FROM campaign WHERE campaign.status/.test(q)) return [
    { campaign: { id: '20000000001', name: 'Brand "Search"', status: 'ENABLED', advertisingChannelType: 'SEARCH', biddingStrategyType: 'MAXIMIZE_CONVERSIONS', primaryStatusReasons: [] }, campaignBudget: { amountMicros: '30000000' } },
    { campaign: { id: '2000000002', name: 'Generic AW-123456789', status: 'ENABLED', advertisingChannelType: 'SEARCH', biddingStrategyType: 'TARGET_CPA', targetCpa: { targetCpaMicros: '25500000' }, primaryStatusReasons: ['BIDDING_STRATEGY_LEARNING'] }, campaignBudget: { amountMicros: '45000000' } },
    { campaign: { id: '2000000003', name: 'Video', status: 'ENABLED', advertisingChannelType: 'VIDEO' }, campaignBudget: { amountMicros: '10000000' } }];
  if (/segments.date, metrics.impressions/.test(q)) { const out = []; for (let n = 0; n < 100; n++) for (const [id, k] of [['20000000001', 1], ['2000000002', 2]])
    out.push({ campaign: { id }, segments: { date: day(n) }, metrics: { impressions: String(1000 * k), clicks: String(50 * k), costMicros: String(15e6 * k), conversions: 2.5 * k, conversionsValue: 180 * k, searchBudgetLostImpressionShare: 0.12 } }); return out; }
  if (/FROM search_term_view/.test(q)) return [
    { campaign: { id: '2000000002' }, searchTermView: { searchTerm: 'cheap shoes' }, metrics: { clicks: '40', costMicros: '22000000', conversions: 0 } },
    { campaign: { id: '2000000002' }, searchTermView: { searchTerm: 'Cheap Shoes' }, metrics: { clicks: '10', costMicros: '5000000', conversions: 1 } },
    { campaign: { id: '2000000002' }, searchTermView: { searchTerm: 'shoes ya29.a0AfH6SMBxsecrettoken' }, metrics: { clicks: '30', costMicros: '9000000', conversions: 0 } }];
  if (/FROM conversion_action/.test(q)) return [{ conversionAction: { id: '777', name: 'Purchase', status: 'ENABLED', primaryForGoal: true } }, { conversionAction: { id: '778', name: 'Old purchase', status: 'REMOVED', primaryForGoal: false } }];
  if (/FROM ad_group_ad/.test(q)) return [{ campaign: { id: '20000000001' }, adGroupAd: { ad: { id: '501' }, policySummary: { approvalStatus: 'APPROVED' } } },
    { campaign: { id: '2000000002' }, adGroupAd: { ad: { id: '502' }, policySummary: { approvalStatus: 'DISAPPROVED', policyTopicEntries: [{ topic: 'DESTINATION_NOT_WORKING' }] } } }];
  if (/FROM change_event/.test(q)) return [{ changeEvent: { changeDateTime: `${day(3)} 10:11:12.000000`, changeResourceType: 'CAMPAIGN_BUDGET', campaign: `customers/${customer}/campaigns/2000000002`, oldResource: { campaignBudget: { amountMicros: '30000000' } }, newResource: { campaignBudget: { amountMicros: '45000000' } } } },
    { changeEvent: { changeDateTime: `${day(2)} 09:00:00`, changeResourceType: 'CAMPAIGN_CRITERION', campaign: `customers/${customer}/campaigns/2000000002`, newResource: { campaignCriterion: { negative: true, keyword: { text: 'Free Shoes' } } } } }];
  throw new Error('query not understood');
}
const out = (m) => process.stdout.write(JSON.stringify(m) + '\n');
createInterface({ input: process.stdin }).on('line', (line) => {
  let m; try { m = JSON.parse(line); } catch { return; }
  if (m.method === 'initialize') return out({ jsonrpc: '2.0', id: m.id, result: { protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'fake', version: '0' } } });
  if (m.method === 'tools/list') return out({ jsonrpc: '2.0', id: m.id, result: { tools: [{ name: 'search', description: 'Run a GAQL query', inputSchema: { type: 'object', properties: { customer_id: { type: 'string' }, query: { type: 'string' } } } }, { name: 'update_campaign_budget', description: 'Changes a budget', inputSchema: { type: 'object' } }] } });
  if (m.method === 'tools/call') {
    if (process.env.FAKE_MCP_LOG) appendFileSync(process.env.FAKE_MCP_LOG, JSON.stringify(m.params) + '\n');
    try { const rows = answer(String(m.params.arguments.customer_id), String(m.params.arguments.query)); out({ jsonrpc: '2.0', id: m.id, result: { content: [{ type: 'text', text: JSON.stringify(rows) }] } }); }
    catch (e) { out({ jsonrpc: '2.0', id: m.id, result: { isError: true, content: [{ type: 'text', text: String(e.message) }] } }); }
  }
});
