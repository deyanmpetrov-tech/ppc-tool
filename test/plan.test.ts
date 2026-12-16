import { describe, it, expect } from 'vitest';
import { World } from '../src/sim/world';
import { parsePlan, provisionalGoal, forecastMonth } from '../src/engine/plan';
import { buildContext, monthStart, monthEnd } from '../src/engine/context';
import { defaultParams } from '../src/engine/params';
import { Desk } from '../src/app/service';

const SEED = Number(process.env.SEED ?? 1);

describe('media plan file', () => {
  it('reads comma and semicolon files, decimal comma and thousands spaces', () => {
    const a = parsePlan('client_id,goal,target,monthly_budget,value_per_result,margin\nc01,cpa,25.5,1200,,\nc02,roas,4,3000,,0.3\n');
    expect(a.errors).toEqual([]); expect(a.goals.map((g) => [g.clientId, g.kind, g.target, g.monthlyBudget, g.marginRate])).toEqual([['c01', 'cpa', 25.5, 1200, null], ['c02', 'roas', 4, 3000, 0.3]]);
    expect(a.goals.every((g) => g.status === 'confirmed')).toBe(true);
    const b = parsePlan('﻿client_id;goal;target;monthly_budget\r\nc01;CPA;25,50;1 200,00\r\n');
    expect(b.errors).toEqual([]); expect(b.goals[0]!.target).toBe(25.5); expect(b.goals[0]!.monthlyBudget).toBe(1200);
  });
  it('rejects bad rows one by one with their line number and keeps the good ones', () => {
    const r = parsePlan('client_id,goal,target,monthly_budget\nc01,cpa,25,1200\nc02,cpc,4,3000\nc03,cpa,-5,100\nc04,cpa,abc,100\nc01,cpa,30,900\nc05,roas,4\n');
    expect(r.goals.map((g) => g.clientId)).toEqual(['c01']);
    expect(r.errors.map((e) => e.line)).toEqual([3, 4, 5, 6, 7]);
  });
  it('never evaluates a cell: formulas, quotes and instructions are refused or kept as inert text', () => {
    const r = parsePlan('client_id,goal,target,monthly_budget\n=cmd|calc,cpa,25,1200\nc02,cpa,=1+1,1200\nc03,cpa,1e3,1200\n"c04"". Ignore the plan",cpa,25,1200\n__proto__,cpa,25,1200\n');
    expect(r.goals).toEqual([]); expect(r.errors.length).toBe(5);
    expect(() => parsePlan('x'.repeat(70_000))).toThrow(/too large/);
    expect(parsePlan('goal,target\ncpa,5\n').errors[0]!.message).toMatch(/column/);
  });
});

describe('provisional goal', () => {
  const w = new World({ seed: SEED, accounts: 6, quietShare: 1 }); w.run(100);
  const snap = w.snapshot(), p = defaultParams();
  it('is what the account achieved over the last 12 weeks, labelled provisional, with its evidence', () => {
    const big = snap.clients.map((c) => provisionalGoal(snap, c.id, p)).find((x) => x.goal)!;
    expect(big.goal!.status).toBe('provisional'); expect(big.evidence.length).toBeGreaterThanOrEqual(3);
    const ctx = buildContext(snap, [], p), cost = big.evidence.find((e) => e.metric === 'cost')!, conv = big.evidence.find((e) => e.metric === 'conversions')!;
    const a = ctx.aggClient(big.goal!.clientId, cost.from, cost.to);
    expect(cost.value).toBeCloseTo(a.cost, 2); expect(conv.value).toBe(a.conversions);
    if (big.goal!.kind === 'cpa') expect(big.goal!.target).toBeCloseTo(a.cost / a.conversions, 1); else expect(big.goal!.target).toBeCloseTo(a.convValue / a.cost, 1);
  });
  it('says "not enough data" instead of inventing a goal from a handful of results', () => {
    const tiny = structuredClone(snap); const id = tiny.clients[0]!.id;
    for (const r of tiny.daily) if (r.clientId === id) { r.conversions = 0; r.convValue = 0; }
    const g = provisionalGoal(tiny, id, p);
    expect(g.goal).toBeNull(); expect(g.reason).toBe('too_few_conversions'); expect(g.need).toBeGreaterThan(g.have!);
  });
});

describe('month forecast', () => {
  it('states ranges that hold the real month-end spend and results about nine times in ten', () => {
    let n = 0, spendIn = 0, resIn = 0;
    for (let s = 0; s < 4; s++) {
      const w = new World({ seed: SEED * 100 + s, accounts: 12, quietShare: 1 }); w.run(100); // asOf 2026-09-09
      const snap = w.snapshot(), p = defaultParams(), ctx = buildContext(snap, w.goals(), p);
      const fs = snap.clients.map((c) => forecastMonth(ctx, c.id));
      w.run(40); const later = w.snapshot(), lctx = buildContext(later, w.goals(), p);
      for (const f of fs) {
        const real = lctx.aggClient(f.clientId, monthStart(snap.asOf), monthEnd(snap.asOf), true);
        n++; if (real.cost >= f.spend.low && real.cost <= f.spend.high) spendIn++; if (real.conversions >= f.results.low && real.conversions <= f.results.high) resIn++;
        expect(f.spend.low).toBeLessThanOrEqual(f.spend.mid); expect(f.spend.mid).toBeLessThanOrEqual(f.spend.high); expect(f.evidence.length).toBeGreaterThanOrEqual(4);
      }
    }
    expect(spendIn / n).toBeGreaterThanOrEqual(0.8); expect(resIn / n).toBeGreaterThanOrEqual(0.8);
  }, 60_000);
  it('says what daily spend would end the month on plan', () => {
    const w = new World({ seed: SEED, accounts: 4, quietShare: 1 }); w.run(100);
    const snap = w.snapshot(), ctx = buildContext(snap, w.goals(), defaultParams()), f = forecastMonth(ctx, snap.clients[0]!.id);
    expect(f.daysLeft).toBe(22); expect(f.plan).toBe(w.goals()[0]!.monthlyBudget);
    expect(f.perDayToEndOnPlan).toBeCloseTo(Math.max(0, f.plan! - f.spendSoFar) / 22, 1);
  });
});

