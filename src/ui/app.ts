/**
 * Interface. Five layouts over the same components, data and texts (prototype stage).
 * All external text goes through text nodes, never through markup strings, so names and search terms
 * are displayed, never interpreted.
 */
import type { ViewModel } from '../app/service';
import type { Item, Status } from '../engine/desk';
import { cardText, evidenceRow, formatters, GLOSSARY, kindName, outcomeText, REFUSE_REASONS, refusalText, resultWords, ui, type Lang } from './text';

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

// ---------- state ----------
interface Decision { type: 'approve' | 'refuse' | 'defer'; reason?: string; at: string }
const LS = 'desk.v1';
const saved = (() => { try { return JSON.parse(localStorage.getItem(LS) ?? '{}'); } catch { return {}; } })();
const params = new URLSearchParams(location.search);
const state = {
  lang: (params.get('lang') ?? saved.lang ?? 'bg') as Lang,
  theme: (params.get('theme') ?? saved.theme ?? 'auto') as 'auto' | 'light' | 'dark',
  decisions: (params.has('fresh') ? {} : saved.decisions ?? {}) as Record<string, Decision>,
  evidence: {} as Record<string, number>,
};
function persist() { try { localStorage.setItem(LS, JSON.stringify({ lang: state.lang, theme: state.theme, decisions: state.decisions })); } catch { /* private mode */ } }
declare global { interface Window { DATA: Record<string, ViewModel>; deskLog: { t: number; action: string; id?: string }[] } }
const vm: ViewModel = window.DATA[params.get('data') ?? 'main'] ?? window.DATA.main!;
const layout = document.body.dataset.ui ?? 'a';
window.deskLog = [];
const t = (k: string, v: Record<string, string | number> = {}) => ui(k, state.lang, v);
const F = () => formatters(state.lang);
const verticalOf = (clientId: string) => vm.clients.find((c) => c.clientId === clientId)?.vertical ?? 'leadgen';
const statusOf = (it: Item): Status => { const d = state.decisions[it.id]; return it.status === 'open' && d ? (d.type === 'approve' ? 'approved' : d.type === 'refuse' ? 'refused' : 'deferred') : it.status; };
const openItems = () => vm.today.filter((i) => statusOf(i) === 'open');
/** The selected item is stable: deciding never moves the selection; the person moves on when ready. */
const initialId = (vm.today.find((i) => statusOf(i) === 'open') ?? vm.today[0])?.id ?? '';
const currentId = (sel: string) => (vm.today.some((i) => i.id === sel) ? sel : initialId);

function decide(it: Item, type: 'approve' | 'refuse' | 'defer' | 'undo', reason?: string) {
  if (type === 'undo') delete state.decisions[it.id]; else state.decisions[it.id] = { type, reason, at: vm.asOf };
  window.deskLog.push({ t: Date.now(), action: type, id: it.id });
  persist(); render();
  announce(type === 'undo' ? t('undo') : type === 'approve' ? t('status_approved') : type === 'refuse' ? t('status_refused') : t('status_deferred'));
}
function announce(msg: string) { const live = document.getElementById('live'); if (live) live.textContent = msg; }

// ---------- routing: every view and item has a link; reload and back keep state ----------
function route(): { view: string; id: string } { const [, view = 'today', ...rest] = location.hash.split('/'); return { view: view || 'today', id: decodeURIComponent(rest.join('/')) }; }
function go(view: string, id = '') { location.hash = `#/${view}${id ? '/' + encodeURIComponent(id) : ''}`; }
window.addEventListener('hashchange', () => render());

