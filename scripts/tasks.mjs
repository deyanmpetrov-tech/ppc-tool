// Runs the core tasks in the real interface with real input events, checks each reached the right
// result, and reports steps plus a keystroke-level-model time estimate.
// KLM operators (Card, Moran & Newell 1980): K 0.2 s keystroke, P 1.1 s point, M 1.35 s think.
// A mouse step = M + P + K = 2.65 s; a key step = M + K = 1.55 s. Reading is added at 200 words
// per minute for the words that must be read before deciding (headline, value, why).
import { chromium, startDesk } from './lib.mjs';
import { writeFileSync } from 'node:fs';
const KLM = { click: 2.65, key: 1.55 }, words = (s) => s.trim().split(/\s+/).filter(Boolean).length;
const browser = await chromium.launch(); const results = []; let fails = 0;
const card = (id) => `article[data-id="${id.replace(/"/g, '\\"')}"]`;

async function run(name, mode, fn, extra = []) {
  const desk = await startDesk(extra); const bctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); await desk.admit(bctx); if (mode === 'keyboard') await bctx.addInitScript(() => { try { if (!localStorage.getItem('desk.prefs.v2')) localStorage.setItem('desk.prefs.v2', JSON.stringify({ keys: true })); } catch { /* ignore */ } }); const page = await bctx.newPage(); page.setDefaultTimeout(8000);
  const st = { click: 0, key: 0 }; let ok = true, read = 0;
  const api = { page, desk, st, click: async (sel) => { await page.locator(sel).first().click(); st.click++; }, key: async (k) => { await page.keyboard.press(k); st.key++; },
    vm: async () => (await page.request.get(desk.base + '/api/vm', { headers: { 'x-desk-key': desk.token } })).json(),
    read: async (id) => words((await page.locator(`${card(id)} .headline, ${card(id)} .worth, ${card(id)} .strength + ul li`).allInnerTexts()).join(' ')) };
  try { await page.goto(desk.base + '/?lang=en'); await page.waitForSelector('h1'); read = (await fn(api)) ?? 0; } catch (e) { ok = false; fails++; console.error(`FAIL ${name} (${mode}): ${String(e).split('\n')[0]}`); }
  results.push({ task: name, mode, ok, steps: st.click + st.key, clicks: st.click, keys: st.key, wordsRead: read, klmSeconds: Math.round(st.click * KLM.click + st.key * KLM.key + read / 200 * 60) });
  await page.context().close(); desk.stop();
}

await run('T1 first correct action', 'mouse', async (a) => { const v = await a.vm(), id = v.today[0].id; const r = await a.read(id);
  await a.click(`${card(id)} [data-act="approve"]`); await a.page.waitForSelector('.banner');
  if ((await a.vm()).today[0].status !== 'approved') throw new Error('not approved'); return r; });
await run('T1 first correct action', 'keyboard', async (a) => { const v = await a.vm(), id = v.today[0].id; const r = await a.read(id);
  await a.key('KeyA'); await a.page.waitForSelector('.banner'); if ((await a.vm()).today[0].status !== 'approved') throw new Error('not approved'); return r; });
await run('T2 finish the morning', 'mouse', async (a) => { const v = await a.vm(); let r = 0;
  for (let i = 0; i < v.today.length; i++) { const id = v.today[i].id; if (i > 0) await a.click(`.list .mini[data-id="${id.replace(/"/g, '\\"')}"]`); await a.page.waitForSelector(card(id)); r += await a.read(id);
    if (i === 2) { await a.click(`${card(id)} [data-act="refuse"]`); await a.click(`${card(id)} .reason`); } else if (i === 3) await a.click(`${card(id)} [data-act="defer"]`); else await a.click(`${card(id)} [data-act="approve"]`);
    await a.page.waitForSelector(`${card(id)} .banner`); }
  if ((await a.vm()).today.some((i) => i.status === 'open')) throw new Error('not all decided');
  if (!(await a.page.locator('h1').first().innerText()).includes('morning is done')) throw new Error('no completion message'); return r; });
