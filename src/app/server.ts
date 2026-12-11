/**
 * Local, loopback-only server: serves the interface and a tiny API. It has no outbound network
 * code at all. The only state-changing request records a human decision in the local log.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Desk } from './service';

const STATIC: Record<string, [string, string]> = {
  '/': ['index.html', 'text/html; charset=utf-8'], '/app.js': ['app.js', 'text/javascript; charset=utf-8'], '/app.css': ['app.css', 'text/css; charset=utf-8'],
};
const HEADERS = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cache-control': 'no-store',
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" };

export function startServer(desk: Desk, port: number, webDir: string) {
  const send = (res: ServerResponse, code: number, body: string, type = 'application/json; charset=utf-8') => { res.writeHead(code, { ...HEADERS, 'content-type': type }); res.end(body); };
  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    const host = req.headers.host ?? '', url = new URL(req.url ?? '/', 'http://localhost');
    // only this machine, only this origin (blocks other websites from talking to the desk)
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return send(res, 403, '{"error":"forbidden"}');
    if (req.method === 'GET' && STATIC[url.pathname]) { const [f, type] = STATIC[url.pathname]!; return send(res, 200, readFileSync(join(webDir, f), 'utf8'), type); }
    if (req.method === 'GET' && url.pathname === '/api/vm') return send(res, 200, JSON.stringify(desk.view()));
    if (req.method === 'POST' && url.pathname === '/api/decide') {
      const origin = req.headers.origin;
      if (req.headers['x-desk'] !== '1' || (origin && origin !== `http://${host}`) || !String(req.headers['content-type']).startsWith('application/json')) return send(res, 403, '{"error":"forbidden"}');
      let body = ''; req.on('data', (c) => { body += c; if (body.length > 2000) req.destroy(); });
      req.on('end', () => {
        try { desk.decide(JSON.parse(body)); send(res, 200, JSON.stringify(desk.view())); }
        catch (e) { send(res, 400, JSON.stringify({ error: e instanceof Error ? e.message.slice(0, 200) : 'bad request' })); }
      });
      return;
    }
    send(res, 404, '{"error":"not found"}');
  });
  server.listen(port, '127.0.0.1');
  return server;
}