// ---------- glossary: a term is never shown without its meaning one hover, focus or click away ----------
function termChip(key: string): HTMLElement {
  const g = GLOSSARY[key]!; const id = `g-${key}-${Math.random().toString(36).slice(2, 7)}`;
  const tip = h('span', { class: 'tip', role: 'tooltip', id }, g.meaning[state.lang], g.good ? ' ' + g.good[state.lang] : '');
  return h('span', { class: 'term' }, h('button', { class: 'termbtn', type: 'button', 'aria-describedby': id, onclick: (e) => { (e.currentTarget as HTMLElement).parentElement!.classList.toggle('open'); } }, g.term[state.lang]), tip);
}
/** Wrap glossary words found in a sentence. */
function rich(text: string): DocumentFragment {
  const frag = document.createDocumentFragment();
  const terms = Object.keys(GLOSSARY).map((k) => ({ k, w: GLOSSARY[k]!.term[state.lang] })).sort((a, b) => b.w.length - a.w.length);
  let rest = text;
  outer: while (rest.length) {
    let best: { i: number; k: string; w: string } | null = null;
    const low = rest.toLowerCase();
    for (const { k, w } of terms) { const i = low.indexOf(w.toLowerCase()); if (i >= 0 && (!best || i < best.i)) best = { i, k, w }; }
    if (!best) break outer;
    frag.append(rest.slice(0, best.i)); frag.append(termChip(best.k));
    rest = rest.slice(best.i + best.w.length);
    // keep a plural ending attached as plain text
  }
  frag.append(rest); return frag;
}
const p = (text: string, cls = '') => h('p', cls ? { class: cls } : {}, rich(text));

// ---------- components ----------
function badge(it: Item): HTMLElement {
  const broken = it.proposal.cls === 'broken';
  return h('span', { class: `badge ${broken ? 'broken' : 'opp'}` }, h('span', { 'aria-hidden': 'true', class: 'glyph' }, broken ? '!' : '+'), t(it.proposal.cls));
}
function worthLine(it: Item, c: ReturnType<typeof cardText>): HTMLElement {
  return h('p', { class: 'worth' }, h('strong', {}, c.worth), c.worthRange ? h('span', { class: 'muted' }, ' — ', c.worthRange, ' ', termChip('range')) : null);
}
function statusBanner(it: Item): HTMLElement | null {
  const st = statusOf(it); if (st === 'open') return null;
  const d = state.decisions[it.id];
  const reason = d?.reason ? ` — ${REFUSE_REASONS[d.reason]?.[state.lang] ?? ''}` : '';
  const local = !!d;
  return h('div', { class: `banner st-${st}`, role: 'status' }, h('strong', {}, t('status_' + st), reason),
    st === 'approved' && local ? h('span', {}, ' ', t('approveHelp')) : null,
    local ? h('button', { type: 'button', class: 'btn ghost', 'data-act': 'undo', onclick: () => decide(it, 'undo') }, t('undo')) : null);
}
function actions(it: Item, c: ReturnType<typeof cardText>): HTMLElement | null {
  if (statusOf(it) !== 'open') return null;
  const reasons = h('div', { class: 'reasons', hidden: true }, h('p', { class: 'label' }, t('refuseTitle')),
    ...c.refuseReasons.map((r, i) => h('button', { type: 'button', class: 'btn reason', 'data-reason': r, onclick: () => decide(it, 'refuse', r) }, `${i + 1}. ${REFUSE_REASONS[r]![state.lang]}`)));
  return h('div', { class: 'actions' },
    h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn primary', 'data-act': 'approve', title: t('approveHelp'), onclick: () => decide(it, 'approve') }, t('approve')),
      h('button', { type: 'button', class: 'btn', 'data-act': 'defer', onclick: () => decide(it, 'defer') }, t('defer')),
      h('button', { type: 'button', class: 'btn', 'data-act': 'refuse', 'aria-expanded': 'false', onclick: (e) => { reasons.hidden = !reasons.hidden; (e.currentTarget as HTMLElement).setAttribute('aria-expanded', String(!reasons.hidden)); if (!reasons.hidden) (reasons.querySelector('button') as HTMLElement).focus(); } }, t('refuse'))),
    h('p', { class: 'muted small' }, t('approveHelp')), reasons);
}
function evidence(it: Item): HTMLElement {
  const level = state.evidence[it.id] ?? 0;
  const toggle = h('button', { type: 'button', class: 'btn ghost', 'data-act': 'evidence', 'aria-expanded': String(level > 0), onclick: () => { state.evidence[it.id] = level ? 0 : 1; render(); } }, level ? t('hideEvidence') : t('evidence'));
  if (!level) return h('div', { class: 'evidence' }, toggle);
  const rows = it.proposal.evidence.map((e) => evidenceRow(e, state.lang));
  const deep = level > 1;
  const table = h('table', { class: 'data' }, h('thead', {}, h('tr', {}, h('th', {}, t('evMetric')), h('th', { class: 'num' }, t('evValue')), h('th', {}, t('evPeriod')), deep ? h('th', {}, t('evHow')) : null, deep ? h('th', {}, t('evFrom')) : null)),
    h('tbody', {}, ...rows.map((r) => h('tr', {}, h('td', {}, r.metric), h('td', { class: 'num' }, r.value), h('td', {}, r.period), deep ? h('td', { class: 'mono' }, r.how) : null, deep ? h('td', { class: 'mono' }, r.from) : null))));
  return h('div', { class: 'evidence' }, toggle, table,
    h('button', { type: 'button', class: 'btn ghost', onclick: () => { state.evidence[it.id] = deep ? 1 : 2; render(); } }, deep ? '−' : '+', ' ', t('evHow')),
    h('p', { class: 'muted small' }, t('valueAssumption')));
}
function section(title: string, ...body: Child[]): HTMLElement { return h('section', { class: 'sec' }, h('h3', {}, title), ...body); }

