// Screenshots of the interface on practice data. Usage: node scripts/shots.mjs [outDir] [scale]
import { chromium, startDesk } from './lib.mjs';
import { readdirSync, unlinkSync } from 'node:fs';
const out = process.argv[2] ?? 'docs/screens', scale = Number(process.argv[3] ?? 2);
for (const f of readdirSync(out)) if (f.endsWith('.png')) unlinkSync(`${out}/${f}`); // never leave a screenshot of an older state behind
// full-page pictures are for reading: nothing may stay pinned across the middle of them
const flat = (page) => page.evaluate(() => document.documentElement.setAttribute('data-flat', '')); // the page's own stylesheet un-pins everything for [data-flat] (inline styles are blocked by the page's security policy)
const desk = await startDesk(), quiet = await startDesk(['--quiet', '--day', '110']), watch = await startDesk(['--seed', '5', '--day', '156']); // a day on which one client shows "Counting? Check"
const browser = await chromium.launch(); const errors = [];
for (const theme of ['light', 'dark']) for (const lang of ['bg', 'en']) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: scale, colorScheme: theme });
  await desk.admit(ctx); await quiet.admit(ctx); await watch.admit(ctx);
  const page = await ctx.newPage(); page.setDefaultTimeout(30000); // the first page waits for both practice desks to compute their morning
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(String(e)));
  const shot = async (base, hash, name, full = false) => { await page.goto(`${base}/?lang=${lang}&theme=${theme}${hash}`); await page.waitForSelector('h1'); if (full) await flat(page); await page.screenshot({ path: `${out}/${name}-${theme}-${lang}.png`, fullPage: full }); };
  await shot(desk.base, '', 'today');
  if (theme === 'light') {
    await shot(desk.base, '#/clients', 'clients', true);
    { await page.goto(`${desk.base}/?lang=${lang}&theme=light#/clients`); await page.waitForSelector('table.clients');
      const quietRow = page.locator('table.clients tbody tr').filter({ has: page.locator('td.num:nth-last-child(2):not(.need)') }).first(), noGoal = page.locator('table.clients tbody tr', { has: page.locator('.chip.warn') }).first();
      await quietRow.locator('a').first().click(); await page.waitForSelector('.clientdetail'); await flat(page); await page.screenshot({ path: `${out}/client-nothing-proposed-${lang}.png`, fullPage: true });
      await page.goto(`${desk.base}/?lang=${lang}&theme=light#/clients`); await page.waitForSelector('table.clients');
      if (await noGoal.count()) { await noGoal.locator('a').first().click(); await page.waitForSelector('.clientdetail'); await flat(page); await page.screenshot({ path: `${out}/client-no-goal-${lang}.png`, fullPage: true }); } } await shot(desk.base, '#/followed', 'followed', true); await shot(quiet.base, '', 'quiet');
    await page.goto(`${desk.base}/?lang=${lang}&theme=light`); await page.waitForSelector('.mini');
    const n = await page.locator('.mini').count();
    for (let i = 0; i < n; i++) { await page.locator('.mini').nth(i).click(); await page.waitForTimeout(100); await page.locator('details.more summary').click(); await page.locator('[data-act="evidence"]').click(); await flat(page);
      await page.screenshot({ path: `${out}/card${i + 1}-${lang}.png`, fullPage: true }); await page.reload(); await page.waitForSelector('.mini'); }
    // the "Counting? Check" mark on Clients, and the box with the short test on that client's page
    await page.goto(`${watch.base}/?lang=${lang}&theme=light#/clients`); await page.waitForSelector('table.clients');
    await flat(page); await page.screenshot({ path: `${out}/clients-counting-check-${lang}.png`, fullPage: true }); // the mark itself, in the Clients list
    { const row = page.locator('table.clients tbody tr', { has: page.locator('.chip.watch') }).first();
      if (await row.count()) { await row.locator('a').first().click(); await page.waitForSelector('.clientdetail .watchbox'); await flat(page); await page.screenshot({ path: `${out}/client-counting-check-${lang}.png`, fullPage: true }); }
      else errors.push('no client with the counting check on the watch practice day'); }
    // a decided card: what the junior sees after "I will do this", with the Undo button (then undone, so the next language starts clean)
    await page.goto(`${desk.base}/?lang=${lang}&theme=light`); await page.waitForSelector('.mini');
    await page.locator('.mini').first().click(); await page.locator('.card [data-act="approve"]').first().click(); await page.waitForSelector('.card [data-act="undo"]');
    await flat(page); await page.screenshot({ path: `${out}/decided-${lang}.png`, fullPage: true });
    await page.locator('.card [data-act="undo"]').first().click(); await page.waitForSelector('.card [data-act="approve"]');
  }
  await ctx.close();
}
await browser.close(); desk.stop(); quiet.stop(); watch.stop();
console.log(errors.length ? 'CONSOLE ERRORS:\n' + errors.join('\n') : 'no console errors');
