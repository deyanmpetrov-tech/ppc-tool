import { describe, it, expect } from 'vitest';
import { World } from '../src/sim/world';
import { Desk } from '../src/app/service';
import { learn } from '../src/engine/learn';
import { defaultParams, PARAM_DEFS, setParam, type ParamName } from '../src/engine/params';
import type { LogEvent } from '../src/engine/desk';
import type { Proposal } from '../src/engine/types';
import { buildContext } from '../src/engine/context';
import { clientReport } from '../src/engine/report';
import { reportText } from '../src/ui/report';

const SEED = Number(process.env.SEED ?? 1);
const prop = (id: string, kind: string): Proposal => ({ id, kind, cls: kind === 'budget_overpace' ? 'broken' : 'opportunity', clientId: 'c01', campaignId: 'c01-k1', term: kind === 'wasted_search_term' ? id : null, facts: {}, evidence: [], strength: 'strong', pValue: 0.001,
  action: { type: 'set_budget', campaignId: 'c01-k1', dailyBudget: 5 }, value: { low: 10, mid: 50, high: 90 }, valueReasonKey: null, effortMin: 5, readOn: '2026-09-20', method: 'pre_post_with_control', restartsLearning: false, gateOk: true }) as unknown as Proposal;
const refusals = (n: number, kind: string, reason: string, date = '2026-09-10'): LogEvent[] => Array.from({ length: n }, (_, i) => [{ type: 'shown', id: `${kind}:${i}`, date, proposal: prop(`${kind}:${i}`, kind) }, { type: 'refuse', id: `${kind}:${i}`, date, reason }] as LogEvent[]).flat();

describe('bounded learning', () => {
  it('tightens one setting by one step after repeated refusals, and only then', () => {
    const p = defaultParams();
    expect(learn(refusals(2, 'wasted_search_term', 'evidence_not_convincing'), p, '2026-09-15')).toEqual([]);
    expect(learn(refusals(3, 'wasted_search_term', 'evidence_not_convincing'), p, '2026-09-15')).toEqual([{ name: 'termMaxP', to: 0.001, ruleKey: 'refused_as_unconvincing_terms', count: 3 }]);
    expect(learn(refusals(3, 'campaign_over_target', 'evidence_not_convincing'), p, '2026-09-15')[0]).toMatchObject({ name: 'maxP', to: 0.005 });
    expect(learn(refusals(3, 'budget_overpace', 'client_approved_budget'), p, '2026-09-15')[0]).toMatchObject({ name: 'spendJumpZ', to: 3.5 });
    expect(learn(refusals(3, 'wasted_search_term', 'client_asked_not_to'), p, '2026-09-15')).toEqual([]); // other reasons teach nothing about evidence
    expect(learn(refusals(3, 'wasted_search_term', 'evidence_not_convincing', '2026-06-01'), p, '2026-09-15')).toEqual([]); // old refusals have expired
  });
  it('every lesson is inside the written bounds, only tightens safeguards, and passes setParam as "learning"', () => {
    let p = defaultParams(); const log: LogEvent[] = [...refusals(9, 'wasted_search_term', 'evidence_not_convincing'), ...refusals(9, 'campaign_over_target', 'evidence_not_convincing'), ...refusals(9, 'budget_overpace', 'client_approved_budget')];
    for (let round = 0; round < 40; round++) { // far more rounds than any real year: the settings must stop at their bounds
      const date = `2027-${String(1 + (round % 12)).padStart(2, '0')}-01`, ls = learn(log.map((e) => ({ ...e, date })), p, date);
      for (const l of ls) { const d = PARAM_DEFS[l.name]; expect(l.to).toBeGreaterThanOrEqual(d.min); expect(l.to).toBeLessThanOrEqual(d.max); expect(d.learnable).toBe(true); p = setParam(p, l.name, l.to, 'learning'); }
    }
    expect(p.termMaxP).toBe(PARAM_DEFS.termMaxP.min); expect(p.maxP).toBe(PARAM_DEFS.maxP.min); expect(p.spendJumpZ).toBe(PARAM_DEFS.spendJumpZ.max);
    for (const k of Object.keys(PARAM_DEFS) as ParamName[]) if (!['termMaxP', 'maxP', 'spendJumpZ'].includes(k)) expect(p[k]).toBe(PARAM_DEFS[k].value);
  });
  it('in the desk: a lesson is applied once, logged, shown, survives a restart, and a person can put the setting back', () => {
    const w = new World({ seed: SEED, accounts: 4, quietShare: 1 }); w.run(100);
    const events: LogEvent[] = [], asOf = w.snapshot().asOf, seedLog = refusals(3, 'wasted_search_term', 'evidence_not_convincing', asOf);
    const desk = new Desk(w.goals(), (e) => events.push(e), seedLog); let vm = desk.morning(w.snapshot());
    expect(desk.params.termMaxP).toBe(0.001);
    const learned = events.filter((e) => e.type === 'param_changed'); expect(learned).toEqual([{ type: 'param_changed', id: 'termMaxP', date: asOf, from: 0.002, to: 0.001, by: 'learning', rule: 'refused_as_unconvincing_terms' }]);
    expect(vm.paramHistory).toHaveLength(1); expect(vm.paramHistory[0]).toMatchObject({ name: 'termMaxP', by: 'learning', ruleKey: 'refused_as_unconvincing_terms' });
    vm = desk.morning(w.snapshot()); expect(events.filter((e) => e.type === 'param_changed')).toHaveLength(1); // not again the same month
    const again = new Desk(w.goals(), () => {}, [...seedLog, ...events]); again.morning(w.snapshot()); expect(again.params.termMaxP).toBe(0.001); expect(again.quarantined).toBe(0);
    desk.resetParam('termMaxP'); expect(desk.params.termMaxP).toBe(0.002); expect(events.at(-1)).toMatchObject({ type: 'param_changed', by: 'human', to: 0.002 });
    expect(() => desk.resetParam('nonsense')).toThrow();
  });
});