function fullCard(it: Item, opts: { headingLevel?: string } = {}): HTMLElement {
  const c = cardText(it, vm.names, verticalOf(it.proposal.clientId), state.lang);
  const st = statusOf(it);
  const outcome = it.outcome ? outcomeText(it.outcome, state.lang, verticalOf(it.proposal.clientId)) : null;
  return h('article', { class: `card ${it.proposal.cls}`, 'data-id': it.id, 'aria-labelledby': `h-${it.id}` },
    h('header', {}, badge(it), h('span', { class: 'where' }, c.client, c.where ? ' · ' + c.where : '')),
    h(opts.headingLevel ?? 'h2', { id: `h-${it.id}`, class: 'headline', tabindex: '-1' }, c.headline),
    worthLine(it, c),
    statusBanner(it),
    outcome ? section(t('outcomeTitle'), h('p', {}, h('strong', {}, outcome.verdict)), ...outcome.lines.map((l) => p(l))) : null,
    st === 'approved' && !state.decisions[it.id] ? p(t('waitingChange', { d: F().date(it.decidedOn ?? '') })) : null,
    st === 'change_seen' ? p(t('measuring', { d: F().date(it.changeDate ?? ''), r: F().date(it.proposal.readOn) })) : null,
    section(t('whyTitle'), h('p', { class: 'strength' }, h('span', { class: 'chip', title: c.strengthHelp }, c.strength), ' ', h('span', { class: 'muted small' }, c.strengthHelp)), h('ul', {}, ...c.why.map((w) => h('li', {}, rich(w))))),
    section(t('sayTitle'), h('blockquote', {}, c.say)),
    section(t('doTitle'), h('p', { class: 'muted small' }, c.effort, ' · ', t('menuNote')), h('ol', { class: 'steps' }, ...c.steps.map((s) => h('li', {}, s))),
      h('h4', {}, t('afterTitle')), h('p', {}, c.after),
      h('h4', {}, t('wrongTitle')), h('ul', {}, ...c.wrong.map((w) => h('li', {}, rich(w)))),
      h('h4', {}, t('undoTitle')), h('p', {}, c.undo)),
    h('div', { class: 'three' }, section(t('changesTitle'), p(c.changes)), section(t('staysTitle'), p(c.stays)), section(t('nothingTitle'), p(c.ifNothing))),
    section(t('checkTitle'), p(c.check)),
    actions(it, c), evidence(it));
}
function miniCard(it: Item, onOpen: () => void, selected = false): HTMLElement {
  const c = cardText(it, vm.names, verticalOf(it.proposal.clientId), state.lang), st = statusOf(it);
  return h('button', { type: 'button', class: `mini ${it.proposal.cls}${selected ? ' sel' : ''}${st !== 'open' ? ' done' : ''}`, 'data-id': it.id, 'aria-current': selected ? 'true' : 'false', onclick: onOpen },
    h('span', { class: 'minihead' }, badge(it), st !== 'open' ? h('span', { class: 'chip' }, t('status_' + st)) : null),
    h('span', { class: 'minititle' }, c.headline), h('span', { class: 'muted small' }, c.worth));
}

