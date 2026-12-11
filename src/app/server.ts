/**
 * Local, loopback-only server: serves the interface and a tiny API. It has no outbound network
 * code at all. The only state-changing request records a human decision in the local log.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFileSync } from 'node:fs';
import { timingSafeEqual } from 'node:crypto';
import { join } from 'node:path';
import type { Desk } from './service';

const STATIC: Record<string, [string, string]> = {
  '/': ['index.html', 'text/html; charset=utf-8'], '/app.js': ['app.js', 'text/javascript; charset=utf-8'], '/app.css': ['app.css', 'text/css; charset=utf-8'],
};
const HEADERS = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cache-control': 'no-store',
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" };

/**
 * token: when given, every request must carry it as the cookie set by opening /?k=<token> once (the link printed at start).
 * Other programs and users on this computer do not know it, so they can neither read the desk nor decide in it.
 */
export function startServer(desk: Desk, port: number, webDir: string, token: string | null = null) {
  const files = new Map(Object.entries(STATIC).map(([path, [f, type]]) => [path, { body: readFileSync(join(webDir, f), 'utf8'), type }])); // read once at start
  const hosts = new Set([`localhost:${port}`, `127.0.0.1:${port}`]);
  const send = (res: ServerResponse, code: number, body: string, type = 'application/json; charset=utf-8') => { res.writeHead(code, { ...HEADERS, 'content-type': type }); res.end(body); };
  const handle = (req: IncomingMessage, res: ServerResponse) => {
    const host = req.headers.host ?? '';
    // only this machine, only this exact address (blocks other websites and look-alike hosts)
    if (!hosts.has(host)) return send(res, 403, '{"error":"forbidden"}');
    if (token !== null) {
      const url = new URL(req.url ?? '/', 'http://x'), given = url.searchParams.get('k') ?? '';
      if (req.method === 'GET' && url.pathname === '/' && given.length === token.length && timingSafeEqual(Buffer.from(given), Buffer.from(token))) {
        res.writeHead(303, { ...HEADERS, 'set-cookie': `desk${port}=${token}; HttpOnly; SameSite=Strict; Path=/`, location: '/' }); return void res.end();
      }
      const cookie = (req.headers.cookie ?? '').split(';').map((c) => c.trim()).find((c) => c.startsWith(`desk${port}=`))?.slice(`desk${port}=`.length) ?? ''; // cookies ignore ports, so the name carries it: two desks on one machine do not log each other out
      if (cookie.length !== token.length || !timingSafeEqual(Buffer.from(cookie), Buffer.from(token))) return send(res, 403, 'Open the desk with the link that was printed when it started.', 'text/plain; charset=utf-8');
    }
    const path = (req.url ?? '/').split('?')[0]!;
    const file = req.method === 'GET' ? files.get(path) : undefined;
    if (file) return send(res, 200, file.body, file.type);
    if (req.method === 'GET' && path === '/api/vm') return send(res, 200, JSON.stringify(desk.view()));
    if (req.method === 'POST' && (path === '/api/decide' || path === '/api/goal' || path === '/api/reset')) {
      const origin = req.headers.origin, type = String(req.headers['content-type'] ?? '').split(';')[0]!.trim();
      if (req.headers['x-desk'] !== '1' || (origin !== undefined && origin !== `http://${host}`) || type !== 'application/json') return send(res, 403, '{"error":"forbidden"}');
      let body = ''; req.on('data', (c) => { body += c; if (body.length > 2000) req.destroy(); });
      req.on('end', () => {
        try { if (path === '/api/goal') desk.setGoal(JSON.parse(body)); else if (path === '/api/reset') desk.resetParam((JSON.parse(body) as { name?: unknown }).name); else desk.decide(JSON.parse(body)); send(res, 200, JSON.stringify(desk.view())); }
        catch (e) { send(res, 400, JSON.stringify({ error: e instanceof Error ? e.message.slice(0, 200) : 'bad request' })); }
      });
      return;
    }
    send(res, 404, '{"error":"not found"}');
  };
  const server = createServer((req, res) => { try { handle(req, res); } catch { try { send(res, 400, '{"error":"bad request"}'); } catch { /* connection already gone */ } } });
  server.on('clientError', (_e, socket) => { socket.destroy(); });
  server.listen(port, '127.0.0.1');
  return server;
}
