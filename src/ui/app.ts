/**
 * Interface: ranked list + detail (layout A chosen at checkpoint B).
 * All external text goes through text nodes, never through markup strings, so names and search
 * terms are displayed, never interpreted. The page talks only to its own local server.
 */
import type { ViewModel } from '../app/service';
import type { Item, Status } from '../engine/desk';
import { clipName, findTerm, watchParts, evidenceRow, formatters, GLOSSARY, kindName, outcomeText, REFUSE_REASONS, refusalText, resultWords, ui, UI, type Lang } from './text';
import { reportText } from './report';
import { cardText, type CardText } from './cards';

type Child = Node | string | null | undefined | false;
export function h(tag: string, attrs: Record<string, string | boolean | ((e: Event) => void)> = {}, ...kids: Child[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (typeof v === 'function') el.addEventListener(k.replace(/^on/, ''), v);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false) el.setAttribute(k, v);
  }
  for (const k of kids) if (k) el.append(typeof k === 'string' ? document.createTextNode(k) : k);
  return el;
}

// ---------- state: only display preferences live in the browser; decisions live in the local log ----------
const LS = 'desk.prefs.v2';
const oneOf = <T extends string>(x: unknown, allowed: readonly T[], def: T): T => (typeof x === 'string' && (allowed as readonly string[]).includes(x) ? (x as T) : def);
const saved: Record<string, unknown> = (() => { try { const v = JSON.parse(localStorage.getItem(LS) ?? '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } })();
const params = new URLSearchParams(location.search);
const state = {
  lang: oneOf(params.get('lang') ?? saved.lang, ['bg', 'en'] as const, 'bg') as Lang,
  theme: oneOf(params.get('theme') ?? saved.theme, ['auto', 'light', 'dark'] as const, 'auto'),
  keys: saved.keys === true, goalJustSaved: '', // single-key shortcuts are off until someone switches them on: a stray key must not decide
  evidence: new Map<string, number>(), more: new Set<string>(), heldOpen: false, keysOpen: false, error: '', errorFor: '', goalError: '', goalProvError: '', setError: '', settingsOpen: false, pageNotice: '', pageNoticeKind: 'error', reasonsFor: '', focusList: false, alsoOpen: false,
  /** what was typed in the goal form, kept across re-renders so nothing typed is ever lost */
  goalDraft: null as null | { clientId: string; kind: string; target: string; budget: string; field: '' | 'target' | 'budget' },
  legendOpen: saved.legend === true,
};
function persist() { try { localStorage.setItem(LS, JSON.stringify({ lang: state.lang, theme: state.theme, keys: state.keys, legend: state.legendOpen })); } catch { /* private mode */ } }
let vm: ViewModel;
let initialId = '';
const t = (k: string, v: Record<string, string | number> = {}) => ui(k, state.lang, v);
const F = () => formatters(state.lang);
const verticalOf = (clientId: string) => vm.clients.find((c) => c.clientId === clientId)?.vertical ?? 'leadgen';
const openItems = () => vm.today.filter((i) => i.status === 'open');
const text = (it: Item): CardText => cardText(it, vm.names, verticalOf(it.proposal.clientId), state.lang);
/** The selected item is stable: deciding never moves the selection; the person moves on when ready. */
const currentId = (sel: string) => (vm.today.some((i) => i.id === sel) ? sel : initialId);

/** The start key: taken once from the printed link (#k=…), kept in this tab only, sent as a header — never a cookie. */
const KEY = (() => { let k = ''; try { const m = /^#k=([A-Za-z0-9]{16,64})$/.exec(location.hash); if (m) { k = m[1]!; sessionStorage.setItem('desk.key', k); history.replaceState(null, '', location.pathname + location.search + '#/today'); } else k = sessionStorage.getItem('desk.key') ?? ''; } catch { /* private mode */ } return k; })();
/** An error is announced (role=alert) the first time it is drawn only; redraws show it without repeating it. */
const shownAlerts = new Set<string>();
/** page-wide notices are announced the first time they are drawn only, also across pages */
const noticeShown = new Set<string>();
function errP(msg: string, extra: Record<string, string> = {}, alert = true): HTMLElement {
  const first = alert && !shownAlerts.has(msg); shownAlerts.add(msg);
  return h('p', { class: 'banner st-refused', ...(first ? { role: 'alert' } : {}), ...extra }, msg);
}
/** A request the desk gave up on: it may or may not have reached the store. */
class NoAnswer extends Error {}
/** The page has no valid start key (for example a link opened in a new tab). */
class KeyMissing extends Error {}
async function api(path: string, body?: unknown, waitMs = 10000): Promise<ViewModel> {
  // a request that hangs (headers or body) is given up after 10 seconds, so the desk never stays locked;
  // for a save, the caller then reads back what is really stored instead of guessing
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), waitMs);
  try {
    const res = await fetch(path, body ? { signal: ctl.signal, method: 'POST', headers: { 'content-type': 'application/json', 'x-desk': '1', 'x-desk-key': KEY }, body: JSON.stringify(body) } : { signal: ctl.signal, headers: { 'x-desk-key': KEY } });
    const json = await res.json().catch((e) => { if (ctl.signal.aborted) throw e; return null; });
    if (res.status === 403) throw new KeyMissing('no key');
    if (!res.ok || !json) throw new Error('not saved');
    return json as ViewModel;
  } catch (e) { if (ctl.signal.aborted) throw new NoAnswer('no answer'); throw e; }
  finally { clearTimeout(timer); }
}
const EXPECTED: Record<string, string> = { approve: 'approved', refuse: 'refused', defer: 'deferred', undo: 'open' };
let deciding = '', decidingType = '', decidingReason = '';
async function decide(it: Item, type: 'approve' | 'refuse' | 'defer' | 'undo', reason?: string) {
  // one decision at a time: a double click or double Enter while saving is ignored, never sent twice
  if (deciding || goalSaving) return;
  deciding = it.id; decidingType = type; decidingReason = reason ?? ''; shownAlerts.clear();
  document.querySelector(`[data-id="${CSS.escape(it.id)}"] .actions`)?.setAttribute('aria-busy', 'true');
  const pressed = document.querySelector(type === 'refuse' && reason ? `[data-id="${CSS.escape(it.id)}"] [data-reason="${CSS.escape(reason)}"]` : `[data-id="${CSS.escape(it.id)}"] [data-act="${type}"]`); if (pressed) { pressed.textContent = t('saving'); pressed.setAttribute('data-pressed', ''); pressed.setAttribute('aria-disabled', 'true'); } announce(t('saving'));
  // every decision control on the page is locked while one decision saves, not only this card's
  document.querySelectorAll('.actions button, [data-act]').forEach((b) => { if (b !== pressed) (b as HTMLButtonElement).disabled = true; });
  const slow = setTimeout(() => { announce(t('savingSlow')); if (pressed) pressed.textContent = t('savingSlowShort'); }, 4000);
  // one id per press: if the answer is slow the same request is sent once more, and the desk applies it only once
  const req = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
  const body = reason ? { type, id: it.id, reason, req } : { type, id: it.id, req };
  try {
    try { vm = await api('/api/decide', body); } catch (e) { if (!(e instanceof NoAnswer)) throw e; if (pressed) pressed.textContent = t('savingRetry'); vm = await api('/api/decide', body, 5000); }
    state.error = '';
  }
  catch (e) {
    let saved = false;
    if (e instanceof KeyMissing) state.error = t('keyMissing');
    else if (e instanceof NoAnswer) { // two slow answers: show what is stored if the desk answers now, and say only what is known
      state.error = t('unsureSaved');
      try { vm = await api('/api/vm', undefined, 5000); const now = [...vm.today, ...vm.followed, ...vm.decided].find((x) => x.id === it.id); if (now && now.status === EXPECTED[type]) { saved = true; state.error = ''; } else if (now) { state.error = t('notRecordedYet'); recheckLater(it, type); } } catch { /* keep the message */ }
    }
    else {
      // the desk refused or failed: read back what is stored and say exactly that
      try { const fresh = await api('/api/vm'); vm = fresh; const now = [...fresh.today, ...fresh.followed, ...fresh.decided].find((x) => x.id === it.id); saved = !!now && now.status === EXPECTED[type];
        state.error = saved ? '' : now && now.status !== 'open' && type !== 'undo' ? t('alreadyRecorded', { s: t('status_' + now.status) }) : t(type === 'undo' ? 'undoNotSaved' : 'notSaved'); }
      catch (e2) { state.error = t(e2 instanceof KeyMissing ? 'keyMissing' : 'saveError'); }
    }
    if (!saved) { state.errorFor = it.id; if (type === 'refuse') state.reasonsFor = it.id; }
  }
  clearTimeout(slow);
  if (!state.error) state.reasonsFor = '';
  deciding = '';
  const onScreen = !!document.querySelector(`article[data-id="${CSS.escape(it.id)}"]`);
  if (!onScreen) { state.pageNotice = `${text(it).title}: ${state.error || t('status_' + EXPECTED[type])}`; state.pageNoticeKind = state.error ? 'error' : 'info'; }
  render();
  if (state.error && type === 'refuse' && reason) { const rb = document.querySelector(`[data-id="${CSS.escape(it.id)}"] [data-reason="${CSS.escape(reason)}"]`) as HTMLElement | null; rb?.setAttribute('aria-describedby', `err-${cssId(it.id)}`); rb?.focus(); if (!rb) announce(state.error); return; }
  // after a decision focus goes to "Next decision", or to the card's headline when nothing is left: never to Undo,
  // so a second Enter cannot undo what was just recorded
  const scope = `[data-id="${CSS.escape(it.id)}"]`;
  // after an Undo, focus goes to the headline (never to a decision button); after a failed save, back to the button that failed
  const failed = state.error ? document.querySelector(`${scope} [data-act="${type}"]`) : null;
  const target = failed ?? (type === 'undo' ? document.querySelector(`${scope} .headline`) : (document.querySelector(`${scope} [data-act="next"]`) ?? document.querySelector('main h1')));
  if (state.error && target) (target as HTMLElement).setAttribute('aria-describedby', `err-${cssId(it.id)}`);
  ((target ?? document.querySelector('main h1')) as HTMLElement | null)?.focus();
  if (!state.error && onScreen) announce((type === 'undo' ? t('undoneAnnounce') : t('status_' + (type === 'approve' ? 'approved' : type === 'refuse' ? 'refused' : 'deferred'))));
}
/** A save that timed out may still arrive: look once more after 10 s and say what is stored now. */
function recheckLater(it: Item, type: string): void {
  setTimeout(async () => {
    if (deciding || goalSaving) return;
    try { const fresh = await api('/api/vm', undefined, 5000); const now = [...fresh.today, ...fresh.followed, ...fresh.decided].find((x) => x.id === it.id);
      if (now && now.status === EXPECTED[type]) { vm = fresh; if (state.errorFor === it.id) state.error = ''; state.pageNotice = `${text(it).title}: ${t('arrivedAfterAll', { s: t('status_' + EXPECTED[type]) })}`; state.pageNoticeKind = 'info'; render(); } }
    catch { /* the message already says to reload */ }
  }, 10000);
}
const live = h('div', { id: 'live', class: 'sr', 'aria-live': 'polite' }); document.body.append(live);
function announce(msg: string) { live.textContent = ''; setTimeout(() => { live.textContent = msg; }, 30); }

// ---------- routing: every view and item has a link; reload and back keep state ----------
/** the page an item page was opened from ("today", "followed" or "clients/<id>") */
let itemFrom = 'followed', lastHash = location.hash;
function route(): { view: string; id: string } {
  const [, view = 'today', ...rest] = location.hash.split('/');
  let id = ''; try { id = decodeURIComponent(rest.join('/')); } catch { id = ''; }
  return { view: oneOf(view, ['today', 'clients', 'followed', 'item'] as const, 'today'), id };
}
function go(view: string, id = '') { if (deciding || goalSaving) { announce(t('waitSaving')); return; } location.hash = `#/${view}${id ? '/' + encodeURIComponent(id) : ''}`; }
window.addEventListener('beforeunload', (e) => { if (deciding || goalSaving) { e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('click', (e) => { if ((deciding || goalSaving) && (e.target as HTMLElement).closest?.('a[href^="#"]:not(.skip):not(.todecision)')) { e.preventDefault(); announce(t('waitSaving')); } }, true);
window.addEventListener('hashchange', () => { if (location.hash.startsWith('#/item/') && !lastHash.startsWith('#/item/')) { const prev = lastHash.replace(/^#\//, ''); itemFrom = prev.startsWith('clients/') ? prev : prev.startsWith('today') ? 'today' : 'followed'; } lastHash = location.hash; if (deciding || goalSaving) { render(); return; } shownAlerts.clear(); state.goalJustSaved = ''; state.error = ''; state.errorFor = ''; state.goalError = state.goalDraft ? state.goalError : ''; state.goalProvError = ''; state.setError = ''; state.reasonsFor = ''; render(); });

// ---------- glossary: a term is never shown without its meaning one hover, focus or click away ----------
let tipSeq = 0;
/** within one card only the first use of a term is a tab stop; repeats still explain on hover and tap */
let termsSeen: Set<string> | null = null;
function termChip(key: string, label?: string): HTMLElement {
  const g = GLOSSARY[key]!; const id = `tip-${++tipSeq}`;
  const repeat = termsSeen ? termsSeen.has(key) : false; termsSeen?.add(key);
  const tip = h('span', { class: 'tip', role: 'tooltip', id }, g.meaning[state.lang], g.good ? ' ' + g.good[state.lang] : '');
  // keep the explanation inside the window when the word sits near its right edge
  const place = () => requestAnimationFrame(() => { (tip as HTMLElement).style.left = '0px'; const r = tip.getBoundingClientRect(); if (r.width && r.right > innerWidth - 16) (tip as HTMLElement).style.left = `${Math.round(innerWidth - 16 - r.right)}px`; });
  const wrap = h('span', { class: 'term', onmouseenter: place, onfocusin: place, onclick: place, onmouseleave: () => wrap.classList.remove('dismissed'), focusout: () => wrap.classList.remove('dismissed') }, h('button', { class: 'termbtn', type: 'button', 'aria-describedby': id, ...(repeat ? { tabindex: '-1' } : {}), onclick: () => { wrap.classList.remove('dismissed'); wrap.classList.toggle('open'); } }, label ?? g.term[state.lang]), tip);
  return wrap;
}
/** Wrap glossary words found in a sentence. */
/** quoted text is a menu or button name to find on screen: it is never marked as a term */
const QUOTED = /(„[^“”]*[“”]|“[^”]*”|"[^"]*")/;
function rich(textIn: string): DocumentFragment {
  const frag = document.createDocumentFragment();
  const parts = textIn.split(QUOTED);
  if (parts.length > 1) { parts.forEach((part, i) => frag.append(i % 2 ? part : richPlain(part))); return frag; }
  return richPlain(textIn);
}
function richPlain(textIn: string): DocumentFragment {
  const frag = document.createDocumentFragment();
  let rest = textIn;
  while (rest.length) {
    const best = findTerm(rest, state.lang); // forms a sentence needs (definite, plural) are found too
    if (!best) break;
    frag.append(rest.slice(0, best.i)); frag.append(termChip(best.k, rest.slice(best.i, best.i + best.len)));
    rest = rest.slice(best.i + best.len);
  }
  frag.append(rest); return frag;
}
const p = (s: string, cls = '') => h('p', cls ? { class: cls } : {}, rich(s));
function section(title: string, ...body: Child[]): HTMLElement { return h('section', { class: 'sec' }, h('h3', {}, title), ...body); }
/** a top-level part of a page (client page: this month, goal, report, why nothing) */
function part(title: string, ...body: Child[]): HTMLElement { return h('section', { class: 'sec part' }, h('h2', { tabindex: '-1' }, title), ...body); }

// ---------- card ----------
function badge(it: Item): HTMLElement {
  const broken = it.proposal.cls === 'broken', open = it.status === 'open';
  // once decided, the badge no longer says "fix first": the decision state leads
  return h('span', { class: `badge ${open ? (broken ? 'broken' : 'opp') : 'decided'}` }, h('span', { 'aria-hidden': 'true', class: 'glyph' }, broken ? '!' : '+'), t(it.proposal.kind === 'budget_overpace' ? (open ? 'overBudget' : 'overBudget_done') : open ? it.proposal.cls : it.proposal.cls + '_done'));
}
function worthLine(it: Item, c: CardText): HTMLElement {
  if (!it.proposal.value) return h('p', { class: 'worth plain' }, c.worth);
  if (!c.worthRange) return h('p', { class: 'worth' }, h('strong', {}, c.worth));
  return h('p', { class: 'worth' }, h('strong', {}, c.worth), ' ', h('span', { class: 'muted' }, '(', termChip('range', c.worthRange), ')'));
}
function statusBanner(it: Item): HTMLElement | null {
  if (it.status === 'open') return null;
  const canUndo = it.status === 'approved' || it.status === 'refused' || it.status === 'deferred';
  const reason = it.reason && REFUSE_REASONS[it.reason] ? ` — ${REFUSE_REASONS[it.reason]![state.lang]}` : '';
  const waited = it.status === 'approved' && it.decidedOn ? Math.round((Date.parse(vm.asOf) - Date.parse(it.decidedOn)) / 86400000) : 0;
  const extra = it.status === 'approved' ? (waited > 7 ? staleText(it, waited) : t('waitingChange', { d: F().date(it.decidedOn ?? '') })) : it.status === 'change_seen' ? t('measuring', { d: F().date(it.changeDate ?? ''), r: F().date(it.proposal.readOn) }) : it.status === 'deferred' ? F().date(it.until ?? '') : '';
  return h('div', { class: `banner st-${it.status}` }, h('div', {}, h('strong', {}, t('status_' + it.status), reason), extra ? h('p', { class: 'small' }, extra) : null,
      // a failed Undo is shown here, beside the button that failed
      state.error && state.errorFor === it.id ? errP(state.error, { id: `err-${cssId(it.id)}` }, false) : null),
    h('div', { class: 'row' }, nextOpen(it) ? h('button', { type: 'button', class: it.status === 'approved' && it.proposal.cls === 'broken' && (it.decidedOn ?? '') === vm.asOf ? 'btn' : 'btn primary', 'data-act': 'next', onclick: () => go('today', nextOpen(it)!.id) }, t('nextOpen')) : null,
      canUndo ? h('button', { type: 'button', class: 'btn', 'data-act': 'undo', onclick: () => decide(it, 'undo') }, t(it.status === 'deferred' ? 'bringBack' : 'undo')) : null, canUndo ? h('span', { class: 'small muted' }, t('undoNote')) : null));
}
/** The next item still waiting for a decision on Today, after this one (wrapping round), if any. */
function nextOpen(it: Item): Item | null {
  const i = vm.today.findIndex((x) => x.id === it.id); if (i < 0) return null;
  return [...vm.today.slice(i + 1), ...vm.today.slice(0, i)].find((x) => x.status === 'open') ?? null;
}
function actionBar(it: Item, c: CardText): HTMLElement | null {
  if (it.status !== 'open') return null;
  const reasons = h('div', { class: 'reasons', hidden: true, role: 'group', 'aria-labelledby': `rt-${cssId(it.id)}` }, h('p', { class: 'label', id: `rt-${cssId(it.id)}`, tabindex: '-1' }, t('refuseTitle')),
    ...c.refuseReasons.map((r) => h('button', { type: 'button', class: 'btn reason', 'data-reason': r, onclick: () => decide(it, 'refuse', r) }, REFUSE_REASONS[r]![state.lang])));
  if (state.reasonsFor === it.id) reasons.hidden = false;
  return h('div', { class: 'actions', role: 'group', 'aria-labelledby': `dl-${cssId(it.id)}` }, h('span', { class: 'decide-label sr-only', id: `dl-${cssId(it.id)}`, tabindex: '-1' }, t('decisionFor', { c: text(it).title })), state.error && state.errorFor === it.id ? errP(state.error, { id: `err-${cssId(it.id)}` }, false) : null, reasons,
    h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn primary', 'data-act': 'approve', onclick: () => decide(it, 'approve') }, t('approve')),
      h('button', { type: 'button', class: 'btn', 'data-act': 'defer', onclick: () => decide(it, 'defer') }, t('defer')),
      h('button', { type: 'button', class: 'btn', 'data-act': 'refuse', 'aria-expanded': String(!reasons.hidden), onclick: (e) => { if (deciding) return; reasons.hidden = !reasons.hidden; state.reasonsFor = reasons.hidden ? '' : it.id; (e.currentTarget as HTMLElement).setAttribute('aria-expanded', String(!reasons.hidden)); if (!reasons.hidden) (reasons.querySelector('.label') as HTMLElement).focus(); } }, t('refuse')),
    ));
}
function evidence(it: Item): HTMLElement {
  const level = state.evidence.get(it.id) ?? 0;
  const toggle = h('button', { type: 'button', class: 'btn', 'data-act': 'evidence', 'aria-expanded': String(level > 0), onclick: () => { state.evidence.set(it.id, level ? 0 : 1); render(); } }, level ? t('hideEvidence') : t('evidence'));
  if (!level) return h('div', { class: 'evidence' }, toggle);
  const rows = it.proposal.evidence.map((e) => evidenceRow(e, state.lang)), deep = level > 1;
  const table = h('table', { class: 'data' }, h('thead', {}, h('tr', {}, h('th', {}, t('evMetric')), h('th', { class: 'num' }, t('evValue')), h('th', {}, t('evPeriod')), deep ? h('th', {}, t('evHow')) : null, deep ? h('th', {}, t('evFrom')) : null)),
    h('tbody', {}, ...rows.map((r) => h('tr', {}, h('td', {}, r.metric), h('td', { class: 'num' }, r.value), h('td', {}, r.period), deep ? h('td', { class: 'mono' }, r.how) : null, deep ? h('td', { class: 'mono' }, r.from) : null))));
  return h('div', { class: 'evidence' }, toggle, table,
    h('button', { type: 'button', class: 'btn ghost', 'data-act': 'how', 'aria-expanded': String(deep), onclick: () => { state.evidence.set(it.id, deep ? 1 : 2); render(); } }, deep ? '− ' : '+ ', t('evHow')),
    it.proposal.value ? h('p', { class: 'muted small' }, t('valueAssumption')) : null);
}
/** Copy to the clipboard; if the browser refuses, say so beside the button instead of failing silently. */
function copyOrSay(text: string, btn: HTMLElement, label: string) {
  const fail = () => { btn.textContent = t(label); const old = btn.parentElement?.querySelector('.copyfail'); old?.remove(); btn.insertAdjacentElement('afterend', h('p', { class: 'copyfail', role: 'alert' }, t('copyFailed'))); };
  if (!navigator.clipboard) return fail();
  navigator.clipboard.writeText(text).then(() => { btn.textContent = t('copied'); announce(t('copied')); }, fail);
}
function handover(c: CardText, it: Item): HTMLElement | null {
  if (!c.handover) return null;
  const hv = c.handover, msg = hv.message;
  const btn = h('button', { type: 'button', class: 'btn', onclick: () => { copyOrSay(msg, btn, 'copy'); } }, t('copy'));
  // who on its own line; the condition first if there is one; what to press after sending only while the item is still open
  return section(t('handoverTitle'), hv.when ? h('p', { class: 'handwhen' }, hv.when) : null,
    h('p', { class: 'handto' }, h('strong', {}, t('handoverTo'), ': '), hv.to), h('p', {}, hv.how),
    h('blockquote', { class: 'msg' }, msg), h('p', { class: 'muted small' }, t('handoverNote')), btn, it.status === 'open' ? h('p', {}, hv.after) : null);
}
/** Something broken for this client is still open, or was decided but the fix has not yet been seen in the account. */
function brokenFor(clientId: string): 'broken' | 'over' | null {
  const its = [...vm.today, ...vm.followed].filter((i) => i.proposal.clientId === clientId && i.proposal.cls === 'broken' && (i.status === 'open' || i.status === 'approved'));
  return !its.length ? null : its.every((i) => i.proposal.kind === 'budget_overpace') ? 'over' : 'broken'; // spending over the budget is named as such, not as "something broken"
}
/** a budget card for this client was already shown or decided this month: no extra message is asked for */
function budgetCardThisMonth(clientId: string): boolean {
  const monthStart = vm.asOf.slice(0, 8) + '01';
  return [...vm.today, ...vm.followed].some((i) => i.proposal.clientId === clientId && i.proposal.kind === 'budget_overpace' && i.status !== 'measured' && i.status !== 'withdrawn' && (i.status === 'open' || (i.decidedOn ?? '') >= monthStart));
}
/** a direct link to the broken item, so the status line itself says where to act */
function brokenItemLink(clientId: string): HTMLElement | null {
  const it = [...vm.today, ...vm.followed].find((i) => i.proposal.clientId === clientId && i.proposal.cls === 'broken' && i.proposal.kind !== 'budget_overpace' && (i.status === 'open' || i.status === 'approved'));
  if (!it) return null;
  return h('a', { href: it.status === 'open' ? `#/today/${encodeURIComponent(it.id)}` : `#/item/${encodeURIComponent(it.id)}` }, h('strong', {}, t('whatToDo')));
}
/** Clients that need a message to the lead today without a card: counting to check, or spend over the plan with no budget step. */
/** clients that need something today without a card: a counting check, or a message about spend over plan */
function clientsNeedingMessage(): { watch: number; over: number; watchIds: string[]; overIds: string[] } {
  const monthStart = vm.asOf.slice(0, 8) + '01';
  const watch = vm.clients.filter((c) => vm.refusals.some((r) => r.clientId === c.clientId && r.reasonKey === 'tracking_watch') && !trackingCardFor(c.clientId));
  const over = vm.clients.filter((c) => c.overPct !== null && ![...vm.today, ...vm.followed].some((i) => i.proposal.clientId === c.clientId && i.proposal.kind === 'budget_overpace' && i.status !== 'measured' && i.status !== 'withdrawn' && (i.status === 'open' || (i.decidedOn ?? '') >= monthStart)));
  // with one client the link opens that client's page, with several the Clients table
  return { watch: watch.length, over: over.length, watchIds: watch.map((c) => c.clientId), overIds: over.map((c) => c.clientId) };
}
/** A card about stopped counting is on the desk or being followed for this client: then a watch line would only repeat it. */
function trackingCardFor(clientId: string): boolean {
  return [...vm.today, ...vm.followed].some((i) => i.proposal.clientId === clientId && i.proposal.kind === 'tracking_stopped' && i.status !== 'measured' && i.status !== 'refused' && i.status !== 'withdrawn');
}
/** "Why nothing is proposed": one line per campaign and check; a campaign whose near-misses point both ways (more budget AND too expensive) gets one line that says so. */
/** A budget step measured as working this month, while the month is over the plan again: say both, never "worked" alone. */
function withOverAgain(it: Item, o: { verdict: string; lines: string[] }): { verdict: string; lines: string[] } {
  if (it.proposal.kind !== 'budget_overpace' || it.outcome?.kind !== 'restored' || (it.decidedOn ?? '').slice(0, 7) !== vm.asOf.slice(0, 7)) return o;
  const cl = vm.clients.find((x) => x.clientId === it.proposal.clientId);
  if (!cl || cl.overPct === null) return o;
  return { verdict: t('overAgainVerdict'), lines: [t('overAgain', { d: F().date(it.proposal.readOn) }), ...o.lines] };
}
function whyList(refs: ViewModel['refusals'], clientId = ''): HTMLElement {
  const list = refs.filter((r) => r.reasonKey !== 'tracking_watch').filter((r, i, rs) => rs.findIndex((x) => x.campaignId === r.campaignId && x.check === r.check) === i);
  const both = new Set(list.filter((r) => r.check === 'budget_limited_winner' && list.some((x) => x.campaignId === r.campaignId && x.check === 'campaign_over_target')).map((r) => r.campaignId));
  const lines: HTMLElement[] = [];
  const brokenIt = clientId && brokenFor(clientId) === 'broken' ? [...vm.today, ...vm.followed].find((i) => i.proposal.clientId === clientId && i.proposal.cls === 'broken' && i.proposal.kind !== 'budget_overpace' && (i.status === 'open' || i.status === 'approved')) : null;
  if (brokenIt) lines.push(h('li', {}, h('strong', {}, t('whyBrokenFirst', { k: text(brokenIt).title }))));
  for (const r of list) {
    if (r.campaignId && both.has(r.campaignId)) { if (r.check === 'budget_limited_winner') lines.push(h('li', {}, t('mixedSignals', { c: clipName(vm.names[r.campaignId] || r.campaignId) }))); continue; }
    lines.push(h('li', {}, rich(refusalText(r, vm.names, state.lang))));
  }
  return lines.length ? h('ul', {}, ...lines) : h('p', {}, t('noRefusals'));
}
/** What to do about a change approved more than a week ago that is still not seen. A budget step from a month that has ended no longer applies. */
function staleText(i: Item, waited: number): string {
  if (i.proposal.kind === 'budget_overpace' && (i.decidedOn ?? '').slice(0, 7) < vm.asOf.slice(0, 7)) return t('staleBudgetPast', { n: waited });
  if (waited > 14) return t('staleLong', { n: waited });
  return t(['tracking_stopped', 'ads_disapproved'].includes(i.proposal.kind) ? 'staleHandover' : 'staleApproval', { n: waited });
}
/** A broken item that was fixed here before and is back: the earlier fix did not remove the cause. */
function repeatNote(it: Item): HTMLElement | null {
  if (it.proposal.cls !== 'broken') return null;
  const before = it.fixedBefore ?? [];
  if (!before.length) return null;
  return h('p', { class: 'repeat', role: 'note' }, t(it.proposal.kind === 'ads_disapproved' ? 'repeatAds' : 'repeatBroken', { d: before.map((d) => F().date(d)).join(', ') }));
}
function fullCard(it: Item, headingLevel = 'h2'): HTMLElement {
  termsSeen = new Set(); try { return fullCardInner(it, headingLevel); } finally { termsSeen = null; }
}
function fullCardInner(it: Item, headingLevel: string): HTMLElement {
  const c = text(it), o = it.outcome ? withOverAgain(it, outcomeText(it.outcome, state.lang, verticalOf(it.proposal.clientId), it.proposal.kind)) : null;
  const more = h('details', { class: 'more', ...(state.more.has(it.id) ? { open: true } : {}), ontoggle: (e) => { const d = e.currentTarget as HTMLDetailsElement; if (d.open) state.more.add(it.id); else state.more.delete(it.id); } },
    h('summary', {}, t('more')),
    section(t('sayTitle'), h('blockquote', {}, c.say)),
    h('div', { class: 'three' }, section(t('changesTitle'), p(c.changes)), section(t('staysTitle'), p(c.stays)), section(t('nothingTitle'), p(c.ifNothing))));
  return h('article', { class: `card ${it.proposal.cls}${it.status === 'open' ? '' : ' decided'}`, 'data-id': it.id, 'aria-labelledby': `h-${cssId(it.id)}` },
    h('div', { class: 'cardbody' },
      h('header', {}, badge(it), h('span', { class: 'where' }, c.client, c.where ? ' · ' + c.where : '')),
      h(headingLevel, { id: `h-${cssId(it.id)}`, class: 'headline', tabindex: '-1' }, c.headline),
      it.status === 'open' ? h('a', { href: '#', class: 'todecision small', onclick: (e: Event) => { e.preventDefault(); (document.querySelector(`[data-id="${CSS.escape(it.id)}"] .actions .decide-label`) as HTMLElement | null)?.focus(); } }, t('toDecision')) : null,
      worthLine(it, c), repeatNote(it), statusBanner(it),
      o ? section(t('outcomeTitle'), h('p', { class: `verdict v-${o.verdict === t('overAgainVerdict') ? 'mixed' : it.outcome!.verdict ?? it.outcome!.kind}` }, h('strong', {}, o.verdict)), ...o.lines.map((l) => p(l))) : null,
      c.before.length ? section(t('beforeTitle'), h('ul', { class: 'before' }, ...c.before.map((b) => h('li', {}, rich(b))))) : null,
      // the "still to do" note shows from the next morning on, not right after the decision
      it.status === 'open' || it.status === 'approved' ? section(t('doTitle'), it.status === 'approved' ? h('p', { class: 'todonote' }, t((it.decidedOn ?? '') < vm.asOf ? 'stepsStillToDo' : 'stepsJustTaken')) : null, h('p', { class: 'muted small' }, c.effort, ' · ', t('menuNote')), h('ol', { class: 'steps' }, ...c.steps.map((s) => h('li', {}, rich(s)))),
        h('h4', {}, t('afterTitle')), p(c.after), h('h4', {}, t('wrongTitle')), h('ul', {}, ...c.wrong.map((w) => h('li', {}, rich(w))))) :
        section(t('doTitle'), h('p', { class: 'decidednote' }, t('stepsForReference')), h('details', { class: 'more steps-done' }, h('summary', {}, t('showSteps')), h('p', { class: 'muted small' }, c.effort, ' · ', t('menuNote')), h('ol', { class: 'steps' }, ...c.steps.map((s) => h('li', {}, rich(s)))),
        h('h4', {}, t('afterTitle')), p(c.after), h('h4', {}, t('wrongTitle')), h('ul', {}, ...c.wrong.map((w) => h('li', {}, rich(w)))))),
      // why comes after what to do: the steps are seen before the always-visible approve button invites a click
      section(t('whyTitle'), h('p', { class: 'strength' }, h('strong', {}, c.strength, '. '), h('span', { class: 'muted' }, c.strengthHelp)), h('ul', {}, ...c.why.map((w) => h('li', {}, rich(w))))),
      // how to undo it and when it is read are part of every proposal (rules 5): always visible, never behind "More"
      h('div', { class: 'two' }, section(t('undoTitle'), p(c.undo)), section(t('checkTitle'), p(c.check))),
      handover(c, it), more, evidence(it)),
    actionBar(it, c));
}
const cssId = (id: string) => id.replace(/[^A-Za-z0-9_-]/g, '_');

// ---------- today ----------
function summary(): HTMLElement {
  const open = openItems(), broken = open.filter((i) => i.proposal.cls === 'broken').length, done = vm.today.length - open.length;
  const waiting = vm.followed.filter((i) => i.status === 'approved').length, measuring = vm.followed.filter((i) => i.status === 'change_seen').length;
  const failed = vm.sources.filter((x) => !x.ok);
  const ageOf = (i: Item) => (Date.parse(vm.asOf) - Date.parse(i.decidedOn ?? vm.asOf)) / 86400000;
  const stale = vm.followed.filter((i) => i.status === 'approved' && i.decidedOn && ageOf(i) > 7 && ageOf(i) <= 14).length;
  const need = clientsNeedingMessage();
  // past two weeks without the change in the account, a step goes to the team lead the same day
  // one line per step past two weeks, naming the client and the days, so it is never counted twice
  const veryStaleItems = vm.followed.filter((i) => i.status === 'approved' && i.decidedOn && !(i.proposal.kind === 'budget_overpace' && i.decidedOn.slice(0, 7) < vm.asOf.slice(0, 7)) && ageOf(i) > 14);
  const head = open.length === 0 ? (vm.today.length ? t('allDone') : t('quiet', { n: vm.clients.length })) : open.length === 1 ? t('needsYou1') : t('needsYou', { n: open.length });
  return h('div', { class: 'summary' },
    h('h1', { tabindex: '-1', id: 'top' }, head),
    broken ? h('p', { class: 'lead' }, t('ofWhichBroken', { n: broken })) : null,
    vm.today.length ? h('p', { class: 'muted' }, t('checkedAt', { d: F().date(vm.asOf) }), ' ' + t('progress', { done, all: vm.today.length }) + '' + '.') : h('p', { class: 'muted' }, t('checkedAt', { d: F().date(vm.asOf) }), ' ', h('a', { href: '#/clients' }, t('quietNext'))),
    waiting + measuring ? h('p', { class: 'muted inmotion' }, h('span', {}, t('inMotionLead') + [waiting ? t(waiting === 1 ? 'inMotionA1' : 'inMotionA', { a: waiting }) : '', measuring ? t('inMotionB', { b: measuring }) : ''].filter(Boolean).join(' · ') + '.'),
      stale ? ' ' : null, stale ? h('a', { href: '#/followed', class: 'stale' }, h('span', { 'aria-hidden': 'true', class: 'glyph' }, '!'), ' ', t('staleOf', { n: stale })) : null) : null,
    // work without a card is counted next to the headline, and only the notes actually present are named
    need.watch + need.over + veryStaleItems.length ? h('details', { class: 'alsotoday', ...(state.alsoOpen || !open.length ? { open: true } : {}), ontoggle: (e: Event) => { state.alsoOpen = (e.currentTarget as HTMLDetailsElement).open; } }, h('summary', { class: 'lead' }, t(open.length ? 'alsoTodaySummary' : 'alsoToday', { n: need.watch + need.over + veryStaleItems.length })), h('p', { class: 'small muted' }, t('alsoTodayNote')), h('ul', {},
      ...veryStaleItems.map((i) => h('li', {}, h('a', { href: `#/item/${encodeURIComponent(i.id)}` }, t('veryStaleOne', { c: vm.names[i.proposal.clientId] ?? i.proposal.clientId, n: Math.floor(ageOf(i)) })))),
      // one line per client, each naming the client and linking to its page
      ...need.watchIds.map((id) => h('li', {}, h('a', { href: `#/clients/${encodeURIComponent(id)}` }, t('alsoWatchNamed', { c: vm.names[id] ?? id })))),
      ...need.overIds.map((id) => h('li', {}, h('a', { href: `#/clients/${encodeURIComponent(id)}` }, t('alsoOverNamed', { c: vm.names[id] ?? id })))))) : null,
    vm.held.length ? h('p', { class: 'muted' }, t('held', { n: vm.held.length, b: vm.budget.limit }), ' ', h('button', { type: 'button', class: 'link', 'aria-expanded': String(state.heldOpen), onclick: () => { state.heldOpen = !state.heldOpen; render(); } }, t('heldShow'))) : null,
    state.heldOpen ? h('ul', {}, ...vm.held.map((pr) => h('li', {}, vm.names[pr.clientId] ?? '', ' — ', kindName(pr.kind, state.lang)))) : null,
    vm.storeWarnings ? h('p', { class: 'banner st-refused', role: 'status' }, t('storeWarn', { n: vm.storeWarnings })) : null,
    ...failed.map((x) => h('p', { class: 'banner st-refused', role: 'status' }, t('sourceFail', { c: vm.names[x.clientId] ?? x.clientId, s: x.source }))));
}
function listItem(it: Item, n: number, selected: boolean): HTMLElement {
  const c = text(it);
  return h('a', { href: `#/today/${encodeURIComponent(it.id)}`, class: `mini ${it.proposal.cls}${selected ? ' sel' : ''}${it.status !== 'open' && it.status !== 'approved' ? ' done' : ''}${it.status === 'approved' ? ' taken' : ''}`, 'data-id': it.id, 'aria-current': selected ? 'true' : 'false' },
    h('span', { class: 'ord', 'aria-hidden': 'true' }, String(n)), h('span', { class: 'sr-only' }, t('rankOf', { n, all: vm.today.length }) + ' '),
    h('span', { class: 'minibody' }, h('span', { class: 'minihead' }, badge(it), it.status !== 'open' ? h('span', { class: 'state' }, h('span', { 'aria-hidden': 'true' }, it.status === 'refused' ? '✕ ' : it.status === 'deferred' ? '⏸ ' : '✓ '), t('short_' + it.status)) : null),
      h('span', { class: 'minititle' }, c.title), h('span', { class: 'muted small' }, c.client, ' · ', it.proposal.value ? t(it.proposal.kind === 'wasted_search_term' ? 'perMonthUpTo' : 'perMonth', { v: F().money(it.proposal.value.mid) }) : t('noMoney'))));
}
function today(sel: string): HTMLElement {
  const cur = vm.today.find((i) => i.id === currentId(sel));
  return h('div', {}, summary(), vm.today.length ? h('div', { class: 'split' },
    h('nav', { class: 'list', 'aria-label': t('decisionList') }, ...vm.today.map((i, k) => listItem(i, k + 1, i === cur))),
    h('div', { class: 'pane' }, cur ? fullCard(cur) : null)) : null);
}

// ---------- clients ----------
function clientsTable(): HTMLElement {
  const Fm = F(), rank = { off: 0, at_risk: 1, unknown: 2, likely_on: 3, on: 4 } as Record<string, number>;
  // rows that need a message today (over the plan, or counting to check) come right after rows with open decisions
  const needs = (c: ViewModel['clients'][number]) => (c.overPct !== null || vm.refusals.some((r) => r.clientId === c.clientId && r.reasonKey === 'tracking_watch') ? 1 : 0);
  const isBroken = (c: ViewModel['clients'][number]) => (brokenFor(c.clientId) === 'broken' ? 1 : 0);
  const sorted = [...vm.clients].sort((a, b) => b.open - a.open || isBroken(b) - isBroken(a) || needs(b) - needs(a) || rank[a.course]! - rank[b.course]! || a.name.localeCompare(b.name));
  const rows = sorted.map((c) => {
    const W = resultWords(c.vertical, state.lang);
    const goal = c.goalTarget <= 0 ? t('noGoalShort') : c.goalKind === 'cpa' ? t('goalCpaShort', { t: Fm.moneyExact(c.goalTarget), x: W.one }) : t('goalRoasShort', { t: Fm.moneyExact(c.goalTarget) });
    const now = c.actual === null ? '—' : `${c.goalKind === 'cpa' ? t('perOne', { v: Fm.moneyExact(c.actual), x: W.one }) : t('perEuro', { v: Fm.moneyExact(c.actual) })} (${Fm.moneyExact(c.actualLow ?? 0)} – ${c.actualHigh === null ? '∞' : Fm.moneyExact(c.actualHigh)})`;
    const overPct = c.overPct ?? 0, over = c.overPct !== null;
    return h('tr', { 'data-client': c.clientId },
      h('th', { scope: 'row' }, h('a', { href: `#/clients/${encodeURIComponent(c.clientId)}` }, c.name), vm.refusals.some((r) => r.clientId === c.clientId && r.reasonKey === 'tracking_watch') && !trackingCardFor(c.clientId) ? h('span', { class: 'chip warn watch', title: t('watchHereHelp') }, h('span', { 'aria-hidden': 'true', class: 'glyph' }, '?'), t('watchHere'), h('span', { class: 'sr-only' }, ' — ', t('watchHereHelp'))) : null),
      h('td', {}, goal, c.goalStatus === 'provisional' && c.goalTarget > 0 ? h('span', { class: 'chip warn' }, t('provisional')) : null),
      h('td', { class: brokenFor(c.clientId) === 'broken' ? 'muted' : '' }, now),
      brokenFor(c.clientId) === 'broken' ? h('td', { class: 'course c-off' }, h('span', { class: 'chip', title: t('brokenHereHelp') }, h('span', { 'aria-hidden': 'true', class: 'glyph' }, '!'), t('brokenHere'), h('span', { class: 'sr-only' }, ' — ', t('brokenHereHelp')))) :
      c.goalTarget <= 0 ? h('td', { class: 'course c-unknown' }, h('span', { class: 'chip', title: t('noGoalCourseHelp') }, h('span', { 'aria-hidden': 'true', class: 'glyph' }, '?'), t('noGoalCourse'), h('span', { class: 'sr-only' }, ' — ', t('noGoalCourseHelp')))) :
      h('td', { class: `course c-${c.course}` }, h('span', { class: 'chip', title: t(`course_${c.course}_help`) }, h('span', { 'aria-hidden': 'true', class: 'glyph' }, c.course === 'on' ? '✓' : c.course === 'likely_on' ? '~' : c.course === 'off' ? '✕' : c.course === 'at_risk' ? '↓' : '?'), t('course_' + c.course), h('span', { class: 'sr-only' }, ' — ', t(`course_${c.course}_help`)))),
      h('td', { class: over ? 'mark' : '' }, (c.monthPlan > 0 ? t('projected', { p: Fm.money(c.monthProjected), plan: Fm.money(c.monthPlan) }) : t('projectedNoPlan', { p: Fm.money(c.monthProjected) })), over ? h('strong', {}, ' · ', t('overPlan', { pct: overPct })) : null, over && budgetCardThisMonth(c.clientId) ? h('span', { class: 'small muted' }, ' (', t('overHasCard'), ')') : null),
      h('td', { class: `num ${c.open ? 'need' : ''}` }, c.open ? h('strong', {}, String(c.open)) : '–'), h('td', { class: 'num' }, c.inProgress ? String(c.inProgress) : '–'));
  });
  const legendList = h('ul', { class: 'legend small' }, ...(['on', 'likely_on', 'at_risk', 'off', 'unknown'] as const).map((k) => h('li', {}, h('strong', {}, t('course_' + k)), ': ', t(`course_${k}_help`))),
    h('li', {}, h('strong', {}, t('brokenHere')), ': ', t('brokenHereHelp')), h('li', {}, h('strong', {}, t('watchHere')), ': ', t('watchHereHelp')), h('li', {}, h('strong', {}, t('noGoalCourse')), ': ', t('noGoalCourseHelp')), h('li', {}, t('legendMark')), h('li', {}, t('legendGrey')), h('li', {}, t('progressHelp')));
  const legend = h('details', { class: 'legendbox', open: state.legendOpen, toggle: (e) => { state.legendOpen = (e.currentTarget as HTMLDetailsElement).open; persist(); } }, h('summary', {}, t('legendTitle')), legendList);
  return h('div', {}, legend, h('table', { class: 'data clients' },
    h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, t('colClient')), h('th', { scope: 'col', title: t('goalHelp') }, t('colGoal')), h('th', { scope: 'col' }, t('colNow'), ' · ', termChip('range')), h('th', { scope: 'col' }, t('colCourse')), h('th', { scope: 'col' }, t('colMonth')), h('th', { scope: 'col', class: 'num' }, t('colOpen')), h('th', { scope: 'col', class: 'num' }, t('colProgress')))),
    h('tbody', {}, ...rows)));
}
function clientDetail(clientId: string): HTMLElement {
  const c = vm.clients.find((x) => x.clientId === clientId); if (!c) return h('p', {}, '—');
  const items = vm.today.filter((i) => i.proposal.clientId === clientId), followed = vm.followed.filter((i) => i.proposal.clientId === clientId), refs = vm.refusals.filter((r) => r.clientId === clientId);
  return h('div', { class: 'clientdetail' }, h('p', {}, h('a', { href: '#/clients' }, '← ', t('navClients'))), h('h1', { tabindex: '-1' }, c.name),
    brokenFor(c.clientId) === 'broken' ? h('p', {}, h('strong', {}, t('brokenHere')), ' — ', t('brokenHerePage'), ' ', brokenItemLink(c.clientId)) :
    c.goalTarget > 0 ? h('div', { class: 'statusblock' }, h('p', {}, h('strong', {}, t(`course_${c.course}`)), ' — ', t(c.course === 'at_risk' || c.course === 'off' ? `course_${c.course}_page` : `course_${c.course}_help`), refs.some((r) => r.reasonKey === 'tracking_watch') ? ' ' + t('courseInDoubt') : null), h('p', {}, t('colGoal'), ': ', c.goalKind === 'cpa' ? t('goalCpaShort', { t: F().moneyExact(c.goalTarget), x: resultWords(c.vertical, state.lang).one }) : t('goalRoasShort', { t: F().moneyExact(c.goalTarget) }), c.actual !== null ? ` · ${t('colNow')}: ${F().moneyExact(c.actual)}` : '')) : h('p', {}, h('strong', {}, rich(t('goalNone')))),
    ...refs.filter((r) => r.reasonKey === 'tracking_watch' && !trackingCardFor(clientId)).map((r) => (() => { const w = watchParts(r, state.lang); return h('div', { class: 'watchbox', role: 'note' }, h('h2', {}, t('boxCountingCheck')), h('p', {}, w.lead), h('ol', {}, ...w.steps.map((x) => h('li', {}, rich(x)))), h('p', { class: 'small' }, w.after)); })()),
    (() => { const pct = c.overPct;
      const monthStart = vm.asOf.slice(0, 8) + '01', hasStep = items.some((i) => i.proposal.kind === 'budget_overpace') || followed.some((i) => i.proposal.kind === 'budget_overpace' && (i.decidedOn ?? '') >= monthStart);
      // already over: say so plainly (a per-day pace of €0 would hide it)
      const already = c.monthPlan > 0 && c.monthSpend > c.monthPlan;
      return (pct !== null || already) && !hasStep ? h('div', { class: 'watchbox', role: 'note' }, h('h2', {}, t('boxBudget')), h('p', {}, already ? t('overAlready', { over: F().money(c.monthSpend - c.monthPlan), s: F().money(c.monthSpend), plan: F().money(c.monthPlan) }) : t('overNoCard', { pct: pct ?? 0, p: F().money(c.monthProjected), plan: F().money(c.monthPlan) })), h('p', { class: 'small muted' }, t('overSource'))) : null; })(),
    ...items.map((i) => fullCard(i)),
    planSection(c),
    reportSection(c),
    part(t(items.length ? 'whyNothingElse' : 'whyNothing'), whyList(refs, c.clientId)),
    // postponed items of this client, so one can be brought back before its week is over
    (() => { const post = vm.decided.filter((i) => i.proposal.clientId === clientId && i.status === 'deferred'); return post.length ? part(t('postponedTitle'), h('ul', {}, ...post.map((i) => h('li', {}, h('a', { href: `#/item/${encodeURIComponent(i.id)}` }, text(i).title), ' — ', t('postponedUntil', { d: F().date(i.until ?? '') }))))) : null; })(),
    followed.length ? part(t('navFollowed'), followedTable(followed, false)) : null);
}

// ---------- client report draft: assembled from the same traceable figures; the desk never sends it ----------
function reportSection(c: ViewModel['clients'][number]): HTMLElement {
  const pl = vm.planning[c.clientId]; if (!pl) return h('div', {});
  const r = reportText(pl.report, c.name, c.vertical, vm.names, state.lang), whole = [r.title, '', ...r.paragraphs].join('\n');
  const btn = h('button', { type: 'button', class: 'btn', id: 'report-copy', onclick: () => { copyOrSay(whole, btn, 'reportCopy'); } }, t('reportCopy'));
  const ev = pl.report.evidence.map((e) => evidenceRow(e, state.lang));
  return part(t('reportTitleShort'), h('p', { class: 'small muted' }, t('reportForLead')),
    brokenFor(c.clientId) === 'broken' ? h('p', { class: 'banner st-refused' }, t('reportUnreliable')) : null,
    h('details', { class: 'more', id: 'report' }, h('summary', {}, r.title),
    h('p', { class: 'muted small' }, r.note), h('blockquote', { class: 'msg' }, ...r.paragraphs.map((x) => h('p', {}, x))), btn,
    h('table', { class: 'data' }, h('thead', {}, h('tr', {}, h('th', {}, t('evMetric')), h('th', { class: 'num' }, t('evValue')), h('th', {}, t('evPeriod')), h('th', {}, t('evHow')))),
      h('tbody', {}, ...ev.map((x) => h('tr', {}, h('td', {}, x.metric), h('td', { class: 'num' }, x.value), h('td', {}, x.period), h('td', { class: 'mono' }, x.how)))))));
}

// ---------- settings: what may change by itself, what did, and how to put it back ----------
function settingsSection(): HTMLElement {
  const changed = vm.params.filter((p) => vm.paramHistory.some((x) => x.name === p.name)), Fm = F();
  const sig = (x: number) => x.toLocaleString(state.lang === 'bg' ? 'bg-BG' : 'en-GB', { maximumSignificantDigits: 4 });
  const label = (name: string) => (UI[`param_${name}`] ? t(`param_${name}`) : name);
  const why = (name: string) => { const last = [...vm.paramHistory].reverse().find((x) => x.name === name)!; return last.by === 'learning' ? t('setByLearning', { d: Fm.date(last.date), why: last.ruleKey && UI[`rule_${last.ruleKey}`] ? t(`rule_${last.ruleKey}`) : '' }) : t('setByHuman', { d: Fm.date(last.date) }); };
  const reset = async (name: string) => {
    if (goalSaving || deciding) { announce(t('waitSaving')); return; } goalSaving = true; shownAlerts.clear();
    resetPending = name; lockReset(); announce(t('saving'));
    const slow = setTimeout(() => { announce(t('savingSlow')); const b = document.querySelector(`[data-reset="${CSS.escape(name)}"]`); if (b) b.textContent = t('savingSlowShort'); }, 4000);
    try { vm = await api('/api/reset', { name }); state.setError = ''; } catch (e) { // read back: if the setting now has its default value, the reset was stored
      try { vm = await api('/api/vm', undefined, 5000); const p = vm.params.find((x) => x.name === name); state.setError = p && p.value === p.default ? '' : t(e instanceof NoAnswer ? 'unsureSaved' : 'resetNotSaved'); }
      catch (e2) { state.setError = t(e2 instanceof KeyMissing || e instanceof KeyMissing ? 'keyMissing' : e instanceof NoAnswer ? 'unsureSaved' : 'saveError'); } }
    finally { clearTimeout(slow); goalSaving = false; resetPending = ''; }
    if (!document.getElementById('settings')) { state.pageNotice = `${label(name)}: ${state.setError || t('resetDone', { s: label(name) })}`; state.pageNoticeKind = state.setError ? 'error' : 'info'; }
    render(); if (!state.setError) announce(t('resetDone', { s: label(name) }));
    ((document.querySelector('#settings summary') ?? document.querySelector('main h1')) as HTMLElement | null)?.focus(); };
  return h('details', { class: 'more', id: 'settings', ...(state.settingsOpen || state.setError ? { open: true } : {}), ontoggle: (e: Event) => { state.settingsOpen = (e.currentTarget as HTMLDetailsElement).open; } }, h('summary', {}, t('settingsTitle')), h('p', { class: 'small' }, t('settingsIntro')),
    state.setError ? errP(state.setError) : null,
    changed.length ? h('table', { class: 'data' }, h('thead', {}, h('tr', {}, h('th', {}, t('setCol')), h('th', { class: 'num' }, t('setNow')), h('th', { class: 'num' }, t('setDefault')), h('th', {}, t('setWhy')), h('th', {}, ''))),
      h('tbody', {}, ...changed.map((p) => h('tr', {}, h('td', {}, label(p.name)), h('td', { class: 'num' }, sig(p.value)), h('td', { class: 'num' }, sig(p.default)), h('td', {}, why(p.name)),
        h('td', {}, p.value !== p.default ? h('button', { type: 'button', class: 'btn', 'data-reset': p.name, onclick: () => void reset(p.name) }, t('setReset')) : null)))))
      : h('p', {}, t('settingsNone')),
    h('details', { class: 'more' }, h('summary', {}, t('setAll')), h('table', { class: 'data' }, h('thead', {}, h('tr', {}, h('th', {}, t('setCol')), h('th', { class: 'num' }, t('setNow')), h('th', { class: 'num' }, t('setDefault')), h('th', {}, t('setLimits')))),
      h('tbody', {}, ...vm.params.map((p) => h('tr', {}, h('td', {}, UI[`param_${p.name}`] ? label(p.name) : h('span', { class: 'mono' }, p.name)), h('td', { class: 'num' }, sig(p.value)), h('td', { class: 'num' }, sig(p.default)), h('td', {}, `${sig(p.min)} – ${sig(p.max)}`)))))));
}

// ---------- planning: where the month is heading, and the goal ----------
let goalSaving = false, goalPressed = '', resetPending = '';
/** While a setting is reset: its button says "Saving…" and keeps focus (aria-disabled); the other reset buttons are locked. */
function lockReset(): void {
  if (!resetPending) return;
  document.querySelectorAll('[data-reset]').forEach((b) => { if (b.getAttribute('data-reset') === resetPending) { b.textContent = t('saving'); b.setAttribute('aria-disabled', 'true'); } else (b as HTMLButtonElement).disabled = true; });
}
/** While a goal saves: the pressed button says "Saving…" and keeps focus (aria-disabled), the other buttons are locked, the fields are read-only. */
function lockGoal(pressedId = goalPressed): void {
  goalPressed = pressedId;
  document.querySelectorAll('.goalform button, #g-provisional').forEach((b) => { if ((b as HTMLElement).id === pressedId) { b.textContent = t('saving'); b.setAttribute('aria-disabled', 'true'); } else (b as HTMLButtonElement).disabled = true; });
  document.querySelectorAll('.goalform input, .goalform select').forEach((x) => { x.setAttribute('readonly', ''); x.setAttribute('aria-readonly', 'true'); if (x.tagName === 'SELECT') (x as HTMLSelectElement).disabled = true; });
}
function planSection(c: ViewModel['clients'][number]): HTMLElement {
  const pl = vm.planning[c.clientId]; if (!pl) return h('div', {});
  const Fm = F(), f = pl.forecast, W = resultWords(c.vertical, state.lang), hasGoal = c.goalTarget > 0;
  const goalText = (kind: string, target: number) => (kind === 'cpa' ? t('goalCpaShort', { t: Fm.moneyExact(target), x: W.one }) : t('goalRoasShort', { t: Fm.moneyExact(target) }));
  const send = async (body: unknown, fromSuggestion = false) => {
    if (goalSaving || deciding) { announce(t('waitSaving')); return; } goalSaving = true; shownAlerts.clear(); lockGoal(fromSuggestion ? 'g-provisional' : 'g-save'); announce(t('saving'));
    const slowG = setTimeout(() => announce(t('savingSlow')), 4000);
    const fail = (msg: string) => { if (fromSuggestion) { state.goalProvError = msg; state.goalError = ''; } else state.goalError = msg; if (!document.getElementById('g-details')) { state.pageNotice = `${c.name}: ${msg}`; state.pageNoticeKind = 'error'; } };
    const savedAway = () => { if (!document.getElementById('g-details') && !document.getElementById('g-provisional')) { state.pageNotice = `${c.name}: ${t('goalSaved')}`; state.pageNoticeKind = 'info'; } };
    try { vm = await api('/api/goal', body); savedAway(); state.goalError = ''; state.goalProvError = ''; state.goalDraft = null; state.goalJustSaved = c.clientId; goalSaving = false; render(); (document.getElementById('goal-saved') as HTMLElement | null)?.focus(); }
    catch (e) {
      // like a decision: read back what is stored and say exactly that
      const b = body as { clientId: string; kind: string; target: number; monthlyBudget: number; status: string };
      try { vm = await api('/api/vm', undefined, 5000); const cl = vm.clients.find((x) => x.clientId === b.clientId);
        if (cl && cl.goalKind === b.kind && cl.goalTarget === b.target && cl.monthPlan === b.monthlyBudget && cl.goalStatus === b.status) { savedAway(); state.goalError = ''; state.goalDraft = null; state.goalJustSaved = c.clientId; goalSaving = false; render(); (document.getElementById('goal-saved') as HTMLElement | null)?.focus(); return; }
        fail(t(e instanceof NoAnswer ? 'unsureSaved' : 'goalNotSaved')); }
      catch (e2) { fail(t(e2 instanceof KeyMissing || e instanceof KeyMissing ? 'keyMissing' : e instanceof NoAnswer ? 'unsureSaved' : 'saveError')); }
      goalSaving = false; render(); if (fromSuggestion) document.getElementById('g-provisional')?.setAttribute('aria-describedby', 'g-prov-error'); (document.getElementById(fromSuggestion ? 'g-provisional' : state.goalDraft?.field === 'budget' ? 'g-budget' : state.goalDraft?.field === 'target' ? 'g-target' : 'g-error') as HTMLElement | null)?.focus(); }
    finally { clearTimeout(slowG); goalSaving = false; goalPressed = ''; }
  };
  const draft = state.goalDraft?.clientId === c.clientId ? state.goalDraft : null;
  const kindNow = draft?.kind ?? (hasGoal ? c.goalKind : c.vertical === 'ecommerce' ? 'roas' : 'cpa');
  const shown = (v: number) => (v > 0 ? (state.lang === 'bg' ? String(v).replace('.', ',') : String(v)) : '');
  const keep = () => { state.goalDraft = { clientId: c.clientId, kind: kind.value, target: target.value, budget: budget.value, field: state.goalDraft?.field ?? '' }; };
  const kind = h('select', { id: 'g-kind', change: () => { keep(); render(); (document.getElementById('g-kind') as HTMLElement | null)?.focus(); } }, ...(['cpa', 'roas'] as const).map((k) => h('option', { value: k, selected: kindNow === k }, t(k === 'cpa' ? 'kindCpa' : 'kindRoas')))) as HTMLSelectElement;
  const bad = (field: string) => !!state.goalError && draft?.field === field;
  const num = (id: string, v: string, field: string) => h('input', { id, type: 'text', inputmode: 'decimal', autocomplete: 'off', value: v, input: keep, 'aria-invalid': String(bad(field)), ...(bad(field) ? { 'aria-describedby': 'g-error' } : {}) }) as HTMLInputElement;
  const target = num('g-target', draft?.target ?? shown(c.goalTarget), 'target'), budget = num('g-budget', draft?.budget ?? shown(c.monthPlan), 'budget');
  const parse = (x: string) => { const v = x.trim().replace(/\s/g, '').replace(',', '.'); return /^\d{1,7}(\.\d{1,2})?$/.test(v) ? Number(v) : NaN; };
  const form = h('form', { class: 'goalform', submit: (e) => { e.preventDefault(); keep(); const a = parse(target.value), b = parse(budget.value);
    const okA = a > 0 && a <= 1e5, okB = b > 0 && b <= 1e7;
    if (!okA || !okB) { state.goalDraft!.field = !okA ? 'target' : 'budget'; state.goalError = t(!okA ? 'goalBadTarget' : 'goalBadBudget'); render(); (document.getElementById(state.goalDraft!.field === 'target' ? 'g-target' : 'g-budget') as HTMLElement | null)?.focus(); return; }
    state.goalDraft!.field = ''; void send({ clientId: c.clientId, kind: kind.value, target: a, monthlyBudget: b, status: 'confirmed' }); } },
    h('label', { for: 'g-kind' }, t('goalKindLabel')), kind, h('label', { for: 'g-target' }, t(kindNow === 'cpa' ? 'goalTargetCpa' : 'goalTargetRoas')), target, h('label', { for: 'g-budget' }, t('goalBudgetLabel')), budget,
    state.goalError ? errP(state.goalError, { id: 'g-error', tabindex: '-1' }, false) : null,
    h('button', { type: 'submit', class: 'btn', id: 'g-save' }, t('saveGoal')));
  const sug = pl.suggestion, last = pl.history[pl.history.length - 1];
  const ev = [...f.evidence, ...(sug ? sug.evidence : [])].map((e) => evidenceRow(e, state.lang));
  return h('div', {},
    part(t('planTitle'),
      h('p', {}, t('planSpend', { a: Fm.money(f.spendSoFar), mid: Fm.money(f.spend.mid), low: Fm.money(f.spend.low), high: Fm.money(f.spend.high) }), f.plan !== null ? ' ' + t('planAgreed', { p: Fm.money(f.plan) }) : ''),
      // while counting is broken a results forecast would be read from missing data: say so instead
      h('p', {}, W.many[0]!.toUpperCase() + W.many.slice(1), ': ', brokenFor(c.clientId) === 'broken' ? t('planResultsBroken') : rich(t('planResults', { n: Fm.int(f.resultsSoFar), l: Fm.int(f.results.low), h: Fm.int(f.results.high) }))),
      f.perDayToEndOnPlan !== null && f.perDayToEndOnPlan > 0 && brokenFor(c.clientId) !== 'broken' ? h('p', {}, t('planPace', { x: Fm.moneyExact(f.perDayToEndOnPlan), d: f.daysLeft, y: Fm.moneyExact(f.perDayNow) })) : null,
      h('details', { class: 'more' }, h('summary', {}, t('planHow')), h('table', { class: 'data' }, h('thead', {}, h('tr', {}, h('th', {}, t('evMetric')), h('th', { class: 'num' }, t('evValue')), h('th', {}, t('evPeriod')), h('th', {}, t('evHow')))),
        h('tbody', {}, ...ev.map((r) => h('tr', {}, h('td', {}, r.metric), h('td', { class: 'num' }, r.value), h('td', {}, r.period), h('td', { class: 'mono' }, r.how))))))),
    part(t('goalTitle'),
      hasGoal ? h('p', {}, t('goalNow', { g: goalText(c.goalKind, c.goalTarget), b: Fm.money(c.monthPlan) }), ' ', c.goalStatus === 'provisional' ? h('span', { class: 'chip warn' }, t('provisional')) : null) : h('p', {}, h('strong', {}, t('goalNone'))),
      state.goalJustSaved === c.clientId ? h('p', { class: 'banner st-approved', id: 'goal-saved', tabindex: '-1' }, t('goalSaved')) : null,
      last ? h('p', { class: 'small muted' }, t('goalHistory', { n: pl.history.length, d: Fm.date(last.date) })) : null,
      !hasGoal && sug ? (sug.goal ? h('div', {}, h('p', {}, t('goalSuggest', { g: goalText(sug.goal.kind, sug.goal.target), b: Fm.money(sug.goal.monthlyBudget) })),
        h('button', { type: 'button', class: 'btn', id: 'g-provisional', onclick: () => void send({ clientId: c.clientId, kind: sug.goal!.kind, target: sug.goal!.target, monthlyBudget: sug.goal!.monthlyBudget, status: 'provisional' }, true) }, t('useProvisional')),
          state.goalProvError ? errP(state.goalProvError, { id: 'g-prov-error' }, false) : null)
        : h('p', {}, t('goalSuggestNone', { have: Fm.int(sug.have ?? 0), need: Fm.int(sug.need ?? 0) }))) : null,
      h('details', { class: 'more', id: 'g-details', open: !!draft || !!state.goalError }, h('summary', {}, t('correctGoal')), h('p', { class: 'small muted' }, t('goalCorrectNote')), form)));
}

// ---------- followed actions ----------
function followedTable(items: Item[], withClient = true): HTMLElement {
  const order = { approved: 0, change_seen: 1, measured: 2 } as Record<string, number>;
  void order;
  // rows that need action (approved more than a week ago, change still not seen) first; then newest decision first
  const overdue = (i: Item) => (i.status === 'approved' && i.decidedOn && (Date.parse(vm.asOf) - Date.parse(i.decidedOn)) / 86400000 > 7 ? 1 : 0);
  const sorted = [...items].sort((a, b) => overdue(b) - overdue(a) || (b.decidedOn ?? '').localeCompare(a.decidedOn ?? ''));
  return h('table', { class: `data followed${withClient ? '' : ' noclient'}` }, h('thead', {}, h('tr', {}, withClient ? h('th', { scope: 'col' }, t('colClient')) : null, h('th', { scope: 'col' }, t('colItem')), h('th', { scope: 'col' }, t('colDecided')), h('th', { scope: 'col' }, t('colStatus')), h('th', { scope: 'col' }, t('colResult')))),
    h('tbody', {}, ...sorted.map((i) => {
      const o = i.outcome ? withOverAgain(i, outcomeText(i.outcome, state.lang, verticalOf(i.proposal.clientId), i.proposal.kind)) : null, c = text(i);
      return h('tr', { 'data-id': i.id }, withClient ? h('td', {}, h('a', { href: `#/clients/${encodeURIComponent(i.proposal.clientId)}` }, c.client)) : null, h('td', {}, h('a', { href: `#/item/${encodeURIComponent(i.id)}` }, c.title)),
        h('td', {}, F().dateShort(i.decidedOn ?? '')), statusCell(i),
        h('td', { class: o ? `v-${o.verdict === t('overAgainVerdict') ? 'mixed' : i.outcome!.verdict ?? i.outcome!.kind}` : '' }, o ? h('strong', {}, o.verdict) : '—',
          o && i.outcome!.kind === 'effect' ? h('span', { class: 'small' }, ' ', i.outcome!.verdict === 'inconclusive' ? t('rangeOnly', { a: F().money(Math.abs(i.outcome!.low!)), b: F().money(Math.abs(i.outcome!.high!)) }) + ' ' + (i.outcome!.final ? t('readFinal') : i.outcome!.postTo ? t('readAgainOn', { d: F().date(new Date(Date.parse(i.outcome!.postTo + 'T00:00:00Z') + 28 * 86400000).toISOString().slice(0, 10)) }) : t('readAgain')) + (i.outcome!.needWeeks ? ' ' + (i.outcome!.needWeeks > 52 ? t('needWeeksLong') : t('needWeeks', { n: i.outcome!.needWeeks })) : '') + ' ' + t('nothingForYou') : o.lines[2] ?? '') : null));
    })));
}
function statusCell(i: Item): HTMLElement {
  const waited = i.status === 'approved' && i.decidedOn ? Math.round((Date.parse(vm.asOf) - Date.parse(i.decidedOn)) / 86400000) : 0;
  // only the short status is bold; the instruction is plain text
  // a short status and a link to the item, where the full instruction is (not a long text in a narrow cell)
  if (waited > 7) return h('td', { class: 'mark' }, h('strong', {}, t('notSeenFor', { n: waited })), ' ', h('a', { href: `#/item/${encodeURIComponent(i.id)}` }, t('whatToDo')));
  return h('td', {}, t(i.status === 'measured' && i.outcome?.kind === 'effect' && !i.outcome.final ? 'status_measured_first' : 'status_' + i.status), i.status === 'change_seen' ? ` · ${t('colDue')} ${F().dateShort(i.proposal.readOn)}` : i.status === 'approved' ? '' : '');
}
function followedView(): HTMLElement {
  const cell = (n: number) => h('td', { class: 'num' }, n ? String(n) : '–');
  return h('div', {}, h('h1', { tabindex: '-1' }, t('navFollowed')), followedTable(vm.followed),
    settingsSection(),
    h('details', { class: 'more' }, h('summary', {}, t('trackTitle')),
    h('table', { class: 'data' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, t('colItem')), ...['trProposed', 'status_open', 'trApproved', 'trRefused', 'trRestored', 'trConfirmed', 'trInconclusive', 'trContradicted'].map((k) => h('th', { class: 'num', scope: 'col' }, t(k))))),
      h('tbody', {}, ...vm.trackRecord.map((r) => h('tr', {}, h('th', { scope: 'row' }, kindName(r.kind, state.lang)), ...[r.proposed, r.waiting, r.approved, r.refused, r.restored, r.confirmed, r.inconclusive, r.contradicted].map(cell)))))));
}
function itemView(id: string): HTMLElement {
  const it = [...vm.today, ...vm.followed, ...vm.decided].find((i) => i.id === id);
  const back = itemFrom.startsWith('clients/') ? { href: `#/${itemFrom}`, label: vm.names[decodeURIComponent(itemFrom.slice(8))] ?? t('navClients') } : itemFrom === 'today' ? { href: '#/today', label: t('navToday') } : { href: '#/followed', label: t('navFollowed') };
  return h('div', { class: 'single' }, h('p', {}, h('a', { href: back.href }, '← ', back.label)), it ? fullCard(it, 'h1') : h('p', {}, '—'));
}

// ---------- shell ----------
const KEYS: [string, string][] = [['J K', 'prev'], ['A', 'approve'], ['L', 'defer'], ['N', 'refuse'], ['Esc', 'close'], ['U', 'undo'], ['E', 'evidence'], ['1 2 3', 'navToday']];
function shell(content: HTMLElement): HTMLElement {
  const r = route();
  const tab = (view: string, label: string) => h('a', { href: `#/${view}`, class: 'tab', 'aria-current': r.view === view || (r.view === 'item' && itemFrom.split('/')[0] === view) ? 'page' : 'false' }, label);
  const n = openItems().length;
  return h('div', { class: 'app' },
    h('a', { href: '#main', class: 'skip', onclick: (e) => { e.preventDefault(); (document.querySelector('main h1') as HTMLElement | null)?.focus(); } }, t('skipToContent')),
    state.pageNotice ? h('div', { class: `banner pagenotice ${state.pageNoticeKind === 'error' ? 'st-refused' : 'st-approved'}`, ...(noticeShown.has(state.pageNotice) ? {} : (noticeShown.add(state.pageNotice), { role: state.pageNoticeKind === 'error' ? 'alert' : 'status' })) }, h('p', {}, state.pageNotice), h('button', { type: 'button', class: 'btn', onclick: () => { noticeShown.delete(state.pageNotice); state.pageNotice = ''; render(); } }, t('dismiss'))) : null,
    h('header', { class: 'bar' }, h('strong', { class: 'brand' }, t('appName')),
      h('nav', { 'aria-label': t('sections') }, tab('today', n ? `${t('navToday')} (${n})` : t('navToday')), tab('clients', t('navClients')), tab('followed', t('navFollowed'))),
      h('span', { class: 'spacer' }),
      vm.practice ? h('span', { class: 'chip warn', title: t('syntheticBanner') }, t('practice')) : null,
      h('button', { type: 'button', class: 'btn ghost', id: 'keysbtn', 'aria-expanded': String(state.keysOpen), 'aria-label': `${t('keysShort')} — ${t('shortcuts')}`, onclick: () => { state.keysOpen = !state.keysOpen; render(); if (state.keysOpen) (document.getElementById('keystoggle') as HTMLElement | null)?.focus(); } }, t('keysShort')),
      h('button', { type: 'button', class: 'btn ghost', id: 'langbtn', lang: state.lang === 'bg' ? 'en' : 'bg', onclick: () => { state.lang = state.lang === 'bg' ? 'en' : 'bg'; persist(); render(); } }, t('lang')),
      h('button', { type: 'button', class: 'btn ghost', id: 'themebtn', onclick: () => { const dark = state.theme === 'dark' || (state.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); state.theme = dark ? 'light' : 'dark'; persist(); render(); } }, t(state.theme === 'dark' || (state.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches) ? 'themeToLight' : 'theme'))), // the label names the theme it switches to
    state.keysOpen ? h('div', { class: 'keys', role: 'note' }, h('strong', {}, t('shortcuts')), ' ', h('span', {}, t(state.keys ? 'keysOn' : 'keysOff')), ' ', h('button', { type: 'button', class: 'btn', id: 'keystoggle', 'aria-pressed': String(state.keys), onclick: () => { state.keys = !state.keys; persist(); render(); } }, t(state.keys ? 'keysSwitchOff' : 'keysSwitchOn')), h('p', { class: 'small' }, t('approveHelp')), h('ul', {}, ...KEYS.map(([k, a]) => h('li', {}, h('kbd', {}, k), ' ', a === 'prev' ? `${t('prev')} / ${t('next')} ${t('arrowsInList')}` : a === 'evidence' ? t('evidence') : a === 'navToday' ? `${t('navToday')} · ${t('navClients')} · ${t('navFollowed')}` : t(a))))) : null,
    h('main', { id: 'main' }, content));
}

let lastRoute: string | null = null;
// the scroll margin follows the decision bar's real height, so focus never hides under it when reasons or an error open
const barObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver((es) => { for (const e of es) document.documentElement.style.setProperty(e.target.classList.contains('bar') ? '--toph' : '--barh', `${Math.ceil(e.target.getBoundingClientRect().height)}px`); });
function watchBar(): void { if (!barObserver) return; barObserver.disconnect(); const bar = document.querySelector('.card .actions'); if (bar) barObserver.observe(bar); const top = document.querySelector('.bar'); if (top) barObserver.observe(top); }
function render() {
  const r = route();
  document.documentElement.lang = state.lang;
  if (state.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = state.theme;
  document.title = `${t('appName')} — ${t(r.view === 'clients' ? 'navClients' : r.view === 'followed' || r.view === 'item' ? 'navFollowed' : 'navToday')}`;
  const content = r.view === 'clients' ? (r.id ? clientDetail(r.id) : h('div', {}, h('h1', { tabindex: '-1' }, t('navClients')), clientsTable()))
    : r.view === 'followed' ? followedView() : r.view === 'item' ? itemView(r.id) : today(r.id);
  const active = document.activeElement as HTMLElement | null, act = active?.dataset?.act, inItem = active?.closest?.('[data-id]')?.getAttribute('data-id'), activeId = active?.id;
  const pane = document.querySelector('.cardbody'), paneY = pane?.scrollTop ?? 0, paneFor = pane?.parentElement?.getAttribute('data-id'), y = window.scrollY;
  document.getElementById('root')!.replaceChildren(shell(content));
  watchBar();
  document.querySelectorAll('table.data').forEach((tb) => { if (tb.parentElement?.classList.contains('tablewrap')) return; const w = h('div', { class: 'tablewrap' }); tb.replaceWith(w); w.append(tb);
    if (w.scrollWidth > w.clientWidth + 2) { w.tabIndex = 0; w.setAttribute('role', 'region'); w.setAttribute('aria-label', t('tableScroll')); } });
  if (goalSaving) { if (resetPending) lockReset(); else lockGoal(); }
  if (deciding) { const pr = document.querySelector(decidingReason ? `[data-id="${CSS.escape(deciding)}"] [data-reason="${CSS.escape(decidingReason)}"]` : `[data-id="${CSS.escape(deciding)}"] [data-act="${decidingType}"]`); document.querySelectorAll('.actions button, [data-act]').forEach((b) => { if (b !== pr) (b as HTMLButtonElement).disabled = true; }); if (pr) { pr.textContent = t('saving'); pr.setAttribute('data-pressed', ''); pr.setAttribute('aria-disabled', 'true'); } }
  const key = `${r.view}/${r.id}`, moved = lastRoute !== null && key !== lastRoute, viewChanged = lastRoute !== null && key.split('/')[0] !== lastRoute.split('/')[0]; lastRoute = key;
  if (moved) {
    const card = r.view === 'today' && !viewChanged ? document.querySelector('.pane .card') as HTMLElement | null : null;
    if (card) { card.scrollIntoView({ block: 'start' }); const sel = document.querySelector('.mini.sel') as HTMLElement | null; if (state.focusList && sel) sel.focus({ preventScroll: true }); else (card.querySelector('.headline') as HTMLElement | null)?.focus({ preventScroll: true }); sel?.scrollIntoView({ block: 'nearest' }); state.focusList = false; }
    else { window.scrollTo(0, 0); (document.querySelector('main h1') as HTMLElement | null)?.focus({ preventScroll: true }); }
    return;
  }
  window.scrollTo(0, y);
  const pane2 = document.querySelector('.cardbody'); if (pane2 && pane2.parentElement?.getAttribute('data-id') === paneFor) pane2.scrollTop = paneY;
  if (act && inItem) (document.querySelector(`[data-id="${CSS.escape(inItem)}"] [data-act="${CSS.escape(act)}"]`) as HTMLElement | null)?.focus();
  else if (activeId) document.getElementById(activeId)?.focus();
}

// ---------- keyboard: every action reachable without a mouse; physical keys, so a Cyrillic layout works too ----------
document.addEventListener('keydown', (e) => {
  const tag = (e.target as HTMLElement).tagName;
  const el = e.target as HTMLElement;
  if (!vm || e.metaKey || e.ctrlKey || e.altKey || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (e.code === 'Escape' && deciding) return;
  if (e.code === 'Escape') { document.querySelectorAll('.term').forEach((x) => { x.classList.remove('open'); x.classList.add('dismissed'); }); const open = document.querySelector('.reasons:not([hidden])') as HTMLElement | null; if (open) { open.hidden = true; state.reasonsFor = ''; const b = open.parentElement?.querySelector('[data-act="refuse"]') as HTMLElement | null; b?.setAttribute('aria-expanded', 'false'); b?.focus(); return; } if (state.keysOpen) { state.keysOpen = false; render(); (document.getElementById('keysbtn') as HTMLElement | null)?.focus(); } return; }
  if ((!state.keys && !e.code.startsWith('Arrow')) || e.shiftKey || el.closest?.('.bar, .keys, form')) return; // single keys can be switched off, and never fire from the top bar or a form
  if (e.code === 'Digit1') return go('today'); if (e.code === 'Digit2') return go('clients'); if (e.code === 'Digit3') return go('followed');
  const r = route(); if (r.view !== 'today') return;
  const list = vm.today, cur = list.find((i) => i.id === currentId(r.id)), idx = cur ? list.indexOf(cur) : -1;
  switch (e.code) {
    case 'ArrowDown': if (el.closest?.('[data-act="next"]')) { const cur = list[idx]; const nx = cur ? nextOpen(cur) : null; if (nx) { state.focusList = true; go('today', nx.id); e.preventDefault(); } break; } // from "Next decision" the arrow goes where the button goes
      if (!el.closest?.('.list')) break; state.focusList = true; // outside the list (and the decision buttons, where focus lands after a decision) the arrows scroll the page
    // falls through
    case 'KeyJ': if (idx < list.length - 1) { go('today', list[idx + 1]!.id); e.preventDefault(); } break;
    case 'ArrowUp': if (!el.closest?.('.list')) break; state.focusList = true;
    // falls through
    case 'KeyK': if (idx > 0) { go('today', list[idx - 1]!.id); e.preventDefault(); } break;
    case 'KeyA': if (cur?.status === 'open') void decide(cur, 'approve'); break;
    case 'KeyL': if (cur?.status === 'open') void decide(cur, 'defer'); break;
    case 'KeyN': if (cur?.status === 'open') (document.querySelector(`[data-id="${CSS.escape(cur.id)}"] [data-act="refuse"]`) as HTMLElement | null)?.click(); break;
    case 'KeyU': if (cur && ['approved', 'refused', 'deferred'].includes(cur.status as Status)) void decide(cur, 'undo'); break;
    case 'KeyE': if (cur) { state.evidence.set(cur.id, state.evidence.get(cur.id) ? 0 : 1); render(); } break;
  }
});

function load() {
  api('/api/vm').then((v) => { vm = v; initialId = (vm.today.find((i) => i.status === 'open') ?? vm.today[0])?.id ?? ''; render(); },
    (e) => { document.documentElement.lang = state.lang; document.title = t('appName'); document.getElementById('root')!.replaceChildren(h('div', { class: 'banner st-refused', role: 'alert' }, h('p', {}, t(e instanceof KeyMissing ? 'keyMissing' : 'loadFailed')), h('button', { type: 'button', class: 'btn', onclick: load }, t('retry')))); });
}
load();