function summary(): HTMLElement {
  const open = openItems(), broken = open.filter((i) => i.proposal.cls === 'broken').length, s = vm.sinceLast;
  const failed = vm.sources.filter((x) => !x.ok);
  return h('div', { class: 'summary' },
    h('h1', { tabindex: '-1', id: 'top' }, open.length === 0 ? (vm.today.length ? t('allDone') : t('quiet', { n: vm.clients.length })) : open.length === 1 ? t('needsYou1') : t('needsYou', { n: open.length })),
    broken ? h('p', { class: 'lead' }, t('ofWhichBroken', { n: broken })) : null,
    h('p', { class: 'muted' }, F().date(vm.asOf), ' · ', t('sinceLast', { a: s.newToday, b: s.changesSeen, c: s.resultsIn })),
    vm.held.length ? h('p', { class: 'muted' }, t('held', { n: vm.held.length, b: vm.budget.limit })) : null,
    ...failed.map((x) => h('p', { class: 'banner st-refused', role: 'alert' }, t('sourceFail', { c: vm.names[x.clientId] ?? x.clientId, s: x.source }))));
}

function clientsTable(onOpen: (id: string) => void, expanded = ''): HTMLElement {
  const Fm = F();
  const rows = vm.clients.map((c) => {
    const W = resultWords(c.vertical, state.lang);
    const goal = c.goalKind === 'cpa' ? t('goalCpa', { x: state.lang === 'bg' ? W.each : W.each, t: Fm.moneyExact(c.goalTarget) }) : t('goalRoas', { t: Fm.moneyExact(c.goalTarget) });
    const now = c.actual === null ? '—' : c.goalKind === 'cpa' ? t('nowCpa', { a: Fm.moneyExact(c.actual), x: W.one, l: Fm.moneyExact(c.actualLow ?? 0), h: c.actualHigh === null ? '∞' : Fm.moneyExact(c.actualHigh) }) : t('nowRoas', { a: Fm.moneyExact(c.actual), l: Fm.moneyExact(c.actualLow ?? 0), h: Fm.moneyExact(c.actualHigh ?? 0) });
    const open = vm.today.filter((i) => i.proposal.clientId === c.clientId && statusOf(i) === 'open').length;
    const over = c.monthPlan > 0 && c.monthProjected > c.monthPlan * 1.15;
    const tr = h('tr', { class: expanded === c.clientId ? 'sel' : '', 'data-client': c.clientId },
      h('th', { scope: 'row' }, h('button', { type: 'button', class: 'link', 'aria-expanded': String(expanded === c.clientId), onclick: () => onOpen(c.clientId) }, c.name)),
      h('td', {}, goal, c.goalStatus === 'provisional' ? h('span', { class: 'chip warn' }, t('provisional')) : null),
      h('td', {}, now),
      h('td', { class: `course c-${c.course}` }, h('span', { class: 'chip', title: t(`course_${c.course}_help`) }, h('span', { 'aria-hidden': 'true', class: 'glyph' }, c.course === 'on' ? '✓' : c.course === 'off' ? '✕' : c.course === 'at_risk' ? '~' : '?'), t('course_' + c.course))),
      h('td', { class: over ? 'mark' : '' }, t('projected', { p: Fm.money(c.monthProjected), plan: Fm.money(c.monthPlan) })),
      h('td', { class: `num ${open ? 'mark' : ''}` }, String(open)), h('td', { class: 'num' }, String(c.inProgress)));
    return tr;
  });
  return h('table', { class: 'data clients' }, h('caption', {}, t('navClients'), ' (', String(vm.clients.length), ')'),
    h('thead', {}, h('tr', {}, ...['colClient', 'colGoal', 'colNow', 'colCourse', 'colMonth', 'colOpen', 'colProgress'].map((k) => h('th', { scope: 'col' }, k === 'colNow' ? rich(t(k)) : t(k))))),
    h('tbody', {}, ...rows));
}
function clientDetail(clientId: string, inline = false): HTMLElement {
  const c = vm.clients.find((x) => x.clientId === clientId); if (!c) return h('p', {}, '—');
  const items = vm.today.filter((i) => i.proposal.clientId === clientId);
  const followed = vm.followed.filter((i) => i.proposal.clientId === clientId);
  const refs = vm.refusals.filter((r) => r.clientId === clientId);
  return h('div', { class: 'clientdetail' },
    inline ? null : h('h1', { tabindex: '-1' }, c.name),
    h('p', { class: 'muted' }, t(`course_${c.course}`), ' — ', t(`course_${c.course}_help`)),
    ...items.map((i) => fullCard(i)),
    section(t('whyNothing'), refs.length ? h('ul', {}, ...refs.map((r) => h('li', {}, rich(refusalText(r, vm.names, state.lang))))) : h('p', {}, t('noRefusals'))),
    followed.length ? section(t('navFollowed'), followedTable(followed)) : null);
}
function followedTable(items: Item[]): HTMLElement {
  return h('table', { class: 'data' }, h('thead', {}, h('tr', {}, h('th', {}, t('colClient')), h('th', {}, t('colItem')), h('th', {}, t('colStatus')), h('th', {}, t('colResult')))),
    h('tbody', {}, ...items.map((i) => {
      const o = i.outcome ? outcomeText(i.outcome, state.lang, verticalOf(i.proposal.clientId)) : null;
      return h('tr', { 'data-id': i.id }, h('td', {}, vm.names[i.proposal.clientId] ?? ''), h('td', {}, h('a', { href: `#/item/${encodeURIComponent(i.id)}` }, kindName(i.proposal.kind, state.lang)), i.proposal.campaignId ? ` — ${vm.names[i.proposal.campaignId]}` : '', i.proposal.term ? ` — "${i.proposal.term}"` : ''),
        h('td', {}, t('status_' + i.status)), h('td', { class: o ? `v-${i.outcome!.verdict ?? i.outcome!.kind}` : '' }, o ? h('strong', {}, o.verdict) : '—', o && i.outcome!.kind === 'effect' ? ` · ${o.lines[2]}` : ''));
    })));
}
function followedView(): HTMLElement {
  return h('div', {}, h('h1', { tabindex: '-1' }, t('navFollowed')), followedTable(vm.followed),
    h('h2', {}, t('trackTitle')),
    h('table', { class: 'data' }, h('thead', {}, h('tr', {}, h('th', {}, t('colItem')), ...['trProposed', 'trApproved', 'trRefused', 'trRestored', 'trConfirmed', 'trInconclusive', 'trContradicted'].map((k) => h('th', { class: 'num' }, t(k))))),
      h('tbody', {}, ...vm.trackRecord.map((r) => h('tr', {}, h('th', { scope: 'row' }, kindName(r.kind, state.lang)), ...[r.proposed, r.approved, r.refused, r.restored, r.confirmed, r.inconclusive, r.contradicted].map((n) => h('td', { class: 'num' }, String(n))))))));
}
function itemView(id: string): HTMLElement {
  const it = [...vm.today, ...vm.followed, ...vm.decided].find((i) => i.id === id);
  return h('div', {}, h('p', {}, h('a', { href: '#/today' }, '← ', t('back'))), it ? fullCard(it, { headingLevel: 'h1' }) : h('p', {}, '—'));
}

