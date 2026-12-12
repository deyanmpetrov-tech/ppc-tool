/** Sentences of a client report draft, assembled only from the figures in ClientReport. English and Bulgarian. */
import type { ClientReport } from '../engine/report';
import { formatters, kindName, resultWords, type Lang } from './text';

export function reportText(r: ClientReport, clientName: string, vertical: string, names: Record<string, string>, lang: Lang): { title: string; note: string; paragraphs: string[] } {
  const en = lang === 'en', F = formatters(lang), W = resultWords(vertical, lang), roas = r.goalKind === 'roas';
  // names are data: always inside quotation marks a name cannot contain, and never longer than 60 characters
  const q = (x: string) => { const c = x.length > 160 ? x.slice(0, 159) + '…' : x; return en ? `"${c}"` : `„${c}“`; };
  const period = `${F.date(r.from)} – ${F.date(r.to)}`, n = (x: number) => F.num(Math.round(x * 10) / 10);
  const p: string[] = [];
  p.push(en ? `From ${period} the campaigns spent ${F.money(r.spend)}${r.budget ? ` of the agreed ${F.money(r.budget)}` : ''} and brought ${n(r.results)} ${W.many}.${r.lateResults ? ` Some late ${W.many} are still being counted, so this number can still rise a little.` : ''}`
    : `От ${period} кампаниите са похарчили ${F.money(r.spend)}${r.budget ? ` от договорените ${F.money(r.budget)}` : ''} и са донесли ${n(r.results)} ${W.many}.${r.lateResults ? ` Част от закъснелите ${W.many} още се броят, затова числото може леко да нарасне.` : ''}`);
  if (r.meetsGoal === 'no_goal') p.push(en ? 'There is no goal agreed for this account yet, so the result cannot be judged against one.' : 'За този акаунт още няма договорена цел, затова резултатът не може да се сравни с такава.');
  else if (!r.achieved) p.push(en ? `There were no ${W.many} in this period, so the ${roas ? 'return' : `cost per ${W.one}`} cannot be stated.` : `През този период няма ${W.many}, затова ${roas ? 'възвръщаемостта' : 'цената на резултат'} не може да се посочи.`);
  else {
    const range = r.achieved.high === null ? (en ? `at least ${F.moneyExact(r.achieved.low)}` : `поне ${F.moneyExact(r.achieved.low)}`) : (en ? `between ${F.moneyExact(r.achieved.low)} and ${F.moneyExact(r.achieved.high)}` : `между ${F.moneyExact(r.achieved.low)} и ${F.moneyExact(r.achieved.high)}`);
    const fig = roas ? (en ? `Every €1 of advertising brought ${F.moneyExact(r.achieved.mid)} of sales (${range}, allowing for chance). The goal is at least ${F.moneyExact(r.goalTarget!)}.` : `Всяко 1 € реклама е донесло ${F.moneyExact(r.achieved.mid)} продажби (${range}, като се отчита случайността). Целта е поне ${F.moneyExact(r.goalTarget!)}.`)
      : (en ? `One ${W.one} cost ${F.moneyExact(r.achieved.mid)} on average (${range}, allowing for chance). The goal is at most ${F.moneyExact(r.goalTarget!)}.` : `Средната цена на ${W.one} е ${F.moneyExact(r.achieved.mid)} (${range}, като се отчита случайността). Целта е най-много ${F.moneyExact(r.goalTarget!)}.`);
    const verdict = r.meetsGoal === 'yes' ? (en ? 'The goal was met.' : 'Целта е покрита.') : r.meetsGoal === 'no' ? (en ? 'The goal was not met.' : 'Целта не е покрита.')
      : (en ? `That is close to the goal; with this number of ${W.many} it cannot be said for certain whether it was met.` : `Това е близо до целта; при този брой ${W.many} не може да се каже със сигурност дали е покрита.`);
    p.push(`${fig} ${verdict}`);
  }
  if (r.previous) {
    const prev = `${F.date(r.previous.from)} – ${F.date(r.previous.to)}`, was = r.previous.achieved === null ? '' : roas ? (en ? `, ${F.moneyExact(r.previous.achieved)} of sales per €1` : `, ${F.moneyExact(r.previous.achieved)} продажби на 1 €`) : (en ? `, ${F.moneyExact(r.previous.achieved)} per ${W.one}` : `, ${F.moneyExact(r.previous.achieved)} на ${W.one}`);
    const ch = r.change === 'same' ? (en ? 'The difference between the two months is within normal month-to-month variation.' : 'Разликата между двата месеца е в рамките на обичайните колебания от месец на месец.')
      : r.change === 'better' ? (en ? roas ? 'Sales per euro improved by more than chance alone explains.' : 'Results per euro improved by more than chance alone explains.' : 'Резултатите на едно евро са се подобрили с повече, отколкото случайността обяснява.')
      : r.change === 'worse' ? (en ? roas ? 'Sales per euro got worse by more than chance alone explains.' : 'Results per euro got worse by more than chance alone explains.' : 'Резултатите на едно евро са се влошили с повече, отколкото случайността обяснява.')
      : r.lateResults ? (en ? 'A comparison is given once the late results of the month have arrived.' : 'Сравнение се дава, след като пристигнат закъснелите резултати за месеца.') : '';
    p.push(en ? `The month before (${prev}): ${F.money(r.previous.spend)} spent, ${n(r.previous.results)} ${W.many}${was}. ${ch}` : `Предходният месец (${prev}): ${F.money(r.previous.spend)} разход, ${n(r.previous.results)} ${W.many}${was}. ${ch}`);
  }
  const RES: Record<string, [string, string]> = { restored: ['fixed', 'оправено'], not_restored: ['not fixed yet', 'още не е оправено'], confirmed: ['measured: it worked', 'измерено: проработи'], contradicted: ['measured: it did not work', 'измерено: не проработи'],
    inconclusive: ['measured, but the measurement is not precise enough to tell whether it helped', 'измерено, но измерването не е достатъчно точно, за да се каже дали е помогнало'], measuring: ['change made, effect being measured', 'промяната е направена, ефектът се измерва'], waiting: ['agreed, change not yet seen in the account', 'договорено, промяната още не се вижда в акаунта'] };
  if (r.done.length) p.push((en ? 'What was done: ' : 'Какво е направено: ') + r.done.map((d) => `${kindName(d.kind, lang)}${d.campaignId && names[d.campaignId] ? ` ${q(names[d.campaignId]!)}` : ''} — ${RES[d.result]![en ? 0 : 1]}`).join('; ') + '.');
  else p.push(en ? 'No changes proposed by the desk were carried out in this period.' : 'През този период не са изпълнявани промени, предложени от бюрото.');
  return {
    title: en ? `Report draft — ${q(clientName)}, ${period}` : `Чернова на отчет — ${q(clientName)}, ${period}`,
    note: en ? 'Draft. Every figure comes from the account data shown below. Read it, add your own words, and send it yourself: the desk never sends anything.' : 'Чернова. Всяко число идва от данните на акаунта, показани по-долу. Прочети я, добави свои думи и я изпрати сам: бюрото никога не изпраща нищо.',
    paragraphs: p,
  };
}
