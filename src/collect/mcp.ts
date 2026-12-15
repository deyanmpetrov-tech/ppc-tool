/**
 * A minimal client for a local MCP server over standard input/output (Model Context Protocol,
 * JSON-RPC 2.0, one message per line — modelcontextprotocol.io/specification).
 *
 * This is the ONLY place in the desk that starts another program. It starts exactly the command
 * the owner wrote in the local configuration, passes it no credentials (the MCP server keeps its
 * own login), and can only: list the server's tools, and call a tool. Which tools may be called
 * is decided by the caller's allow-list, checked here before anything is sent.
 */
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';

export interface ToolInfo { name: string; description?: string; inputSchema?: unknown }
export interface McpClient { tools(): Promise<ToolInfo[]>; call(tool: string, args: Record<string, unknown>): Promise<unknown>; close(): void }

export function connect(command: string, args: string[], allowedTools: readonly string[], timeoutMs = 120_000): McpClient {
  if (!/^[A-Za-z0-9_./@:\\ -]+$/.test(command)) throw new Error('the MCP command in the configuration contains unexpected characters');
  // no shell: the command and its arguments are passed as they are, never interpreted
  // only the variables a program needs to start, plus those a Google Ads / GA4 server reads its own credentials from:
  // other secrets in the owner's shell (cloud keys, the desk's own key) never reach a third-party program
  const env: NodeJS.ProcessEnv = {};
  for (const [k, v] of Object.entries(process.env)) if (/^(PATH|HOME|USER|LOGNAME|LANG|LC_[A-Z]+|TMPDIR|TEMP|TMP|SHELL|SYSTEMROOT|APPDATA|LOCALAPPDATA|USERPROFILE)$/.test(k) || /^(GOOGLE_|GA4_|MCP_)/.test(k)) env[k] = v;
  const child: ChildProcessWithoutNullStreams = spawn(command, args, { stdio: ['pipe', 'pipe', 'pipe'], shell: false, env });
  let nextId = 1, buffer = '', dead: Error | null = null;
  const waiting = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void; timer: NodeJS.Timeout }>();
  const fail = (e: Error) => { dead = e; for (const w of waiting.values()) { clearTimeout(w.timer); w.reject(e); } waiting.clear(); };
  child.on('error', (e) => fail(new Error(`could not start the MCP server: ${e.message}`)));
  child.on('exit', (code) => fail(new Error(`the MCP server stopped (code ${code ?? 'none'})`)));
  child.stderr.on('data', () => { /* the server's own log is not ours to keep: it may hold account details */ });
  child.stdout.setEncoding('utf8'); // a character split across two chunks is decoded whole
  child.stdout.on('data', (chunk: string) => {
    buffer += chunk; if (buffer.length > 200_000_000) { fail(new Error('the MCP server sent too much data')); child.kill(); return; }
    for (let nl = buffer.indexOf('\n'); nl >= 0; nl = buffer.indexOf('\n')) {
      const line = buffer.slice(0, nl).trim(); buffer = buffer.slice(nl + 1); if (!line) continue;
      let msg: { id?: number; result?: unknown; error?: { message?: string } };
      try { msg = JSON.parse(line); } catch { continue; } // not a protocol message
      const w = typeof msg.id === 'number' ? waiting.get(msg.id) : undefined; if (!w) continue;
      waiting.delete(msg.id!); clearTimeout(w.timer);
      if (msg.error) w.reject(new Error(String(msg.error.message ?? 'the MCP server reported an error').slice(0, 300))); else w.resolve(msg.result);
    }
  });
  const send = (method: string, params: unknown, expectReply = true): Promise<unknown> => new Promise((resolve, reject) => {
    if (dead) return reject(dead);
    const id = nextId++, message = expectReply ? { jsonrpc: '2.0', id, method, params } : { jsonrpc: '2.0', method, params };
    if (expectReply) waiting.set(id, { resolve, reject, timer: setTimeout(() => { waiting.delete(id); reject(new Error(`the MCP server did not answer "${method}" in time`)); fail(new Error('the MCP server did not answer in time')); try { child.kill(); } catch { /* gone */ } }, timeoutMs) });
    child.stdin.write(JSON.stringify(message) + '\n', (e) => { if (e) reject(e); else if (!expectReply) resolve(undefined); });
  });
  const ready = send('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'ppc-decision-desk', version: '0.1.0' } })
    .then(() => send('notifications/initialized', {}, false));
  ready.catch(() => { /* reported by whichever call is waiting on it */ });
  return {
    async tools() { await ready; const r = await send('tools/list', {}) as { tools?: ToolInfo[] }; return r.tools ?? []; },
    async call(tool, args) {
      if (!allowedTools.includes(tool)) throw new Error(`refused: tool "${tool}" is not on the read-only allow-list`);
      await ready; const r = await send('tools/call', { name: tool, arguments: args }) as { isError?: boolean; content?: { text?: string }[] };
      if (r?.isError) throw new Error(String(r.content?.[0]?.text ?? 'the tool reported an error').slice(0, 300));
      return r;
    },
    close() { try { child.stdin.end(); child.kill(); } catch { /* already gone */ } },
  };
}