// ---------- five home layouts ----------
function homeA(sel: string): HTMLElement { // list + detail pane
  const cur = vm.today.find((i) => i.id === currentId(sel));
  return h('div', {}, summary(), vm.today.length ? h('div', { class: 'split' },
    h('nav', { class: 'list', 'aria-label': t('navToday') }, ...vm.today.map((i) => miniCard(i, () => go('today', i.id), i === cur))),
    h('div', { class: 'pane' }, cur ? fullCard(cur) : null)) : null);
}
function homeB(sel: string): HTMLElement { // one decision at a time
  const cur = vm.today.find((x) => x.id === currentId(sel));
  const i = cur ? vm.today.indexOf(cur) : 0;
  if (!cur) return summary();
  return h('div', { class: 'focus' }, summary(),
    h('div', { class: 'stepper' }, h('button', { type: 'button', class: 'btn', disabled: i === 0, 'data-act': 'prev', onclick: () => go('today', vm.today[i - 1]!.id) }, '← ', t('prev')),
      h('span', { class: 'dots', role: 'img', 'aria-label': `${i + 1} ${t('of')} ${vm.today.length}` }, ...vm.today.map((x, k) => h('span', { class: `dot ${k === i ? 'cur' : ''} ${statusOf(x) !== 'open' ? 'done' : ''}` }))),
      h('span', {}, `${i + 1} ${t('of')} ${vm.today.length}`),
      h('button', { type: 'button', class: 'btn', disabled: i === vm.today.length - 1, 'data-act': 'next', onclick: () => go('today', vm.today[i + 1]!.id) }, t('next'), ' →')),
    fullCard(cur));
}
function homeC(sel: string): HTMLElement { // clients matrix first, expand in place
  const table = clientsTable((id) => go('today', sel === id ? '' : id), sel);
  if (sel) { const row = table.querySelector(`tr[data-client="${CSS.escape(sel)}"]`); row?.after(h('tr', { class: 'expand' }, h('td', { colspan: '7' }, clientDetail(sel, true)))); }
  // clients needing a decision first
  const body = table.querySelector('tbody')!; const rows = [...body.querySelectorAll('tr[data-client]')] as HTMLElement[];
  rows.sort((a, b) => Number(b.children[5]!.textContent) - Number(a.children[5]!.textContent)).forEach((r) => { const ex = r.nextElementSibling?.classList.contains('expand') ? r.nextElementSibling : null; body.append(r); if (ex) body.append(ex); });
  return h('div', {}, summary(), table);
}
function homeD(sel: string): HTMLElement { // lifecycle board
  const col = (title: string, items: Item[]) => h('section', { class: 'col' }, h('h2', {}, title, ' (', String(items.length), ')'), ...items.slice(0, 8).map((i) => miniCard(i, () => go('today', i.id), i.id === sel)));
  const cur = [...vm.today, ...vm.followed].find((i) => i.id === sel);
  return h('div', {}, summary(), h('div', { class: 'board' },
    col(t('status_open'), vm.today.filter((i) => statusOf(i) === 'open')),
    col(t('status_approved'), [...vm.today.filter((i) => statusOf(i) === 'approved'), ...vm.followed.filter((i) => i.status === 'approved')]),
    col(t('status_change_seen'), vm.followed.filter((i) => i.status === 'change_seen')),
    col(t('status_measured'), vm.followed.filter((i) => i.status === 'measured'))),
    cur ? h('div', { class: 'drawer', role: 'dialog', 'aria-modal': 'false', 'aria-label': t('open') }, h('button', { type: 'button', class: 'btn ghost', 'data-act': 'close', onclick: () => go('today') }, '✕ ', t('close')), fullCard(cur)) : null);
}
function homeE(): HTMLElement { // one morning page, everything in reading order
  return h('div', { class: 'page' }, summary(),
    vm.today.length ? h('nav', { class: 'toc', 'aria-label': t('navToday') }, h('ol', {}, ...vm.today.map((i) => h('li', {}, h('a', { href: `#/today/${encodeURIComponent(i.id)}` }, cardText(i, vm.names, verticalOf(i.proposal.clientId), state.lang).headline), statusOf(i) !== 'open' ? h('span', { class: 'chip' }, t('status_' + statusOf(i))) : null)))) : null,
    ...vm.today.map((i) => fullCard(i)),
    h('h2', {}, t('navClients')), clientsTable((id) => go('clients', id)), h('h2', {}, t('navFollowed')), followedTable(vm.followed.slice(0, 10)));
}

