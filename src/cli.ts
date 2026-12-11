import { replay } from './sim/replay';

const [cmd, ...args] = process.argv.slice(2);
const flag = (name: string, def: number) => { const i = args.indexOf('--' + name); return i >= 0 ? Number(args[i + 1]) : def; };

if (cmd === 'replay') {
  const seeds = flag('seeds', 3), days = flag('days', 180), first = flag('seed', 1), quiet = args.includes('--quiet');
  const tot = { dv: 0, rb: [0, 0], ro: [0, 0], fa: 0, qm: 0, harm: 0, shown: 0, cp: [0, 0], cm: [0, 0], dir: [0, 0], unmatched: 0, max: 0, withReason: 0, missed: 0, v: { confirmed: 0, inconclusive: 0, contradicted: 0, confirmedRight: 0, contradictedWrong: 0 } as Record<string, number> };
  for (let s = first; s < first + seeds; s++) {
    const r = replay({ world: { seed: s, quietShare: quiet ? 1 : 0.3, cvrWeeklyCv: flag('cv', 0.15), ...(args.includes('--small') ? { size: 'small' as const } : {}) }, days, warmup: 70 });
    tot.dv += r.decisionValuePerMonth; tot.rb[0]! += r.recall.broken[0]; tot.rb[1]! += r.recall.broken[1]; tot.ro[0]! += r.recall.opportunity[0]; tot.ro[1]! += r.recall.opportunity[1];
    tot.fa += r.falseAlarmsQuiet; tot.qm += r.quietAccountMonths; tot.harm += r.harmful; tot.shown += r.shown.length;
    tot.cp[0]! += r.coverageProposal[0]; tot.cp[1]! += r.coverageProposal[1]; tot.cm[0]! += r.coverageMeasured[0]; tot.cm[1]! += r.coverageMeasured[1];
    tot.dir[0]! += r.directionConfirmed[0]; tot.dir[1]! += r.directionConfirmed[1];
    for (const k of Object.keys(tot.v)) tot.v[k]! += (r.verdicts as Record<string, number>)[k]!;
    tot.unmatched += r.shown.filter((x) => !x.matched).length; tot.max = Math.max(tot.max, r.maxShownPerDay); tot.withReason += r.missedWithReason; tot.missed += r.missed.length;
    if (args.includes('--detail')) {
      const items = new Map<string, any>(); for (const e of r.log) if (e.type === 'measured') items.set(e.id, e.outcome);
      for (const x of r.shown) console.log(`  d${x.day} ${x.proposal.id.replace(/ /g, '_')} meas=${items.get(x.proposal.id)?.kind === 'effect' ? `${items.get(x.proposal.id).low}..${items.get(x.proposal.id).high}` : 'n/a'} val=${x.proposal.value ? `${x.proposal.value.low}..${x.proposal.value.high}` : 'n/a'} true=${x.trueMonthly?.toFixed(0)} ${x.matched ? 'planted' : 'UNPLANTED'}${x.quietAccount ? ' QUIET' : ''}`);
      r.missed.forEach((c, i) => console.log(`  missed ${c.kind} ${c.campaignId} ${c.size} start=${c.startDay}${c.silent ? ' silent' : ''} -> ${r.missedReasons[i]}`));
    }
    console.log(`seed ${s}: value/month €${r.decisionValuePerMonth.toFixed(0)} shown ${r.shown.length} recall broken ${r.recall.broken.join('/')} opp ${r.recall.opportunity.join('/')} quiet-alarms ${r.falseAlarmsQuiet} harmful ${r.harmful} engine ${r.engineMsPerDay.toFixed(0)}ms/day max/day ${r.maxShownPerDay}`);
  }
  const pc = (a: number[]) => a[1] ? `${(100 * a[0]! / a[1]!).toFixed(0)}% (${a[0]}/${a[1]})` : 'n/a';
  console.log(JSON.stringify({ seeds, days, decisionValuePerMonthMean: Math.round(tot.dv / seeds), recallBroken: pc(tot.rb), recallOpportunity: pc(tot.ro),
    missed: tot.missed, missedWithStatedReason: tot.withReason, proposals: tot.shown, unplanted: tot.unmatched, harmful: tot.harm,
    quietAlarms: tot.fa, quietAccountMonths: Math.round(tot.qm), alarmsPer20QuietAccountMonths: tot.qm ? +(tot.fa / tot.qm * 20).toFixed(2) : null,
    valueRangeCoversTruth: pc(tot.cp), measuredRangeCoversTruth: pc(tot.cm), measuredDirectionRight: pc(tot.dir), verdicts: tot.v, maxShownPerDay: tot.max }, null, 1));
} else {
  console.log('commands: replay [--seeds n] [--seed first] [--days n] [--quiet] [--detail]');
}