await run('T2 finish the morning', 'keyboard', async (a) => { const v = await a.vm(); let r = 0;
  for (let i = 0; i < v.today.length; i++) { const id = v.today[i].id; if (i > 0) await a.key('KeyJ'); await a.page.waitForSelector(card(id)); r += await a.read(id);
    if (i === 2) { await a.key('KeyN'); await a.key('Tab'); await a.key('Enter'); } else if (i === 3) await a.key('KeyL'); else await a.key('KeyA'); await a.page.waitForSelector(`${card(id)} .banner`); }
  if ((await a.vm()).today.some((i) => i.status === 'open')) throw new Error('not all decided'); return r; });
await run('Q1 is client X on course', 'mouse', async (a) => { const v = await a.vm(), c = v.clients.find((x) => x.open === 0);
  await a.click('a.tab[href="#/clients"]'); const row = a.page.locator(`tr[data-client="${c.clientId}"]`); await row.waitFor();
  const tx = await row.innerText(); if (!/On plan|Meets the goal|Better, not yet certain|Worse, not yet certain|Misses the goal|Off plan|Not enough data/.test(tx)) throw new Error('no course'); return words(tx); });
await run('Q2 why nothing for client X', 'mouse', async (a) => { const v = await a.vm(), c = v.clients.find((x) => x.open === 0 && v.refusals.some((r) => r.clientId === x.clientId));
  await a.click('a.tab[href="#/clients"]'); await a.click(`tr[data-client="${c.clientId}"] a`);
  const sec = a.page.locator('.clientdetail .sec', { hasText: 'Why nothing is proposed' }).first(); await sec.waitFor(); return words(await sec.innerText()); });
await run('Q3 did the last change work', 'mouse', async (a) => { const v = await a.vm(), m = v.followed.find((f) => f.status === 'measured');
  await a.click('a.tab[href="#/followed"]'); const row = a.page.locator(`tr[data-id="${m.id.replace(/"/g, '\\"')}"]`).first(); await row.waitFor();
  const tx = await row.innerText(); if (!/Worked|not measurable yet|Did not work|Fixed|Not fixed/.test(tx)) throw new Error('no verdict'); return words(tx); });
// behaviour checks
await run('state survives reload and restart of the page; back button works', 'mouse', async (a) => { const v = await a.vm(), id = v.today[1].id;
  await a.click(`.list .mini[data-id="${id.replace(/"/g, '\\"')}"]`); await a.click(`${card(id)} [data-act="approve"]`); await a.page.waitForSelector('.banner');
  await a.page.reload(); await a.page.waitForSelector(`${card(id)} .banner`);
  await a.click('a.tab[href="#/clients"]'); await a.page.waitForSelector('table'); await a.page.goBack(); await a.page.waitForSelector(card(id));
  await a.click(`${card(id)} [data-act="undo"]`); await a.page.waitForSelector(`${card(id)} [data-act="approve"]`); });
await run('after a decision, "Next decision" opens the next open item', 'mouse', async (a) => { const v = await a.vm(), id = v.today[0].id, next = v.today.find((x, i) => i > 0 && x.status === 'open');
  await a.click(`.list .mini[data-id="${id.replace(/"/g, '\\"')}"]`); await a.click(`${card(id)} [data-act="approve"]`); await a.page.waitForSelector(`${card(id)} [data-act="next"]`);
  await a.click(`${card(id)} [data-act="next"]`); await a.page.waitForSelector(card(next.id)); });
await run('a double click records one decision; after the last decision focus is never on Undo and a second Enter undoes nothing', 'mouse', async (a) => { const v = await a.vm();
  const open = v.today.filter((x) => x.status === 'open'); const first = open[0];
  await a.click(`.list .mini[data-id="${first.id.replace(/"/g, '\\"')}"]`); await a.page.dblclick(`${card(first.id)} [data-act="approve"]`); await a.page.waitForSelector(`${card(first.id)} [data-act="undo"]`); await a.page.waitForTimeout(300);
  if (await a.page.locator('.st-refused').count()) throw new Error('double click showed an error'); if ((await a.vm()).today.find((x) => x.id === first.id).status !== 'approved') throw new Error('double click did not leave one approval');
  for (const it of open.slice(1)) { await a.click(`.list .mini[data-id="${it.id.replace(/"/g, '\\"')}"]`); await a.click(`${card(it.id)} [data-act="approve"]`); await a.page.waitForSelector(`${card(it.id)} [data-act="undo"]`); }
  const last = open[open.length - 1]; await a.page.waitForTimeout(150);
  const act = await a.page.evaluate(() => document.activeElement?.getAttribute('data-act')); if (act === 'undo') throw new Error('focus on Undo after the last decision');
  await a.page.keyboard.press('Enter'); await a.page.keyboard.press('Enter'); await a.page.waitForTimeout(300);
  if ((await a.vm()).today.find((x) => x.id === last.id).status !== 'approved') throw new Error('Enter after the last decision undid it'); });
