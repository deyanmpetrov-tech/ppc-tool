/** Builds a realistic desk state from a synthetic world with a scripted human, for prototypes and tests. */
import { World, type WorldConfig } from '../sim/world';
import { Desk, type ViewModel } from './service';

/** Practice plan: the last client with nothing planted has no goal yet, so the provisional-goal flow can be practised. */
export function demoGoals(world: World) {
  const none = [...world.clients].reverse().find((c) => !world.cases.some((k) => k.clientId === c.client.id))?.client.id;
  return world.goals().filter((g) => g.clientId !== none);
}

export function demoState(cfg: Partial<WorldConfig> = {}, days = 150, awayDays = 6, persist: ConstructorParameters<typeof Desk>[1] = () => {}, prepare: (w: World) => void = () => {}): { vm: ViewModel; desk: Desk; world: World } {
  const world = new World({ seed: 11, ...cfg }); prepare(world); world.run(70);
  const desk = new Desk(demoGoals(world), persist);
  let vm!: ViewModel, n = 0;
  for (let d = 70; d <= days; d++) {
    vm = desk.morning(world.snapshot(d));
    if (d === days) break;
    if (d < days - awayDays) for (const it of vm.today) {
      if (it.status !== 'open') continue;
      // for a varied demo day, the scripted human has not got round to some clients' opportunities
      if (it.proposal.cls === 'opportunity' && /[13579]$/.test(it.proposal.clientId)) continue;
      n++;
      if (n % 7 === 3) desk.decide({ type: 'refuse', id: it.id, reason: 'client_asked_not_to' });
      else if (n % 9 === 5) desk.decide({ type: 'defer', id: it.id });
      else { desk.decide({ type: 'approve', id: it.id }); if (n % 5 !== 4) world.apply(it.proposal.action); } // sometimes the human forgets to make the change
    }
    world.step();
  }
  return { vm, desk, world };
}
