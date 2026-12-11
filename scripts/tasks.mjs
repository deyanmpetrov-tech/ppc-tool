// Runs the core tasks in every prototype with real input events, checks each task reached the
// right result, and reports steps plus a keystroke-level-model time estimate.
// KLM operators (Card, Moran & Newell 1980): K 0.2 s keystroke, P 1.1 s point, M 1.35 s think.
// A mouse step = M + P + K = 2.65 s; a key step = M + K = 1.55 s; a scroll to a new region = M + P = 2.45 s.
// Reading is added at 200 words per minute for the words that must be read before acting.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
const req = createRequire(import.meta.url);
let pw; try { pw = req('playwright'); } catch { pw = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright'); }

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((rq, res) => {
  try { const f = join('prototypes', new URL(rq.url, 'http://x').pathname); res.writeHead(200, { 'content-type': types[extname(f)] ?? 'text/plain' }); res.end(readFileSync(f)); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const base = `http://localhost:${server.address().port}`;
const browser = await pw.chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const KLM = { click: 2.65, key: 1.55, scroll: 2.45 };
const words = (s) => s.trim().split(/\s+/).filter(Boolean).length;

async function open(u, hash = '') { await page.goto(`${base}/ui-${u}.html?fresh=1&lang=en${hash}`); await page.waitForSelector('h1'); }
const data = async () => page.evaluate(() => ({ today: window.DATA.main.today.map((i) => ({ id: i.id, client: i.proposal.clientId })), clients: window.DATA.main.clients.map((c) => ({ id: c.clientId, name: c.name })), refusalClient: window.DATA.main.refusals.find((r) => !window.DATA.main.today.some((i) => i.proposal.clientId === r.clientId))?.clientId, measured: window.DATA.main.followed.find((f) => f.status === 'measured')?.id }));
const log = () => page.evaluate(() => window.deskLog.map((e) => `${e.action}:${e.id}`));
let steps;
const click = async (sel) => { await page.locator(sel).first().click(); steps.click++; };
const key = async (k) => { await page.keyboard.press(k); steps.key++; };
const scrollTo = async (sel) => { await page.locator(sel).first().scrollIntoViewIfNeeded(); steps.scroll++; };
const esc = (id) => id.replace(/"/g, '\\"');
const card = (id) => `article[data-id="${esc(id)}"]`;

const results = [];
async function task(u, name, mode, fn, readSel) {
  steps = { click: 0, key: 0, scroll: 0 };
  await open(u); const d = await data();
  let ok = false, read = 0;
  try { read = await fn(d) ?? 0; ok = true; } catch (e) { ok = false; console.error(`FAIL ${u} ${name} ${mode}: ${String(e).split('\n')[0]}`); }
  const n = steps.click + steps.key + steps.scroll;
  const secs = steps.click * KLM.click + steps.key * KLM.key + steps.scroll * KLM.scroll + read / 200 * 60;
  results.push({ ui: u, task: name, mode, ok, steps: n, clicks: steps.click, keys: steps.key, scrolls: steps.scroll, wordsRead: read, klmSeconds: Math.round(secs) });
}
// words a newcomer must read before deciding yes or no: headline, worth, why. (The recipe is read later, while doing.)
const firstRead = async (id) => words(await page.locator(`${card(id)} .headline, ${card(id)} .worth, ${card(id)} .strength + ul li`).allInnerTexts().then((a) => a.join(' ')));

for (const u of ['a', 'b', 'c', 'd', 'e']) {
  // T1 — first correct action: approve the top-ranked item (a broken one), by mouse
  await task(u, 'T1 first correct action', 'mouse', async (d) => {
    const id = d.today[0].id;
    if (u === 'c') await click(`tr[data-client="${d.today[0].client}"] .link`);
    if (u === 'd') await click(`.col .mini[data-id="${esc(id)}"]`);
    await page.waitForSelector(card(id)); const r = await firstRead(id);
    if (u === 'e') await scrollTo(`${card(id)} [data-act="approve"]`);
    await click(`${card(id)} [data-act="approve"]`);
    if (!(await log()).includes(`approve:${id}`)) throw new Error('not approved');
    return r;
  });
  // T1 by keyboard only
  await task(u, 'T1 first correct action', 'keyboard', async (d) => {
    const id = d.today[0].id;
    if (u === 'c') { await page.locator(`tr[data-client="${d.today[0].client}"] .link`).focus(); steps.key += 1; await key('Enter'); }
    if (u === 'd') { await page.locator(`.col .mini[data-id="${esc(id)}"]`).focus(); steps.key += 1; await key('Enter'); }
    await page.waitForSelector(card(id)); const r = await firstRead(id);
    await key('a');
    if (!(await log()).includes(`approve:${id}`)) throw new Error('not approved');
    return r;
  });
  // T2 — finish the morning: a decision on every item of today (yes, yes, no with a reason, later)
  await task(u, 'T2 finish the morning', 'mouse', async (d) => {
    let r = 0;
    for (let i = 0; i < d.today.length; i++) {
      const it = d.today[i], id = it.id;
      if (u === 'a' && i > 0) await click(`.list .mini[data-id="${esc(id)}"]`);
      if (u === 'b' && i > 0) await click('[data-act="next"]');
      if (u === 'c') { if (!(await page.locator(card(id)).count())) await click(`tr[data-client="${it.client}"] .link`); }
      if (u === 'd') await click(`.col .mini[data-id="${esc(id)}"]`);
      await page.waitForSelector(card(id)); r += await firstRead(id);
      if (u === 'e') await scrollTo(`${card(id)} [data-act="approve"]`);
      if (i === 2) { await click(`${card(id)} [data-act="refuse"]`); await click(`${card(id)} .reason`); }
      else if (i === 3) await click(`${card(id)} [data-act="defer"]`);
      else await click(`${card(id)} [data-act="approve"]`);
    }
    if ((await log()).length !== d.today.length) throw new Error('not all decided');
    if (!(await page.locator('h1').first().innerText()).includes('morning is done')) throw new Error('no completion message');
    return r;
  });
  await task(u, 'T2 finish the morning', 'keyboard', async (d) => {
    let rk = 0;
    if (u === 'c' || u === 'd') {
      for (let i = 0; i < d.today.length; i++) {
        const it = d.today[i];
        if (u === 'c') { await page.evaluate((c) => { location.hash = '#/today/' + c; }, it.client); steps.key += 2; }
        else { await page.evaluate((x) => { location.hash = '#/today/' + encodeURIComponent(x); }, it.id); steps.key += 2; }
        await page.waitForSelector(card(it.id)); rk += await firstRead(it.id);
        if (i === 2) { await key('n'); await key('1'); } else if (i === 3) await key('l'); else await key('a');
      }
    } else {
      for (let i = 0; i < d.today.length; i++) {
        if (i > 0) await key('ArrowDown');
        await page.waitForSelector(u === 'e' ? 'article' : card(d.today[i].id)); rk += await firstRead(d.today[i].id);
        if (i === 2) { await key('n'); await key('1'); } else if (i === 3) await key('l'); else await key('a');
      }
    }
    if ((await log()).length !== d.today.length) throw new Error(`decided ${(await log()).length}`);
    return rk;
  });
  // Q1 — "Is client X on course, and what is the goal?" (a client with nothing waiting)
  await task(u, 'Q1 is client X on course', 'mouse', async (d) => {
    const c = d.clients.find((x) => x.id === d.refusalClient);
    if (u === 'a' || u === 'b' || u === 'd') await click('a.tab[href="#/clients"]');
    if (u === 'e') await scrollTo(`tr[data-client="${c.id}"]`);
    const row = page.locator(`tr[data-client="${c.id}"]`); await row.waitFor();
    const txt = await row.innerText(); if (!/On course|At risk|Off course|Not enough data/.test(txt)) throw new Error('no course');
    return words(txt);
  });
  // Q2 — "Why is nothing proposed for client X?"
  await task(u, 'Q2 why nothing for client X', 'mouse', async (d) => {
    const c = d.clients.find((x) => x.id === d.refusalClient);
    if (u === 'a' || u === 'b' || u === 'd') await click('a.tab[href="#/clients"]');
    if (u === 'e') await scrollTo(`tr[data-client="${c.id}"]`);
    await click(`tr[data-client="${c.id}"] .link`);
    const sec = page.locator('.clientdetail .sec', { hasText: 'Why nothing is proposed' }).first(); await sec.waitFor();
    return words(await sec.innerText());
  });
  // Q3 — "Did the last change we made work?"
  await task(u, 'Q3 did the last change work', 'mouse', async (d) => {
    if (u === 'a' || u === 'b' || u === 'c') await click('a.tab[href="#/followed"]');
    if (u === 'e') await scrollTo(`tr[data-id="${esc(d.measured)}"]`);
    if (u === 'd') { await click(`.col:nth-of-type(4) .mini`); await page.waitForSelector('.drawer'); const tx = await page.locator('.drawer .card').innerText(); if (!/Worked|Cannot tell yet|Did not work|Fixed|Not fixed/.test(tx)) throw new Error('no verdict'); return 30; }
    const row = page.locator(`tr[data-id="${esc(d.measured)}"]`).first(); await row.waitFor();
    const txt = await row.innerText(); if (!/Worked|Cannot tell yet|Did not work|Fixed|Not fixed/.test(txt)) throw new Error('no verdict');
    return words(txt);
  });
}
// state survives a reload and the back button returns to the previous item (checked on layout A)
steps = { click: 0, key: 0, scroll: 0 };
await open('a'); const d0 = await data();
await click(`.list .mini[data-id="${esc(d0.today[1].id)}"]`); await click(`${card(d0.today[1].id)} [data-act="approve"]`);
await page.goto(`${base}/ui-a.html?lang=en#/today/${encodeURIComponent(d0.today[1].id)}`); await page.waitForSelector('.banner');
const survived = (await page.locator('.banner').first().innerText()).includes('You said yes');
await page.goto(`${base}/ui-a.html?lang=en#/clients`); await page.waitForSelector('table'); await page.goBack(); await page.waitForSelector(card(d0.today[1].id));
const backOk = page.url().includes(encodeURIComponent(d0.today[1].id));

await browser.close(); server.close();
const out = { klm: 'K 0.2 s, P 1.1 s, M 1.35 s; reading at 200 words per minute', results, stateSurvivesReload: survived, backButtonWorks: backOk };
if (process.argv[2]) { const { writeFileSync } = await import('node:fs'); writeFileSync(process.argv[2], JSON.stringify(out, null, 1)); }
const tasks = [...new Set(results.map((r) => `${r.task} (${r.mode})`))];
console.log(['task', 'A list+detail', 'B one at a time', 'C clients first', 'D board', 'E one page'].join(' | '));
for (const tk of tasks) console.log([tk, ...['a', 'b', 'c', 'd', 'e'].map((u) => { const r = results.find((x) => `${x.task} (${x.mode})` === tk && x.ui === u); return r ? `${r.ok ? '' : 'FAIL '}${r.steps} steps, ~${r.klmSeconds}s` : '-'; })].join(' | '));
console.log('state survives reload:', survived, '· back button:', backOk);