// ---------- shell ----------
function shell(content: HTMLElement): HTMLElement {
  const r = route();
  const tab = (view: string, key: string, count?: number) => h('a', { href: `#/${view}`, class: 'tab', 'aria-current': r.view === view || (view === 'today' && r.view === 'item') ? 'page' : 'false' }, t(key), count !== undefined ? ` (${count})` : '');
  return h('div', { class: 'app' },
    h('a', { href: '#top', class: 'skip' }, t('navToday')),
    h('header', { class: 'bar' }, h('strong', { class: 'brand' }, t('appName')),
      h('nav', { 'aria-label': t('appName') }, tab('today', 'navToday', openItems().length), layout === 'e' ? null : tab('clients', 'navClients', vm.clients.length), layout === 'e' ? null : tab('followed', 'navFollowed', vm.followed.length)),
      h('span', { class: 'spacer' }),
      h('button', { type: 'button', class: 'btn ghost', id: 'langbtn', lang: state.lang === 'bg' ? 'en' : 'bg', onclick: () => { state.lang = state.lang === 'bg' ? 'en' : 'bg'; persist(); render(); } }, t('lang')),
      h('button', { type: 'button', class: 'btn ghost', id: 'themebtn', onclick: () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; persist(); render(); } }, t('theme'))),
    vm.generatedBy.startsWith('simulator') ? h('p', { class: 'synthetic' }, t('syntheticBanner')) : null,
    h('main', { id: 'main' }, content),
    h('footer', { class: 'muted small' }, t('keys')),
    h('div', { id: 'live', class: 'sr', 'aria-live': 'polite' }));
}

