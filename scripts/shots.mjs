// Screenshots of every prototype, light and dark. Usage: node scripts/shots.mjs [outDir] [scale]
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
// Playwright may be installed globally (as in the build environment) or locally.
const req = createRequire(import.meta.url);
let pw; try { pw = req('playwright'); } catch { pw = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright'); }
const { chromium } = pw;
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const out = process.argv[2] ?? 'docs/checkpoint-b', scale = Number(process.argv[3] ?? 1);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  try { const f = join('prototypes', new URL(req.url, 'http://x').pathname); res.writeHead(200, { 'content-type': types[extname(f)] ?? 'text/plain' }); res.end(readFileSync(f)); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const base = `http://localhost:${server.address().port}`;
const browser = await chromium.launch();
const errors = [];
for (const theme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: scale, colorScheme: theme });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(String(e)));
  for (const u of ['a', 'b', 'c', 'd', 'e']) {
    await page.goto(`${base}/ui-${u}.html?fresh=1&lang=bg&theme=${theme}`); await page.waitForSelector('h1');
    if (u === 'c') { await page.locator('tr[data-client] .link').first().click(); await page.waitForSelector('tr.expand'); }
    if (u === 'd') { await page.locator('.col .mini').first().click(); await page.waitForSelector('.drawer'); }
    await page.screenshot({ path: `${out}/${u}-${theme}-bg.png` });
  }
  if (theme === 'light') {
    await page.goto(`${base}/ui-a.html?fresh=1&lang=en&theme=light`); await page.waitForSelector('h1'); await page.screenshot({ path: `${out}/a-light-en.png`, fullPage: true });
    await page.goto(`${base}/ui-a.html?fresh=1&lang=bg&theme=light&data=quiet`); await page.waitForSelector('h1'); await page.screenshot({ path: `${out}/quiet-day-bg.png` });
    await page.goto(`${base}/ui-a.html?fresh=1&lang=bg&theme=light#/clients`); await page.waitForSelector('table'); await page.screenshot({ path: `${out}/clients-bg.png` });
    await page.goto(`${base}/ui-a.html?fresh=1&lang=bg&theme=light#/followed`); await page.waitForSelector('table'); await page.screenshot({ path: `${out}/followed-bg.png`, fullPage: true });
  }
  await ctx.close();
}
await browser.close(); server.close();
console.log(errors.length ? 'CONSOLE ERRORS:\n' + errors.join('\n') : 'no console errors');