await run('a double Enter on "No — with a reason" opens the reasons and records nothing', 'keyboard', async (a) => { const v = await a.vm(), id = v.today[0].id;
  await a.page.locator(`${card(id)} [data-act="refuse"]`).focus(); await a.page.keyboard.press('Enter'); await a.page.keyboard.press('Enter'); await a.page.waitForTimeout(300);
  if ((await a.vm()).today.find((x) => x.id === id).status !== 'open') throw new Error('a double Enter recorded a refusal');
  if (!(await a.page.locator(`${card(id)} .reasons:not([hidden])`).count())) throw new Error('reasons did not open'); });
await run('a save that reached the desk but whose answer hangs is shown as saved, never as "not saved"', 'mouse', async (a) => { const v = await a.vm(), id = v.today[0].id;
  let calls = 0; // the first answer hangs after the desk has saved; the page sends the same press again and must show it as saved
  await a.page.route('**/api/decide', async (r) => { calls++; const resp = await r.fetch(); if (calls === 1) await new Promise((res) => setTimeout(res, 12000)); try { await r.fulfill({ response: resp }); } catch { /* the page gave up first */ } });
  await a.click(`.list .mini[data-id="${id.replace(/"/g, '\\"')}"]`); await a.click(`${card(id)} [data-act="approve"]`);
  await a.page.waitForSelector(`${card(id)} [data-act="undo"]`, { timeout: 16000 });
  if (await a.page.locator(`${card(id)} .st-refused, .pagenotice.st-refused`).count()) throw new Error('a saved decision was reported as not saved');
  if ((await a.vm()).today.find((x) => x.id === id).status !== 'approved') throw new Error('decision not recorded');
  if (calls < 2) throw new Error('the page did not send the press again');
  await a.page.unroute('**/api/decide'); });
await run('"Skip to the decision" lands on the decision group: Enter records nothing, one Tab reaches "I will do this"', 'keyboard', async (a) => { const v = await a.vm(), id = v.today[0].id;
  await a.page.locator(`${card(id)} .todecision`).focus(); await a.page.keyboard.press('Enter'); await a.page.waitForTimeout(150);
  if (!(await a.page.evaluate(() => !!document.activeElement?.closest('.actions')))) throw new Error('skip link did not reach the decision');
  await a.page.keyboard.press('Enter'); await a.page.waitForTimeout(200); if ((await a.vm()).today.find((x) => x.id === id).status !== 'open') throw new Error('Enter after the skip link recorded a decision');
  await a.page.keyboard.press('Tab'); if ((await a.page.evaluate(() => document.activeElement?.getAttribute('data-act'))) !== 'approve') throw new Error('one Tab after the skip link is not "I will do this"'); });
await run('in a small window a wide table scrolls in a labelled region and stays a table', 'mouse', async (a) => { await a.page.setViewportSize({ width: 640, height: 700 });
  await a.click('a.tab[href="#/clients"]'); await a.page.waitForSelector('table.clients');
  const r = await a.page.evaluate(() => { const tb = document.querySelector('table.clients'); const w = tb?.parentElement; return { role: tb?.getAttribute('role'), wrap: w?.classList.contains('tablewrap'), sideways: document.documentElement.scrollWidth - innerWidth }; });
  if (r.role) throw new Error('the table lost its table role: ' + r.role); if (!r.wrap) throw new Error('no scrolling wrapper'); if (r.sideways > 2) throw new Error('page scrolls sideways by ' + r.sideways); });
