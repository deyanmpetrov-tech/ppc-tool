// A stand-in for a Google Analytics (GA4) MCP server, for tests only. Invented properties; speaks MCP over stdin/stdout.
// Answers run_report the way Google's analytics MCP server does (rows of dimension and metric values, snake_case),
// and records every call in the file named by MCP_FAKE_GA4_LOG.
import { appendFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
const day = (n) => new Date(Date.UTC(2026, 8, 30) - n * 86400000).toISOString().slice(0, 10).replace(/-/g, '');
const out = (m) => process.stdout.write(JSON.stringify(m) + '\n');
createInterface({ input: process.stdin }).on('line', (line) => {
  let m; try { m = JSON.parse(line); } catch { return; }
  if (m.method === 'initialize') return out({ jsonrpc: '2.0', id: m.id, result: { protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'fake-ga4', version: '0' } } });
  if (m.method === 'tools/list') return out({ jsonrpc: '2.0', id: m.id, result: { tools: [{ name: 'run_report', description: 'Run a GA4 report', inputSchema: { type: 'object' } }, { name: 'update_property', description: 'writes', inputSchema: { type: 'object' } }] } });
  if (m.method === 'tools/call') {
    if (process.env.MCP_FAKE_GA4_LOG) appendFileSync(process.env.MCP_FAKE_GA4_LOG, JSON.stringify(m.params) + '\n');
    const a = m.params.arguments ?? {}, prop = String(a.property_id ?? '');
    if (m.params.name !== 'run_report') return out({ jsonrpc: '2.0', id: m.id, result: { isError: true, content: [{ type: 'text', text: 'no such tool' }] } });
    if (prop === '999999999') return out({ jsonrpc: '2.0', id: m.id, result: { isError: true, content: [{ type: 'text', text: 'PERMISSION_DENIED on properties/999999999 G-ABCDE12345' }] } });
    const rows = []; for (let n = 0; n < 100; n++) rows.push({ dimension_values: [{ value: day(n) }], metric_values: [{ value: String(400 + n) }, { value: n < 5 ? '0' : '6' }] });
    rows.push({ dimension_values: [{ value: 'not a date' }], metric_values: [{ value: '1' }, { value: '1' }] }, { dimension_values: [{ value: day(1) }], metric_values: [{ value: '-5' }, { value: 'x' }] });
    out({ jsonrpc: '2.0', id: m.id, result: { content: [{ type: 'text', text: JSON.stringify({ dimension_headers: [{ name: 'date' }], metric_headers: [{ name: 'sessions' }, { name: 'keyEvents' }], rows, row_count: rows.length }) }] } });
  }
});