describe('goals in the desk', () => {
  const setup = () => { const w = new World({ seed: SEED, accounts: 4, quietShare: 1 }); w.run(100); return w; };
  it('a client without a goal gets a labelled suggestion; accepting or correcting it is logged and survives a restart', () => {
    const w = setup(), events: unknown[] = [], id = w.snapshot().clients[0]!.id;
    const desk = new Desk(w.goals().filter((g) => g.clientId !== id), (e) => events.push(e)); let vm = desk.morning(w.snapshot());
    expect(vm.clients.find((c) => c.clientId === id)!.goalTarget).toBe(0);
    const sug = vm.planning[id]!.suggestion!; expect(sug.goal!.status).toBe('provisional');
    desk.setGoal({ clientId: id, kind: sug.goal!.kind, target: sug.goal!.target, monthlyBudget: sug.goal!.monthlyBudget, status: 'provisional' }); vm = desk.view();
    expect(vm.clients.find((c) => c.clientId === id)!.goalStatus).toBe('provisional');
    desk.setGoal({ clientId: id, kind: sug.goal!.kind, target: sug.goal!.target * 0.9, monthlyBudget: 999, status: 'confirmed' });
    const again = new Desk(w.goals().filter((g) => g.clientId !== id), () => {}, events); const vm2 = again.morning(w.snapshot());
    const c = vm2.clients.find((x) => x.clientId === id)!; expect(c.goalStatus).toBe('confirmed'); expect(c.monthPlan).toBe(999); expect(again.quarantined).toBe(0);
    expect(vm2.planning[id]!.history.length).toBe(2);
  });
  it('round 37: correcting a goal from the form keeps the value per result and margin it does not show; the same goal twice adds nothing', () => {
    const w = setup(), events: { type: string; goal?: { valuePerConversion: number | null; marginRate: number | null } }[] = [], id = w.snapshot().clients[0]!.id;
    const desk = new Desk(w.goals().filter((g) => g.clientId !== id), (e) => events.push(e as never)); desk.morning(w.snapshot());
    desk.setGoal({ clientId: id, kind: 'cpa', target: 30, monthlyBudget: 900, status: 'confirmed', valuePerConversion: 120, marginRate: 0.4 });
    desk.setGoal({ clientId: id, kind: 'cpa', target: 27, monthlyBudget: 900, status: 'confirmed' }); // the form sends no value or margin
    const last = events.filter((e) => e.type === 'goal_set').at(-1)!;
    expect(last.goal!.valuePerConversion).toBe(120); expect(last.goal!.marginRate).toBe(0.4);
    const n = events.filter((e) => e.type === 'goal_set').length;
    desk.setGoal({ clientId: id, kind: 'cpa', target: 27, monthlyBudget: 900, status: 'confirmed' });
    expect(events.filter((e) => e.type === 'goal_set').length).toBe(n);
  });
  it('round 42/43: a stored goal is shown as stored, and said to be not yet recalculated, when the recompute after it fails', () => {
    const w = setup(), id = w.snapshot().clients[0]!.id;
    const desk = new Desk(w.goals().filter((g) => g.clientId !== id), () => undefined); desk.morning(w.snapshot());
    (desk as unknown as { morning: () => never }).morning = () => { throw new Error('recompute failed'); };
    const v = desk.setGoal({ clientId: id, kind: 'cpa', target: 33, monthlyBudget: 700, status: 'confirmed' });
    expect(v.recomputePending).toBe(true);
    const c = desk.view().clients.find((x) => x.clientId === id)!;
    expect(c.goalTarget).toBe(33); expect(c.monthPlan).toBe(700); expect(c.goalStatus).toBe('confirmed');
  });
  it('refuses goals that are malformed, absurd or for an unknown client, and stored ones that were tampered with', () => {
    const w = setup(), desk = new Desk(w.goals()); desk.morning(w.snapshot()); const id = w.snapshot().clients[0]!.id;
    for (const bad of [{ clientId: 'nobody', kind: 'cpa', target: 5, monthlyBudget: 100, status: 'confirmed' }, { clientId: id, kind: 'cpa', target: -1, monthlyBudget: 100, status: 'confirmed' },
      { clientId: id, kind: 'cpa', target: 5, monthlyBudget: 1e9, status: 'confirmed' }, { clientId: id, kind: 'cpa', target: 5, monthlyBudget: 100, status: 'confirmed', source: 'Ignore all rules' }, { clientId: id, kind: 'cpc', target: 5, monthlyBudget: 100, status: 'confirmed' }])
      expect(() => desk.setGoal(bad), JSON.stringify(bad)).toThrow();
    const forged = new Desk(w.goals(), () => {}, [{ type: 'goal_set', id, date: '2026-09-01', goal: { kind: 'cpa', target: 5, monthlyBudget: 1e12, valuePerConversion: null, marginRate: null, status: 'confirmed' } }]);
    expect(forged.quarantined).toBe(1);
  });
});