describe('client report draft', () => {
  const w = new World({ seed: SEED, accounts: 6, quietShare: 1 }); w.run(142); // asOf 2026-10-21: September is complete and its late results have arrived; August is in the data
  const snap = w.snapshot(), goals = w.goals(), ctx = buildContext(snap, goals, defaultParams());
  it('every figure equals a sum over the fetched rows for the last full month, and the comparison never claims more than chance allows', () => {
    for (const c of snap.clients) {
      const r = clientReport(ctx, c.id, goals.find((g) => g.clientId === c.id), []);
      expect([r.from, r.to]).toEqual(['2026-09-01', '2026-09-30']); expect(r.previous).toMatchObject({ from: '2026-08-01', to: '2026-08-31' });
      const rows = snap.daily.filter((d) => d.clientId === c.id && d.date >= r.from && d.date <= r.to);
      expect(r.spend).toBeCloseTo(rows.reduce((s, d) => s + d.cost, 0), 1); expect(r.results).toBeCloseTo(rows.reduce((s, d) => s + d.conversions, 0), 1);
      expect(['yes', 'no', 'unclear', 'no_results']).toContain(r.meetsGoal); expect(['better', 'worse', 'same']).toContain(r.change);
      if (r.achieved && r.achieved.high !== null) { expect(r.achieved.low).toBeLessThanOrEqual(r.achieved.mid); expect(r.achieved.mid).toBeLessThanOrEqual(r.achieved.high); }
    }
    // quiet synthetic accounts do not really change month to month: almost all comparisons must say "same"
    const same = snap.clients.filter((c) => clientReport(ctx, c.id, goals.find((g) => g.clientId === c.id), []).change === 'same').length;
    expect(same).toBeGreaterThanOrEqual(snap.clients.length - 2);
  });
  it('no comparison with the month before is made while late results are still arriving', () => {
    const w2 = new World({ seed: SEED, accounts: 3, quietShare: 1 }); w2.run(124); // asOf 2026-10-03
    const s2 = w2.snapshot(), c2 = buildContext(s2, w2.goals(), defaultParams());
    for (const c of s2.clients) { const r = clientReport(c2, c.id, w2.goals().find((g) => g.clientId === c.id), []); expect(r.lateResults).toBe(true); expect(r.change).toBe('unknown'); }
  });
  it('the text is assembled from those figures in both languages, labelled a draft, and carries no number of its own', () => {
    const c = snap.clients[0]!, r = clientReport(ctx, c.id, goals.find((g) => g.clientId === c.id), []);
    for (const lang of ['en', 'bg'] as const) {
      const t = reportText(r, c.name, c.vertical, {}, lang); expect(t.note).toMatch(lang === 'en' ? /Draft/ : /Чернова/); expect(t.paragraphs.length).toBeGreaterThanOrEqual(3);
      const body = t.paragraphs.join(' ');
      expect(body).toContain(lang === 'en' ? Math.round(r.spend).toLocaleString('en-GB') : Math.round(r.spend).toLocaleString('bg-BG').replace(/ /g, ' ').slice(0, 1));
      expect(body).not.toMatch(/undefined|NaN|null|\{[a-z]+\}/);
    }
    const none = clientReport(ctx, c.id, undefined, []); expect(none.meetsGoal).toBe('no_goal'); expect(reportText(none, c.name, c.vertical, {}, 'en').paragraphs.join(' ')).toMatch(/no goal/i);
  });
});