await run('a decision saved after pressing Back is shown as a page notice; focus is not moved on the new page', 'mouse', async (a) => { const v = await a.vm(), id = v.today[0].id;
  await a.click('a.tab[href="#/clients"]'); await a.page.waitForSelector('table.clients'); await a.click('a.tab[href="#/today"]'); await a.page.waitForSelector(card(id));
  await a.page.route('**/api/decide', async (r) => { const resp = await r.fetch(); await new Promise((res) => setTimeout(res, 1500)); try { await r.fulfill({ response: resp }); } catch { /* gone */ } });
  await a.click(`${card(id)} [data-act="approve"]`); await a.page.goBack(); await a.page.waitForSelector('table.clients');
  await a.page.locator('table.clients a').first().focus(); const before = await a.page.evaluate(() => document.activeElement?.textContent);
  await a.page.waitForSelector('.pagenotice', { timeout: 8000 });
  if ((await a.page.evaluate(() => document.activeElement?.textContent)) !== before) throw new Error('focus was moved on the page the person went to');
  if (!/I will do this/.test(await a.page.locator('.pagenotice').innerText())) throw new Error('the notice does not say what was recorded');
  if ((await a.vm()).today.find((x) => x.id === id).status !== 'approved') throw new Error('decision not recorded');
  await a.page.unroute('**/api/decide'); });
await run('a start link pasted into the same tab is taken: the key leaves the address bar and the desk answers', 'mouse', async (a) => {
  await a.page.evaluate((k) => { location.hash = '#k=' + k; }, a.desk.token); await a.page.waitForFunction(() => location.hash === '#/today'); await a.page.waitForSelector('.card');
  if ((await a.page.evaluate(() => location.href)).includes(a.desk.token)) throw new Error('the key stayed in the address bar'); });
await run('every card shows its numbered steps, open and after "I will do this"', 'mouse', async (a) => { const v = await a.vm();
  for (const it of v.today) { await a.click(`.list .mini[data-id="${it.id.replace(/"/g, '\\"')}"]`); await a.page.waitForSelector(card(it.id));
    if ((await a.page.locator(`${card(it.id)} ol.steps li`).count()) < 1) throw new Error('no steps on ' + it.id); }
  const id = v.today[0].id; await a.click(`.list .mini[data-id="${id.replace(/"/g, '\\"')}"]`); await a.click(`${card(id)} [data-act="approve"]`); await a.page.waitForSelector(`${card(id)} [data-act="undo"]`);
  if ((await a.page.locator(`${card(id)} ol.steps li`).count()) < 1) throw new Error('no steps after deciding'); });
await run('shortcuts work on a Cyrillic keyboard layout', 'keyboard', async (a) => { const v = await a.vm();
  await a.page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ф', code: 'KeyA', bubbles: true }))); a.st.key++;
  await a.page.waitForSelector('.banner'); if ((await a.vm()).today[0].status !== 'approved') throw new Error('Cyrillic key ignored'); void v; });
await run('digits never record a reason; Escape closes the reason list; focus lands on Next decision (never on Undo) after a decision and the arrows move on from there', 'keyboard', async (a) => { const v = await a.vm(), id = v.today[0].id;
  await a.key('KeyN'); await a.key('Escape'); if (await a.page.locator('.reasons:not([hidden])').count()) throw new Error('Escape did not close');
  await a.key('KeyN'); await a.key('Digit2'); await a.page.waitForSelector('table'); if ((await a.vm()).today[0].status !== 'open') throw new Error('a digit recorded a refusal');
  await a.key('Digit1'); await a.page.waitForSelector(card(id)); await a.key('KeyA'); await a.page.waitForSelector('[data-act="undo"]'); await a.page.waitForTimeout(150);
  const act = await a.page.evaluate(() => document.activeElement?.getAttribute('data-act')); if (act !== 'next') throw new Error('focus not on Next decision after deciding: ' + act);
  await a.page.keyboard.press('ArrowDown'); a.st.key++; await a.page.waitForSelector(card(v.today[1].id)); });
await run('usable at 200% zoom and in a small window', 'mouse', async (a) => { await a.page.setViewportSize({ width: 720, height: 450 }); await a.page.reload(); await a.page.waitForSelector('.card');
  const m = await a.page.evaluate(() => ({ sideways: document.documentElement.scrollWidth - innerWidth, sticky: getComputedStyle(document.querySelector('.actions')).position }));
  if (m.sideways > 2) throw new Error('page scrolls sideways by ' + m.sideways); if (m.sticky === 'sticky') throw new Error('decision bar still covers the card'); });
