// Shared helpers for browser scripts: find Playwright, start the desk server on practice data in a temp folder.
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const req = createRequire(import.meta.url);
let pw; try { pw = req('playwright'); } catch { pw = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright'); }
export const chromium = pw.chromium;
export async function startDesk(extra = []) {
  const token = Array.from({ length: 24 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
  const port = 4200 + Math.floor(Math.random() * 500), dir = mkdtempSync(join(tmpdir(), 'desk-'));
  const child = spawn('npx', ['tsx', 'src/cli.ts', 'serve', '--port', String(port), '--data', dir, ...extra], { stdio: ['ignore', 'pipe', 'inherit'], detached: true, env: { ...process.env, PPC_DESK_KEYS: mkdtempSync(join(tmpdir(), 'desk-keys-')), PPC_DESK_TOKEN: token } });
  await new Promise((res, rej) => { child.stdout.on('data', (d) => { if (String(d).includes('http://127.0.0.1')) res(); }); child.on('exit', () => rej(new Error('server exited'))); });
  const stop = () => { try { process.kill(-child.pid); } catch { child.kill(); } };
  process.on('exit', stop); process.on('SIGTERM', () => { stop(); process.exit(1); }); process.on('SIGINT', () => { stop(); process.exit(1); });
  const base = `http://127.0.0.1:${port}`;
  /** gives a browser context the key that opening the printed start link would store in the tab */
  // only on this desk's own address: two desks in one browser context must not overwrite each other's key
  const admit = (ctx) => ctx.addInitScript(([k, p]) => { try { if (location.port === p) sessionStorage.setItem('desk.key', k); } catch { /* ignore */ } }, [token, String(port)]);
  return { base, dir, stop, token, admit };
}
