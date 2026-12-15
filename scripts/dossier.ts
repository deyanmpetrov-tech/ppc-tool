/** Writes review material: full card texts (EN, BG) and a blind sample of proposals for the PPC reviewer. Synthetic data only. */
import { writeFileSync } from 'node:fs';
import { replay } from '../src/sim/replay';
import { World } from '../src/sim/world';
import { evidenceRow, formatters, GLOSSARY, UI, REFUSE_REASONS, type Lang } from '../src/ui/text';
import { cardText } from '../src/ui/cards';
import type { Item } from '../src/engine/desk';
import type { Proposal } from '../src/engine/types';

const asItem = (p: Proposal): Item => ({ id: p.id, status: 'open', proposal: p, firstShown: '', decidedOn: null, until: null, reason: null, changeDate: null, outcome: null, history: [], fixedBefore: [] });
function cardMd(p: Proposal, names: Record<string, string>, vertical: string, lang: Lang, withEvidence = true): string {
  const c = cardText(asItem(p), names, vertical, lang), L = (k: string) => UI[k]![lang];
  const ev = p.evidence.map((e) => evidenceRow(e, lang));
  return [`**[${c.cls}] ${c.client}${c.where ? ' · ' + c.where : ''}**`, `(title in the list: ${c.title})`, `## ${c.headline}`, `${c.worth}${c.worthRange ? ' (' + c.worthRange + ')' : ''}`, '',
    `**${L('whyTitle')}** — ${c.strength}. ${c.strengthHelp}`, ...c.why.map((w) => `- ${w}`), '',
    ...(c.before.length ? [`**${L('beforeTitle')}**`, ...c.before.map((w) => `- ${w}`), ''] : []),
    `**${L('doTitle')}** (${c.effort}. ${L('menuNote')})`, ...c.steps.map((s, i) => `${i + 1}. ${s}`), '', `**${L('afterTitle')}** ${c.after}`, '', `**${L('wrongTitle')}**`, ...c.wrong.map((w) => `- ${w}`), '',
    `**${L('undoTitle')}** ${c.undo}`, '', `**${L('checkTitle')}** ${c.check}`, '',
    ...(c.handover ? [`**${L('handoverTitle')}**${c.handover.when ? ' ' + c.handover.when : ''} (${L('handoverTo')}: ${c.handover.to}. ${c.handover.how}) [button: ${L('copy')}] ${c.handover.after}`, `> ${c.handover.message}`, ''] : []),
    `_Behind the link "${L('more')}":_`, `**${L('sayTitle')}**`, `> ${c.say}`, '', `**${L('changesTitle')}** ${c.changes}`, `**${L('staysTitle')}** ${c.stays}`, `**${L('nothingTitle')}** ${c.ifNothing}`, '',
    `Buttons, always visible at the bottom: [${L('approve')}] [${L('defer')}] [${L('refuse')}: ${c.refuseReasons.map((r) => REFUSE_REASONS[r]![lang]).join(' / ')}]`, `(${L('approveHelp')})`, '',
    ...(withEvidence ? [`**${L('evidence')}** (one click)`, `| ${L('evMetric')} | ${L('evValue')} | ${L('evPeriod')} | ${L('evHow')} (second click) |`, '|---|---|---|---|', ...ev.map((r) => `| ${r.metric} | ${r.value} | ${r.period} | ${r.how} |`)] : []), '', '---', ''].join('\n');
}

// 1. one card of every kind, both languages, for the newcomer review
const seen = new Map<string, { p: Proposal; names: Record<string, string>; vertical: string }>();
let refusalsSample: string[] = [];
for (const seed of [41, 42, 43]) {
  const r = replay({ world: { seed }, days: 150, warmup: 70 });
  const w = new World({ seed }); const names: Record<string, string> = {};
  for (const c of w.clients) { names[c.client.id] = c.client.name; for (const k of c.camps) names[k.camp.id] = k.camp.name; }
  for (const s of r.shown) if (!seen.has(s.proposal.kind)) seen.set(s.proposal.kind, { p: s.proposal, names, vertical: w.clients.find((c) => c.client.id === s.proposal.clientId)!.client.vertical });
}
for (const lang of ['en', 'bg'] as Lang[]) {
  const glossary = Object.values(GLOSSARY).map((g) => `- **${g.term[lang]}** — ${g.meaning[lang]}${g.good ? ' ' + g.good[lang] : ''}`);
  const labels = Object.entries(UI).map(([, v]) => `- ${v[lang]}`);
  writeFileSync(`docs/review/cards-${lang}.md`, [`# Card texts (${lang}) — synthetic accounts`, '', 'One card of each kind, taken from a replay of several practice worlds: the accounts and dates differ from the screenshots, which show one practice day.', '', ...[...seen.values()].map((x) => cardMd(x.p, x.names, x.vertical, lang)),
    '# Explanations shown when the reader points at an underlined word', ...glossary, '', '# All other labels and sentences of the interface', ...labels].join('\n'));
}

// 2. blind sample for the senior PPC reviewer: no ground truth, just what a human would see plus account context
const out: string[] = ['# Proposals to judge — synthetic accounts, no ground truth shown', '',
  'Money values assume a result is worth exactly what the goal allows us to pay for it (break-even at the goal).', ''];
let n = 0;
for (const seed of [51, 52, 53]) {
  const r = replay({ world: { seed }, days: 150, warmup: 70 });
  const w = new World({ seed }); const names: Record<string, string> = {};
  for (const c of w.clients) { names[c.client.id] = c.client.name; for (const k of c.camps) names[k.camp.id] = k.camp.name; }
  const F = formatters('en');
  for (const s of r.shown) {
    const cs = w.clients.find((c) => c.client.id === s.proposal.clientId)!;
    out.push(`# Proposal ${++n}`, `Account context: ${cs.client.vertical === 'leadgen' ? 'lead generation' : 'online shop'}; goal: ${cs.goal.kind === 'cpa' ? `cost per enquiry at most ${F.moneyExact(cs.goal.target)}` : `at least ${F.moneyExact(cs.goal.target)} of sales per €1`}; agreed monthly budget ${F.money(cs.goal.monthlyBudget)}; ${cs.camps.length} search campaigns, automated bidding (maximise conversions, no bid target set).`, '',
      cardMd(s.proposal, names, cs.client.vertical, 'en'));
  }
}
writeFileSync('docs/review/proposals-sample.md', out.join('\n'));
console.log('cards for kinds:', [...seen.keys()].join(', '), '| proposals in sample:', n);