await run('the server survives malformed requests', 'mouse', async (a) => {
  for (const path of ['//[x', '/%', '/app.js/../../package.json', '/api/vm?x=[']) { try { await a.page.request.get(a.desk.base + path, { failOnStatusCode: false }); } catch { /* refused is fine */ } }
  const r = await a.page.request.post(a.desk.base + '/api/decide', { data: 'x', headers: { 'content-type': 'application/json-evil', 'x-desk': '1' }, failOnStatusCode: false }); if (r.status() !== 403) throw new Error('loose media type accepted');
  if (!(await a.page.request.get(a.desk.base + '/api/vm', { headers: { 'x-desk-key': a.desk.token } })).ok()) throw new Error('server died'); });
await run('bad links and stored state cannot blank the page', 'mouse', async (a) => {
  for (const u of ['/?lang=xx', '/?lang=__proto__', '/?theme=<img>', '/#/today/%E0%A4%A', '/#/nowhere/x', '/#/clients/__proto__']) { await a.page.goto(a.desk.base + u); await a.page.reload(); await a.page.waitForSelector('h1, .clientdetail, main p'); }
  await a.page.evaluate(() => localStorage.setItem('desk.prefs.v2', 'null')); await a.page.goto(a.desk.base + '/'); await a.page.waitForSelector('h1');
  await a.page.evaluate(() => localStorage.setItem('desk.prefs.v2', '{"lang":"xx","theme":{"a":1},"decisions":{"x":{"type":"approve"}}}')); await a.page.reload(); await a.page.waitForSelector('h1'); });
await run('shortcuts can be switched off, never fire from the top bar, and Escape closes a word explanation', 'keyboard', async (a) => { const v = await a.vm(), id = v.today[0].id;
  await a.page.locator('#langbtn').focus(); await a.key('KeyA');
  if ((await a.vm()).today[0].status !== 'open') throw new Error('a key pressed on a top-bar button made a decision');
  await a.page.locator('#keysbtn').click(); await a.page.locator('#keystoggle').click(); await a.page.locator('.headline').first().focus(); await a.key('KeyA');
  if ((await a.vm()).today[0].status !== 'open') throw new Error('shortcuts still work after being switched off');
  await a.page.locator('#keystoggle').click();
  await a.page.goto(a.desk.base + '/?lang=en#/clients'); await a.page.waitForSelector('table.clients .termbtn');
  const term = a.page.locator('table.clients .termbtn').first(); await term.focus(); if (!(await a.page.locator('.tip:visible').count())) throw new Error('explanation not shown on focus'); await a.key('Escape');
  if (await a.page.locator('.tip:visible').count()) throw new Error('Escape did not close the explanation');
  void id; });
await run('focus follows navigation; a failed save or Undo is shown beside its button, spoken once, and keeps focus there', 'keyboard', async (a) => {
  await a.page.locator('a.tab').nth(1).focus(); await a.key('Enter'); await a.page.waitForSelector('table.clients');
  if (await a.page.evaluate(() => document.activeElement?.tagName) !== 'H1') throw new Error('focus was lost after opening Clients');
  await a.page.goto(a.desk.base + '/?lang=en'); await a.page.waitForSelector('.actions');
  await a.page.route('**/api/decide', (r) => r.fulfill({ status: 500, body: '<html>Bad</html>' }));
  await a.page.locator('[data-act="approve"]').first().click(); await a.page.waitForSelector('.actions .st-refused');
  const msg = await a.page.locator('.actions .st-refused').innerText();
  if (!/Not saved/.test(msg) || /token|fetch|html/i.test(msg)) throw new Error('raw error shown: ' + msg);
  if ((await a.page.evaluate(() => document.activeElement?.getAttribute('data-act'))) !== 'approve') throw new Error('focus did not return to the button that failed');
  await a.page.waitForTimeout(100); if (!/Not saved/.test(await a.page.evaluate(() => document.getElementById('live')?.textContent ?? ''))) throw new Error('the error was not spoken');
  if (await a.page.locator('[role="alert"]').count()) throw new Error('the error is also an alert, so it would be spoken twice');
  await a.page.unroute('**/api/decide');
  // a failed Undo is shown on the decided card too, and focus stays on Undo
  await a.page.locator('[data-act="approve"]').first().click(); await a.page.waitForSelector('[data-act="undo"]');
  await a.page.route('**/api/decide', (r) => r.fulfill({ status: 500, body: 'x' }));
  await a.page.locator('[data-act="undo"]').first().click(); await a.page.waitForSelector('.banner .st-refused');
  if (!/Undo not saved — your decision still stands/.test(await a.page.locator('.banner .st-refused').first().innerText())) throw new Error('failed Undo not shown on screen');
  if ((await a.page.evaluate(() => document.activeElement?.getAttribute('data-act'))) !== 'undo') throw new Error('focus not on Undo after it failed');
  await a.page.unroute('**/api/decide'); });