function render() {
  const r = route();
  document.documentElement.lang = state.lang;
  if (state.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = state.theme;
  document.title = `${t('appName')} — ${t(r.view === 'clients' ? 'navClients' : r.view === 'followed' ? 'navFollowed' : 'navToday')}`;
  let content: HTMLElement;
  if (r.view === 'clients') content = r.id ? h('div', {}, h('p', {}, h('a', { href: '#/clients' }, '← ', t('navClients'))), clientDetail(r.id)) : h('div', {}, h('h1', { tabindex: '-1' }, t('navClients')), clientsTable((id) => go('clients', id)));
  else if (r.view === 'followed') content = followedView();
  else if (r.view === 'item') content = itemView(r.id);
  else content = layout === 'b' ? homeB(r.id) : layout === 'c' ? homeC(r.id) : layout === 'd' ? homeD(r.id) : layout === 'e' ? homeE() : homeA(r.id);
  const y = window.scrollY, focusId = (document.activeElement as HTMLElement | null)?.dataset?.act, focusItem = (document.activeElement as HTMLElement | null)?.closest?.('[data-id]')?.getAttribute('data-id');
  document.getElementById('root')!.replaceChildren(shell(content));
  window.scrollTo(0, y);
  if (layout === 'e' && r.view === 'today' && r.id && r.id !== lastAnchor) { lastAnchor = r.id; document.querySelector(`article[data-id="${CSS.escape(r.id)}"]`)?.scrollIntoView(); }
  if (focusId && focusItem) (document.querySelector(`[data-id="${CSS.escape(focusItem)}"] [data-act="${focusId}"]`) as HTMLElement | null)?.focus();
}
let lastAnchor = '';

// ---------- keyboard: every action reachable without a mouse ----------
document.addEventListener('keydown', (e) => {
  const tag = (e.target as HTMLElement).tagName;
  if (e.metaKey || e.ctrlKey || e.altKey || tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (e.key === 'Escape') { document.querySelectorAll('.term.open').forEach((x) => x.classList.remove('open')); if (layout === 'd' && route().id) go('today'); return; }
  const r = route(); if (r.view !== 'today' && r.view !== 'item') { if (e.key === '1') go('today'); if (e.key === '2') go('clients'); if (e.key === '3') go('followed'); return; }
  const list = vm.today, curId = layout === 'c' || layout === 'd' ? r.id : currentId(r.id);
  const cur = list.find((i) => i.id === curId) ?? (layout === 'c' ? list.find((i) => i.proposal.clientId === r.id && statusOf(i) === 'open') : undefined);
  const idx = cur ? list.indexOf(cur) : -1;
  const reasonsOpen = document.querySelector('.reasons:not([hidden])');
  if (reasonsOpen && /^[1-9]$/.test(e.key)) { (reasonsOpen.querySelectorAll('button')[Number(e.key) - 1] as HTMLElement | undefined)?.click(); return; }
  switch (e.key) {
    case 'ArrowDown': case 'j': if (layout !== 'c' && idx < list.length - 1) { go('today', list[idx + 1]!.id); e.preventDefault(); } break;
    case 'ArrowUp': case 'k': if (layout !== 'c' && idx > 0) { go('today', list[idx - 1]!.id); e.preventDefault(); } break;
    case 'a': if (cur && statusOf(cur) === 'open') decide(cur, 'approve'); break;
    case 'l': if (cur && statusOf(cur) === 'open') decide(cur, 'defer'); break;
    case 'n': if (cur && statusOf(cur) === 'open') (document.querySelector(`[data-id="${CSS.escape(cur.id)}"] [data-act="refuse"]`) as HTMLElement | null)?.click(); break;
    case 'u': if (cur && state.decisions[cur.id]) decide(cur, 'undo'); break;
    case 'e': if (cur) { state.evidence[cur.id] = state.evidence[cur.id] ? 0 : 1; render(); } break;
    case '1': go('today'); break; case '2': go('clients'); break; case '3': go('followed'); break;
  }
});

render();
