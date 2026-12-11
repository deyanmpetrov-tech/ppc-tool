// Screenshots of the interface on practice data. Usage: node scripts/shots.mjs [outDir] [scale]
import { chromium, startDesk } from './lib.mjs';
const out = process.argv[2] ?? 'docs/screens', scale = Number(process.argv[3] ?? 2);
const desk = await startDesk(), quiet = await startDesk(['--quiet', '--day', '110']);
const browser = await chromium.launch(); const errors = [];
for (const theme of ['light', 'dark']) for (const lang of ['bg', 'en']) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: scale, colorScheme: theme });
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(String(e)));
  const shot = async (base, hash, name, full = false) => { await page.goto(`${base}/?lang=${lang}&theme=${theme}${hash}`); await page.waitForSelector('h1'); await page.screenshot({ path: `${out}/${name}-${theme}-${lang}.png`, fullPage: full }); };
  await shot(desk.base, '', 'today');
  if (theme === 'light') {
    await shot(desk.base, '#/clients', 'clients'); await shot(desk.base, '#/followed', 'followed', true); await shot(quiet.base, '', 'quiet');
    await page.goto(`${desk.base}/?lang=${lang}&theme=light`); await page.waitForSelector('.mini');
    const n = await page.locator('.mini').count();
    for (let i = 0; i < n; i++) { await page.locator('.mini').nth(i).click(); await page.waitForTimeout(100); await page.locator('details.more summary').click(); await page.locator('[data-act="evidence"]').click();
      await page.screenshot({ path: `${out}/card${i + 1}-${lang}.png`, fullPage: true }); await page.reload(); await page.waitForSelector('.mini'); }
  }
  await ctx.close();
}
await browser.close(); desk.stop(); quiet.stop();
console.log(errors.length ? 'CONSOLE ERRORS:\n' + errors.join('\n') : 'no console errors');