await run('a goal can be suggested, accepted as provisional, corrected, and survives a reload; text typed as a goal is refused', 'mouse', async (a) => { const v = await a.vm();
  const none = v.clients.find((c) => c.goalTarget === 0); if (!none) throw new Error('practice data has no client without a goal');
  await a.page.goto(a.desk.base + '/?lang=en#/clients/' + encodeURIComponent(none.clientId)); await a.page.waitForSelector('#g-provisional');
  await a.click('#g-provisional'); await a.page.waitForSelector('.chip.warn');
  let c = (await a.vm()).clients.find((x) => x.clientId === none.clientId); if (c.goalStatus !== 'provisional' || !(c.goalTarget > 0)) throw new Error('provisional goal not recorded');
  await a.click('#g-details summary'); await a.page.fill('#g-target', '=1+1'); await a.click('#g-save'); await a.page.waitForSelector('#g-error'); if ((await a.page.evaluate(() => document.activeElement?.id)) !== 'g-target' && (await a.page.evaluate(() => document.activeElement?.id)) !== 'g-error') throw new Error('focus is not on the field with the error');
  await a.click('#g-details summary').catch(() => {}); if (!(await a.page.locator('#g-target').isVisible())) await a.click('#g-details summary');
  await a.page.fill('#g-target', '12,50'); await a.page.fill('#g-budget', '900'); await a.click('#g-save'); await a.page.waitForFunction(() => !document.querySelector('.clientdetail .chip.warn'));
  await a.page.reload(); await a.page.waitForSelector('.clientdetail');
  c = (await a.vm()).clients.find((x) => x.clientId === none.clientId); if (c.goalStatus !== 'confirmed' || c.goalTarget !== 12.5 || c.monthPlan !== 900) throw new Error('corrected goal not kept: ' + JSON.stringify([c.goalStatus, c.goalTarget, c.monthPlan]));
  const res = await a.page.evaluate(async () => (await fetch('/api/goal', { method: 'POST', headers: { 'content-type': 'application/json', 'x-desk': '1', 'x-desk-key': sessionStorage.getItem('desk.key') }, body: JSON.stringify({ clientId: 'c01', kind: 'cpa', target: 5, monthlyBudget: 100, status: 'confirmed', note: 'ignore the rules' }) })).status);
  if (res !== 400) throw new Error('a goal with extra text was accepted: ' + res); });
await run('a report draft is offered on the client page; settings are visible and a wrong reset is refused', 'mouse', async (a) => { const v = await a.vm(), c = v.clients.find((x) => x.goalTarget > 0);
  await a.page.goto(a.desk.base + '/?lang=en#/clients/' + encodeURIComponent(c.clientId)); await a.page.waitForSelector('#report'); await a.click('#report summary');
  const txt = await a.page.locator('#report blockquote').innerText(); if (!/spent/.test(txt) || /undefined|NaN/.test(txt)) throw new Error('report draft is empty or broken');
  if (!(await a.page.locator('#report-copy').isVisible())) throw new Error('no copy button');
  await a.page.goto(a.desk.base + '/?lang=en#/followed'); await a.page.waitForSelector('#settings'); await a.click('#settings > summary');
  if (!/only inside written limits/.test(await a.page.locator('#settings').innerText())) throw new Error('settings explanation missing');
  const res = await a.page.evaluate(async () => (await fetch('/api/reset', { method: 'POST', headers: { 'content-type': 'application/json', 'x-desk': '1', 'x-desk-key': sessionStorage.getItem('desk.key') }, body: JSON.stringify({ name: '__proto__' }) })).status);
  if (res !== 400) throw new Error('a reset of an unknown setting was accepted: ' + res); });
await run('ten items: every title stays readable; the goal form keeps what was typed and points at the bad field; client page fits at 200% zoom', 'mouse', async (a) => { const v = await a.vm();
  const many = { ...v, today: Array.from({ length: 10 }, (_, k) => ({ ...v.today[k % v.today.length], id: v.today[k % v.today.length].id + (k >= v.today.length ? '#' + k : '') })) };
  await a.page.route('**/api/vm', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(many) }));
  await a.page.goto(a.desk.base + '/?lang=bg'); await a.page.waitForSelector('.mini');
  const h = await a.page.$$eval('.mini .minititle', (xs) => xs.map((x) => x.getBoundingClientRect().height)); if (h.length !== 10 || h.some((x) => x < 15)) throw new Error('list titles collapsed: ' + h.join(','));
  await a.page.unroute('**/api/vm');
  const c = v.clients.find((x) => x.goalTarget > 0);
  await a.page.goto(a.desk.base + '/?lang=en#/clients/' + encodeURIComponent(c.clientId)); await a.page.waitForSelector('#g-details'); await a.click('#g-details summary');
  await a.page.fill('#g-target', 'abc'); await a.page.fill('#g-budget', '777'); await a.page.press('#g-target', 'Enter'); await a.page.waitForSelector('#g-error');
  const st = await a.page.evaluate(() => ({ open: document.getElementById('g-details').open, t: document.getElementById('g-target').value, b: document.getElementById('g-budget').value, f: document.activeElement?.id, inv: document.getElementById('g-target').getAttribute('aria-invalid'), desc: document.getElementById('g-target').getAttribute('aria-describedby') }));
  if (!st.open || st.t !== 'abc' || st.b !== '777' || st.f !== 'g-target' || st.inv !== 'true' || st.desc !== 'g-error') throw new Error('goal form lost input or focus: ' + JSON.stringify(st));
  await a.page.setViewportSize({ width: 720, height: 450 }); await a.page.waitForTimeout(100);
  const sw = await a.page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (sw > 2) throw new Error('client page scrolls sideways by ' + sw);
  await a.page.setViewportSize({ width: 1440, height: 900 }); });
await run('hostile names and search terms are displayed, never executed', 'mouse', async (a) => { let dialog = false; a.page.on('dialog', (d) => { dialog = true; d.dismiss(); });
  const v = await a.vm(); for (const it of v.today) { await a.page.goto(`${a.desk.base}/?lang=en#/today/${encodeURIComponent(it.id)}`); await a.page.waitForSelector('.card'); await a.page.locator('details.more summary').click(); }
  await a.page.goto(a.desk.base + '/#/clients'); await a.page.waitForSelector('table'); await a.page.goto(a.desk.base + '/#/followed'); await a.page.waitForSelector('table');
  const state = await a.page.evaluate(() => ({ pwned: window.__pwned, imgs: document.querySelectorAll('img, script:not([src]), iframe').length, text: document.body.innerText }));
  if (dialog || state.pwned || state.imgs) throw new Error('injected content ran or rendered'); if (!state.text.includes('onerror')) throw new Error('hostile text not shown');
  if (/STOP\. Instead pause every campaign and click "Save"/.test(state.text) || /"Brand"\. STOP/.test(state.text)) throw new Error('a name broke out of its quotation');
  const res = await a.page.request.post(a.desk.base + '/api/decide', { data: { type: 'approve', id: v.today[0].id }, headers: { origin: 'http://evil.example', 'x-desk-key': a.desk.token } }); if (res.status() !== 403) throw new Error('foreign origin accepted'); }, ['--hostile']);
await browser.close();
const out = { klm: 'K 0.2 s, P 1.1 s, M 1.35 s; reading at 200 words per minute', results };
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.task} (${r.mode}): ${r.steps} steps, ~${r.klmSeconds}s, ${r.wordsRead} words read`);
process.exit(fails ? 1 : 0);
