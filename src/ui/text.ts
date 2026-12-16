/**
 * All words the interface shows, in English and Bulgarian. Pure functions: (item, language) -> text.
 * Numbers come only from `facts`, `value` and `outcome`, which the engine computed; nothing here
 * calculates or invents a figure. External text (client, campaign, search term names) is inserted
 * as plain text by the renderer, never as markup.
 */
import type { Outcome } from '../engine/desk';
import type { Refusal, Trace } from '../engine/types';

export type Lang = 'en' | 'bg';
const LOCALE: Record<Lang, string> = { en: 'en-IE', bg: 'bg-BG' };

export function formatters(lang: Lang) {
  const loc = LOCALE[lang];
  const money0 = new Intl.NumberFormat(loc, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  const money2 = new Intl.NumberFormat(loc, { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const num = new Intl.NumberFormat(loc, { maximumFractionDigits: 1 });
  const int = new Intl.NumberFormat(loc, { maximumFractionDigits: 0 });
  const date = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const dateShort = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const d = (iso: string) => new Date(iso + 'T00:00:00Z');
  return {
    money: (x: number) => (Math.abs(x) < 10 && x % 1 !== 0 ? money2 : money0).format(x),
    /** goals and unit costs keep their cents */
    moneyExact: (x: number) => (x % 1 !== 0 ? money2 : money0).format(x),
    /** a number exactly as it must be typed into Google Ads in English: point as decimal mark, no currency sign */
    typed: (x: number) => (x % 1 !== 0 ? x.toFixed(2) : String(x)),
    num: (x: number) => num.format(x), int: (x: number) => int.format(Math.round(x)),
    pct: (share: number) => `${int.format(Math.round(share * 100))}%`,
    date: (iso: string) => (iso ? date.format(d(iso)) : ''), dateShort: (iso: string) => (iso ? dateShort.format(d(iso)) : ''),
  };
}

type T = Record<Lang, string>;
const pick = (t: T, lang: Lang) => t[lang];

/** Interface labels. */
export const UI: Record<string, T> = {
  beforeTitle: { en: 'Check first — and stop where an item says so', bg: 'Първо провери — и спри там, където пише' }, handoverTitle: { en: 'Not yours to fix? Send this message', bg: 'Не е твое да го поправяш? Изпрати това съобщение' },
  handoverTo: { en: 'Send to', bg: 'Изпрати на' }, copy: { en: 'Copy the message', bg: 'Копирай съобщението' }, copied: { en: 'Copied', bg: 'Копирано' },
  more: { en: 'More: how to say it to the client, what changes and what stays', bg: 'Още: как да го кажеш на клиента, какво се променя и какво остава' },
  progress: { en: '{done} of {all} decided', bg: 'Решени {done} от {all}' }, progressExtra: { en: '. {n} messages to send without a card (open the list below)', bg: '. {n} съобщения за изпращане без карта (отвори списъка отдолу)' },
  saving: { en: 'Saving…', bg: 'Записвам…' },
  inMotion: { en: 'In motion — approved, change not yet seen in the account: {a} · being measured: {b}', bg: 'В ход — одобрени, промяната още не се вижда в акаунта: {a} · в измерване: {b}' },
  practice: { en: 'Practice data — invented accounts', bg: 'Учебни данни — измислени акаунти' },
  checkedAt: { en: 'Accounts checked this morning, {d}.', bg: 'Акаунтите са проверени тази сутрин, {d}.' },
  shortcuts: { en: 'Keyboard shortcuts', bg: 'Клавишни комбинации' },
  repeatAds: { en: 'The same campaign had a rejected ad before (fixed on {d}). A second rejection means the earlier fix did not remove the cause: do the steps below, and tell the account lead that it is a repeat, with that date — they decide whether to change the ad text for good or to appeal to Google.', bg: 'В същата кампания вече е имало отхвърлена реклама (оправена на {d}). Второ отхвърляне значи, че предишната поправка не е махнала причината: направи стъпките по-долу и кажи на отговорника за акаунта, че е повторение, с тази дата. Той решава дали да смени текста трайно или да обжалва пред Google.' },
  repeatBroken: { en: 'This was fixed here before (on {d}) and is back. Do the steps below, and tell the account lead it is a repeat, with that date: the cause may be outside the account.', bg: 'Това вече е било оправяно тук (на {d}) и се връща. Направи стъпките по-долу и кажи на отговорника за акаунта, че е повторение, с тази дата: причината може да е извън акаунта.' },
  overSource: { en: 'Figures: spent so far = sum of cost in the daily rows of all campaigns from the 1st to yesterday; agreed budget = the monthly budget in the goal (entered with the goal, or from the media plan); heading for = spent so far + the last 7 days\' average daily cost × days left.', bg: 'Числа: похарчено досега = сбор на разхода в дневните редове на всички кампании от 1-во до вчера; договорен бюджет = месечният бюджет в целта (въведен с целта или от медия плана); върви към = похарчено досега + средният дневен разход за последните 7 дни × оставащите дни.' },
  overAlready: { en: 'This month {s} is already spent against the agreed {plan}: {over} over the budget, and the month is not finished. The desk has no single budget step for it. Tell the account lead today, in one line with these figures; they decide whether to cut. Change nothing yourself.', bg: 'Този месец вече са похарчени {s} при договорени {plan}: {over} над бюджета, а месецът не е свършил. Бюрото няма една стъпка за бюджета за това. Кажи днес на отговорника за акаунта, с един ред и тези числа; той решава дали да се намали. Сам нищо не променяй.' },
  overNoCard: { en: 'Spend this month is heading about {pct}% over the agreed budget ({p} against {plan}), and the desk has no budget step for it today: no single campaign\'s jump explains it clearly enough, or it is too early in the month to tell. Tell the account lead today, in one line with these two figures; they decide whether to cut. Nothing to change yourself.', bg: 'Разходът този месец върви към около {pct}% над договорения бюджет ({p} при {plan}), а бюрото днес няма стъпка за бюджета: скокът на нито една кампания не го обяснява достатъчно ясно, или е твърде рано в месеца. Кажи днес на отговорника за акаунта, с един ред и тези две числа; той решава дали да се намали. Сам нищо не променяй.' },
  overPlan: { en: '{pct}% over plan', bg: '{pct}% над плана' }, legendMark: { en: 'A number in "Waiting for you" (blue cell): a decision waits for you — open the client. "% over plan" in the month column (yellow cell): spend is heading over the agreed budget; if no decision waits there, open the client and read the note.', bg: 'Число в „Чакат теб“ (синя клетка): чака те решение — отвори клиента. „% над плана“ в колоната за месеца (жълта клетка): разходът върви над договорения бюджет; ако там не те чака решение, отвори клиента и прочети бележката.' },
  colDecided: { en: 'Decided on', bg: 'Решено на' }, colDue: { en: 'result expected on', bg: 'резултат се очаква на' },
  heldShow: { en: 'Show them', bg: 'Покажи ги' }, goalHelp: { en: 'The client\'s goal: entered on the client\'s page, or taken from a media plan if there is one.', bg: 'Целта на клиента: въведена на страницата му или взета от медия план, ако има такъв.' },
  storeWarn: { en: '{n} lines in the decision log could not be read or trusted and were set aside. Nothing from them was applied. Tell the team lead.', bg: '{n} реда от дневника на решенията не можаха да се прочетат или не са надеждни и са оставени настрана. Нищо от тях не е приложено. Кажи на ръководителя на екипа.' },
  perMonth: { en: '+{v} a month', bg: '+{v} на месец' }, noMoney: { en: 'no money estimate', bg: 'без оценка в пари' },
  staleApproval: { en: 'The change has not been seen in the account for {n} days. If you made it, tell the account lead; if not, make it, or open the item (click its name) and press "Undo my decision".', bg: 'Промяната не се вижда в акаунта от {n} дни. Ако е направена, кажи на отговорника за акаунта; ако не — направи я или отвори реда (кликни името му) и натисни „Отмени решението ми“.' },
  staleHandover: { en: 'The fix has not appeared in the account for {n} days. Your part was a message: if you sent it, tell the account lead the fix has not happened yet; if you did not, send it now. After two weeks, also tell your team lead.', bg: 'Поправката не се вижда в акаунта от {n} дни. Твоята част беше съобщение: ако е изпратено, кажи на отговорника за акаунта, че поправката още я няма; ако не си, изпрати го сега. След две седмици кажи и на ръководителя на екипа.' },
  mixedSignals: { en: '"{c}": the numbers point both ways — it could use more budget, and it costs more than the goal allows. Both are within chance, so nothing to do now; more weeks of data will tell which one is real.', bg: '„{c}“: числата сочат в две посоки — може да ѝ трябва повече бюджет, а и струва повече, отколкото целта позволява. И двете са в рамките на случайността, затова сега няма какво да правиш; още седмици данни ще покажат кое е вярно.' },
  arrowsInList: { en: '(↑ ↓ in the list)', bg: '(↑ ↓ в списъка)' },
  noGoalCourse: { en: 'No goal yet', bg: 'Още няма цел' }, noGoalCourseHelp: { en: 'Nothing can be judged until the client has a goal. Open the client: it suggests a provisional goal for the account lead to confirm.', bg: 'Нищо не може да се прецени, докато клиентът няма цел. Отвори клиента: там има предложение за временна цел, която отговорникът за акаунта потвърждава.' },
  stepsForReference: { en: 'Already decided. The steps are below for reference.', bg: 'Вече е решено. Стъпките са по-долу за справка.' }, showSteps: { en: 'Show the steps again', bg: 'Покажи стъпките отново' }, courseInDoubt: { en: 'This may be wrong while counting is in doubt; see the box below.', bg: 'Това може да е неточно, докато броенето е под съмнение; виж кутийката по-долу.' }, keysSwitchOn: { en: 'Switch single-key shortcuts on', bg: 'Включи клавишите с една буква' }, keysSwitchOff: { en: 'Switch single-key shortcuts off', bg: 'Изключи клавишите с една буква' },
  sections: { en: 'Sections', bg: 'Раздели' },
  notSeenFor: { en: 'Not seen in the account for {n} days.', bg: 'Не се вижда в акаунта от {n} дни.' },
  copyFailed: { en: 'Could not copy. Select the text above and copy it yourself with Ctrl+C (Cmd+C on a Mac).', bg: 'Не можах да копирам. Маркирай текста по-горе и го копирай сам с Ctrl+C (Cmd+C на Mac).' },
  reportTitleShort: { en: 'Draft report', bg: 'Чернова на отчет' }, reportForLead: { en: 'For the account lead, who sends it to the client; do not send it yourself.', bg: 'За отговорника за акаунта, който го изпраща на клиента; не го изпращай сам.' },
  staleBudgetPast: { en: 'Not seen in the account for {n} days. This budget step was for a month that has ended, so it no longer applies: do not make it now, and there is nothing to press. The desk closes it on its own ("No longer needed"). If this month is again over the plan, the desk shows a new card.', bg: 'Не се вижда в акаунта от {n} дни. Тази стъпка за бюджета беше за месец, който е свършил, затова вече не важи: не я прави сега и няма какво да натискаш. Бюрото я затваря само („Вече не е нужно“). Ако и този месец върви над плана, бюрото ще покаже нова карта.' },
  decisionList: { en: 'Decisions for today', bg: 'Решения за днес' }, boxBudget: { en: 'Budget', bg: 'Бюджет' }, boxCounting: { en: 'Counting', bg: 'Броене' },
  whatToDo: { en: 'What to do →', bg: 'Какво да направиш →' },
  planResultsBroken: { en: 'cannot be forecast while something broken is open for this client (see the status above).', bg: 'не може да се прецени, докато за този клиент има неоправен проблем (виж състоянието по-горе).' },
  brokenHerePage: { en: 'Something broken is open for this client, or was decided but the fix has not yet been seen in the account (see Followed actions); the figures for this client cannot be trusted until it is fixed.', bg: 'За този клиент има неоправен проблем — отворен или с натиснато „Ще го направя“, но поправката още не се вижда в акаунта (виж „Проследени действия“); числата за този клиент не са надеждни, докато не се оправи.' },
  stepsStillToDo: { en: 'You said yes, but the desk does not see the change in the account yet. If you have not made it yet, follow these steps now.', bg: 'Каза „да“, но бюрото още не вижда промяната в акаунта. Ако промяната още не е направена, мини по тези стъпки сега.' },
  inMotionOne: { en: 'In motion: {a} "I will do this" — change not yet seen · {b} done and waiting for their effect to be measured (see Followed actions).', bg: 'В ход: {a} „Ще го направя“ — промяната още не се вижда · {b} направени и чакат ефектът им да бъде измерен (виж „Проследени действия“).' }, staleOf: { en: '{n} of them for over a week — check them', bg: '{n} от тях от повече от седмица — провери ги' },
  reportUnreliable: { en: 'Do not send this draft yet: something broken is still open for this client, so the figures in it cannot be trusted. Wait until the fix shows in the account.', bg: 'Не изпращай тази чернова още: за този клиент има неоправен проблем, затова числата в нея не са надеждни. Изчакай, докато поправката се види в акаунта.' },
  toDecision: { en: 'Skip to the decision ↓', bg: 'Към решението ↓' },
  stepsJustTaken: { en: 'You pressed "I will do this". Do the steps below now; where a step says to press "I will do this", that part is already done.', bg: 'Натисна „Ще го направя“. Направи стъпките по-долу сега; там, където стъпка казва да натиснеш „Ще го направя“, това вече е направено.' },
  rankOf: { en: '{n} of {all}:', bg: '{n} от {all}:' },
  veryStaleOne: { en: '{c}: not seen {n} days after "I will do this" — tell the account lead and your team lead today →', bg: '{c}: не се вижда {n} дни след „Ще го направя“ — кажи днес на отговорника за акаунта и на ръководителя на екипа →' },
  alsoOverNamed: { en: 'a message to the account lead about spend over plan for {c} (see the Budget box on the client\'s page) →', bg: 'съобщение до отговорника за акаунта за харчене над плана за {c} (виж кутийката „Бюджет“ на страницата на клиента) →' },
  alsoWatchNamed: { en: 'a counting check for {c} (note "Counting? Check") →', bg: 'проверка на броенето за {c} (бележка „Броенето? Провери“) →' },
  legendGrey: { en: 'Figures in grey cannot be trusted until something broken for that client is fixed.', bg: 'Числата в сиво не са надеждни, докато не се оправи счупеното при този клиент.' },
  alsoTodaySummary: { en: 'Also today, without a card: {n} messages to send — show', bg: 'Също днес, без карта: {n} съобщения за изпращане — покажи' },
  alsoTodayNote: { en: 'Nothing to press for these; each is done once you have sent the message.', bg: 'Тук няма какво да натискаш; всяко е готово, щом изпратиш съобщението.' },
  alsoTodayAfter: { en: 'Also today, after the cards below (no card; nothing to press — each is done once you have sent the message):', bg: 'Също днес, след картите по-долу (без карта; няма какво да натискаш — всяко е готово, щом изпратиш съобщението):' },
  undoneAnnounce: { en: 'Decision undone — the item waits for your decision again.', bg: 'Решението е отменено — елементът отново чака твоето решение.' },
  staleLong: { en: 'Not seen in the account for {n} days — more than two weeks. Today tell both the account lead and your team lead (one message to each); if your part was a message to someone else, say whether you sent it.', bg: 'Не се вижда в акаунта от {n} дни — повече от две седмици. Днес кажи и на отговорника за акаунта, и на ръководителя на екипа (по едно съобщение); ако твоята част беше съобщение до друг, кажи дали си го изпратил.' },
  overHasCard: { en: 'a budget step for this month is already in motion — see Followed actions', bg: 'стъпка за бюджета за този месец вече е в ход — виж „Проследени действия“' },
  whyBrokenFirst: { en: 'Something broken is still open for this client ({k}). Until it is fixed the figures cannot be trusted, so proposals that depend on them wait. Fix it first (see Today or Followed actions).', bg: 'За този клиент има неоправен проблем ({k}). Докато не се оправи, числата не са надеждни, затова предложенията, които зависят от тях, чакат. Първо го оправи (виж „Днес“ или „Проследени действия“).' },
  overAgainVerdict: { en: 'Worked when measured, but over the plan again now', bg: 'Проработи при измерването, но сега пак е над плана' },
  overAgain: { en: 'Measured on {d}, when spend was back within the budget. This month is over the plan again — see Today.', bg: 'Измерено на {d}, когато разходът беше отново в бюджета. Този месец пак е над плана — виж „Днес“.' },
  bringBack: { en: 'Bring it back now', bg: 'Върни го сега' },
  decisionFor: { en: 'Your decision on: {c}', bg: 'Твоето решение за: {c}' },
  resetDone: { en: 'Put back to its default: {s}.', bg: 'Върнато по подразбиране: {s}.' },
  keyMissing: { en: 'This page has no valid start key, so the desk does not answer it. Open the desk with the link printed when it started (a link opened in a new tab does not carry the key).', bg: 'Тази страница няма валиден ключ, затова бюрото не ѝ отговаря. Отвори бюрото с връзката, отпечатана при пускането му (връзка, отворена в нов раздел, не носи ключа).' },
  inMotionA: { en: '{a} steps you said "I will do this" to — not yet seen in the account', bg: '{a} стъпки, за които каза „Ще го направя“ — още не се виждат в акаунта' },
  inMotionA1: { en: '1 step you said "I will do this" to — not yet seen in the account', bg: '1 стъпка, за която каза „Ще го направя“ — още не се вижда в акаунта' },
  inMotionB: { en: '{b} done and waiting for their effect to be measured (see Followed actions)', bg: '{b} направени и чакат ефектът им да бъде измерен (виж „Проследени действия“)' },
  inMotionLead: { en: 'In motion: ', bg: 'В ход: ' },
  tableScroll: { en: 'Table — scroll sideways with the arrow keys', bg: 'Таблица — превърта се настрани със стрелките' },
  waitSaving: { en: 'Wait a moment — still saving.', bg: 'Изчакай малко — още записвам.' },
  dismiss: { en: 'Dismiss', bg: 'Затвори' },
  restartedDuringSave: { en: 'The desk was restarted while this was saving, so it is not known whether it was recorded. Open the new link printed when the desk started to see what is recorded; pressing again there is safe.', bg: 'Бюрото беше рестартирано по време на записа, затова не е ясно дали е отбелязано. Отвори новата връзка, отпечатана при пускането, за да видиш какво е отбелязано; там е безопасно да натиснеш пак.' },
  deskDownDuringSave: { en: 'The connection to the desk broke while this was saving, so it is not known whether it was recorded. Check that the desk is still running, then reload the page to see what is recorded; pressing again is safe.', bg: 'Връзката с бюрото прекъсна по време на записа, затова не е ясно дали е отбелязано. Провери дали бюрото още работи, после презареди страницата, за да видиш какво е отбелязано; безопасно е да натиснеш пак.' },
  savingWhat: { en: 'Still saving: {c} — the result will appear on this page.', bg: 'Още записвам: {c} — резултатът ще се появи на тази страница.' },
  settingsLink: { en: 'Settings the desk uses for all clients ({n} changed) — see them under Followed actions →', bg: 'Настройки, които бюрото ползва за всички клиенти ({n} променени) — виж ги в „Проследени действия“ →' },
  goalSavedLater: { en: 'Goal saved. Today\'s proposals could not be recalculated with it yet; they will be at the next morning check.', bg: 'Целта е запазена. Днешните предложения още не можаха да се преизчислят с нея; ще бъдат при следващата сутрешна проверка.' },
  postponedOrNoTitle: { en: 'Postponed or said no', bg: 'Отложени или с „не“' },
  refusedOpen: { en: 'you said no; open it to see why or to undo', bg: 'каза „не“; отвори го, за да видиш защо или да отмениш' },
  alsoToday: { en: 'Also today, without a card:', bg: 'Също днес, без карта:' },
  alsoWatch: { en: '{n} counting checks (note "Counting? Check") →', bg: '{n} проверки на броенето (бележка „Броенето? Провери“) →' },
  alsoOver: { en: '{n} messages to the account lead about spend over plan (see the Budget box on the client\'s page) →', bg: '{n} съобщения до отговорника за харчене над плана (виж кутийката „Бюджет“ на страницата на клиента) →' },
  needMessage: { en: 'Clients that need a message to the account lead today, without a card: {n} — see Clients (notes "Counting? Check" and "% over plan").', bg: 'Клиенти, които днес чакат съобщение до отговорника без карта: {n} — виж „Клиенти“ (бележките „Броенето? Провери“ и „% над плана“).' },
  boxCountingCheck: { en: 'Counting — check today', bg: 'Броенето — провери днес' },
  postponedTitle: { en: 'Postponed', bg: 'Отложени' }, postponedUntil: { en: 'comes back on {d}; to bring it back sooner, open it and press "Bring it back now"', bg: 'връща се на {d}; за да го върнеш по-рано, отвори го и натисни „Върни го сега“' },
  nextOpen: { en: 'Next decision →', bg: 'Следващото решение →' },
  nothingForYou: { en: 'Nothing for you to do.', bg: 'Няма какво да правиш.' },
  rangeOnly: { en: 'Effect on the result in money (value of results minus spend): somewhere between a loss of {a} and a gain of {b} a month.', bg: 'Ефект върху резултата в пари (стойност на резултатите минус разход): някъде между загуба от {a} и полза от {b} на месец.' }, readFinal: { en: 'We cannot tell whether it helped: in an account of this size the measurement is not precise enough, and the desk will not measure it again. The change stays as it is unless the account lead decides otherwise. That is not a failure.', bg: 'Не можем да кажем дали е помогнало: при акаунт с такъв размер измерването не е достатъчно точно и бюрото няма да го мери повече. Промяната остава, освен ако отговорникът за акаунта не реши друго. Това не е провал.' }, needWeeksLong: { en: 'An account of this size would need more than a year to show an effect this small.', bg: 'На акаунт с такъв размер би трябвала повече от година, за да покаже толкова малък ефект.' }, needWeeks: { en: 'An account of this size would need about {n} weeks to show an effect as small as the one expected.', bg: 'Акаунт с такъв размер би имал нужда от около {n} седмици, за да покаже толкова малък ефект, колкото се очакваше.' }, readAgainOn: { en: 'Too early to tell; the desk measures once more around {d}.', bg: 'Рано е да се каже; бюрото мери още веднъж около {d}.' }, readAgain: { en: 'Too early to tell; the desk measures once more two weeks later.', bg: 'Рано е да се каже; бюрото мери още веднъж след две седмици.' },
  watchHere: { en: 'Counting? Check', bg: 'Броенето? Провери' }, watchHereHelp: { en: 'No results counted for longer than usual for this client, which is unusual for this client but not yet certain to be a fault. Open the client to see a short test that settles it.', bg: 'По-дълго от обичайното за този клиент не е отчетен резултат. Това е необичайно, но още не е сигурно, че е повреда. Отвори клиента: там има кратка проверка, която го изяснява.' },
  brokenHere: { en: 'Broken', bg: 'Счупено' }, brokenHereHelp: { en: 'Something broken is open for this client, or was decided but the fix has not yet been seen in the account (see Followed actions); the figures in this row cannot be trusted until it is fixed.', bg: 'За този клиент има неоправен проблем — отворен или с натиснато „Ще го направя“, но поправката още не се вижда в акаунта (виж „Проследени действия“); числата в този ред не са надеждни, докато не се оправи.' },
  goalCpaShort: { en: 'at most {t} per {x}', bg: 'до {t} на {x}' }, goalRoasShort: { en: 'at least {t} of sales per €1 of ads', bg: 'поне {t} продажби на 1 € реклама' }, close: { en: 'Close the list of reasons', bg: 'Затвори списъка с причини' },
  mayLose: { en: 'It could lose a little: the evidence is that the campaign beats its goal, not how large the gain will be.', bg: 'Възможно е леко да загуби: доказателството е, че кампанията е по-добра от целта, а не колко голяма ще е ползата.' },
  appName: { en: 'Decision desk', bg: 'Бюро за решения' },
  short_approved: { en: '"I will do this" — change not yet seen', bg: '„Ще го направя“ — промяната още не се вижда' }, short_refused: { en: 'You said no', bg: 'Каза „не“' }, short_deferred: { en: 'Postponed', bg: 'Отложено' }, short_withdrawn: { en: 'No longer needed', bg: 'Вече не е нужно' }, short_change_seen: { en: 'Change found', bg: 'Промяната е открита' }, short_measured: { en: 'Result measured', bg: 'Резултатът е измерен' },
  unsureSaved: { en: 'The desk is not answering, so this is not confirmed. Pressing again is safe: if it was received it is recorded once, never twice. Or reload the page in a minute to see what is recorded.', bg: 'Бюрото не отговаря, затова това не е потвърдено. Безопасно е да натиснеш пак: ако е получено, е записано веднъж, никога два пъти. Или презареди страницата след минута, за да видиш какво е отбелязано.' },
  saveError: { en: 'The desk reported an error and the result could not be checked. Reload the page to see what is recorded.', bg: 'Бюрото върна грешка и резултатът не можа да се провери. Презареди страницата, за да видиш какво е отбелязано.' },
  alreadyRecorded: { en: 'Already recorded as: {s}. Nothing new was saved.', bg: 'Вече е отбелязано като: {s}. Нищо ново не е записано.' },
  undoNotSaved: { en: 'Undo not saved — your decision still stands. Try again.', bg: 'Отмяната не е записана — решението ти остава. Опитай пак.' },
  resetNotSaved: { en: 'The setting was not reset — it keeps its value. Try again.', bg: 'Настройката не е върната — запазва стойността си. Опитай пак.' },
  savingSlow: { en: 'Still saving — the desk is slow. This can take up to 20 seconds.', bg: 'Още записвам — бюрото е бавно. Може да отнеме до 20 секунди.' },
  savingSlowShort: { en: 'Still saving…', bg: 'Още записвам…' },
  notSaved: { en: 'Not saved. Your decision was not recorded. Try again.', bg: 'Не е записано. Решението ти не е отбелязано. Опитай пак.' },
  loadFailed: { en: 'The desk could not be reached. Check that it is still running on this computer, then try again.', bg: 'Няма връзка с бюрото. Провери дали още работи на този компютър и опитай пак.' }, retry: { en: 'Try again', bg: 'Опитай пак' },
  keysOn: { en: 'Single-key shortcuts are on', bg: 'Клавишите с една буква са включени' }, keysOff: { en: 'Single-key shortcuts are off', bg: 'Клавишите с една буква са изключени' },
  staleToday: { en: '{n} approved changes not yet seen in the account — check them', bg: '{n} одобрени промени още не се виждат в акаунта — провери ги' },
  reportTitle: { en: 'Draft for the client report (last full month) — for the account lead; do not send it yourself', bg: 'Чернова за клиентския отчет (последният пълен месец) — за отговорника за акаунта; не я изпращай сам' }, reportCopy: { en: 'Copy the draft', bg: 'Копирай черновата' },
  settingsTitle: { en: 'Settings, and what the desk has learned', bg: 'Настройки и какво е научило бюрото' },
  settingsIntro: { en: 'The desk may adjust a few thresholds from your refusals and from measured results, only inside written limits and only towards more caution. Every change is listed here. Nothing else about the desk changes by itself.', bg: 'Бюрото може да коригира няколко прага според твоите откази и измерените резултати, само в записани граници и само към повече предпазливост. Всяка промяна е описана тук. Нищо друго в бюрото не се променя само.' },
  settingsNone: { en: 'No setting has been changed. All are at their written defaults.', bg: 'Няма променена настройка. Всички са на записаните си стойности по подразбиране.' },
  setCol: { en: 'Setting', bg: 'Настройка' }, setNow: { en: 'Now', bg: 'Сега' }, setDefault: { en: 'Default', bg: 'По подразбиране' }, setLimits: { en: 'Limits', bg: 'Граници' }, setWhy: { en: 'Changed', bg: 'Променена' }, setReset: { en: 'Put back to default', bg: 'Върни по подразбиране' },
  setByLearning: { en: 'by the desk on {d}: {why}', bg: 'от бюрото на {d}: {why}' }, setByHuman: { en: 'by a person on {d}', bg: 'от човек на {d}' }, setAll: { en: 'All settings (for the team lead)', bg: 'Всички настройки (за ръководителя на екипа)' },
  rule_refused_as_unconvincing_terms: { en: 'blocked-search proposals were refused several times as "evidence not convincing", so stronger evidence is now required', bg: 'предложения за блокиране на търсения са отказвани няколко пъти с „доказателството не ме убеждава“, затова вече се изискват по-силни доказателства' },
  rule_refused_as_unconvincing: { en: 'opportunity proposals were refused several times as "evidence not convincing", so stronger evidence is now required', bg: 'предложения за възможности са отказвани няколко пъти с „доказателството не ме убеждава“, затова вече се изискват по-силни доказателства' },
  rule_budget_was_approved: { en: 'overspend alarms met "the client approved the higher budget" several times, so a clearer jump is now required when no budget change is on record', bg: 'аларми за превишен бюджет са срещали „клиентът одобри по-високия бюджет“ няколко пъти, затова вече се изисква по-ясен скок, когато няма записана промяна на бюджет' },
  rule_effects_contradicted: { en: 'measured effects went the wrong way more than once, so only larger opportunities are now proposed', bg: 'измерени ефекти са били в обратна посока повече от веднъж, затова вече се предлагат само по-големи възможности' },
  rule_ranges_missed: { en: 'stated ranges missed what was measured too often, so ranges are now stated wider', bg: 'посочените диапазони твърде често не са съвпадали с измереното, затова вече се посочват по-широки' },
  param_termMaxP: { en: 'How unlikely "no results" must be before a search is proposed for blocking', bg: 'Колко малко вероятно трябва да е „нито един резултат“, преди да се предложи блокиране на търсене' },
  param_maxP: { en: 'How unlikely a difference must be by chance before an opportunity is proposed', bg: 'Колко малко вероятна по случайност трябва да е разликата, преди да се предложи възможност' },
  param_spendJumpZ: { en: 'How large a jump in spend must be to raise an alarm without a recorded budget change', bg: 'Колко голям трябва да е скокът в разхода за аларма без записана промяна на бюджет' },
  param_minMonthlyValue: { en: 'Smallest monthly gain worth a proposal (€)', bg: 'Най-малката месечна полза, която заслужава предложение (€)' },
  param_rangeWidth: { en: 'How wide stated ranges are (1 = as computed)', bg: 'Колко широки са посочените диапазони (1 = както са изчислени)' },
  param_attentionBudget: { en: 'Most decisions shown in one day', bg: 'Най-много решения, показвани за един ден' },
  perOne: { en: '{v} per {x}', bg: '{v} на {x}' }, perEuro: { en: '{v} of sales per €1', bg: '{v} продажби на 1 €' },
  noGoalShort: { en: 'No goal yet', bg: 'Още няма цел' }, projectedNoPlan: { en: 'heading for {p} (no agreed budget yet)', bg: 'върви към {p} (още няма договорен бюджет)' },
  progressHelp: { en: 'In motion: decisions you said yes to that wait for your change or are being measured.', bg: 'В ход: решения, на които си казал „да“ и които чакат твоята промяна или се измерват.' },
  keysShort: { en: 'Shortcuts', bg: 'Клавиши' }, handoverNote: { en: 'The message is written for the website person: you do not need to understand every term in it.', bg: 'Съобщението е за човека, който се грижи за сайта: не е нужно да разбираш всеки термин в него.' },
  status_measured_first: { en: 'First measurement done', bg: 'Първото измерване е направено' }, perMonthUpTo: { en: 'up to +{v} a month', bg: 'до +{v} на месец' }, undoNote: { en: 'This button changes nothing in Google Ads: it only puts the item back on your list.', bg: 'Този бутон не променя нищо в Google Ads: само връща реда в списъка ти.' },
  goalSavedOn: { en: 'Goal saved on {d}.', bg: 'Целта е запазена на {d}.' }, quietNext: { en: 'See how each client stands under "Clients".', bg: 'Как върви всеки клиент — виж „Клиенти“.' },
  goalSaved: { en: 'Goal saved. Today\'s proposals were recalculated with it.', bg: 'Целта е запазена. Днешните предложения са преизчислени с нея.' }, goalNotSaved: { en: 'The goal was not saved. Nothing changed. Try again.', bg: 'Целта не е запазена. Нищо не е променено. Опитай пак.' },
  goalTargetCpa: { en: 'Cost per result — at most (€)', bg: 'Цена на резултат — най-много (€)' }, goalTargetRoas: { en: 'Sales per €1 of ads — at least (€)', bg: 'Продажби на 1 € реклама — поне (€)' },
  skipToContent: { en: 'Skip to content', bg: 'Към съдържанието' }, legendTitle: { en: 'What the labels mean', bg: 'Какво значат етикетите' },
  planTitle: { en: 'This month', bg: 'Този месец' },
  planSpend: { en: 'Spent so far: {a}. At the current pace the month ends at about {mid} (most likely between {low} and {high}).', bg: 'Похарчено досега: {a}. С текущото темпо месецът приключва с около {mid} (най-вероятно между {low} и {high}).' },
  planAgreed: { en: 'Agreed budget for the month: {p}.', bg: 'Договорен бюджет за месеца: {p}.' },
  planResults: { en: '{n} counted so far (late conversions are still arriving). The month will most likely end with between {l} and {h}.', bg: '{n} преброени досега (закъснелите конверсии още пристигат). Месецът най-вероятно ще приключи с между {l} и {h}.' },
  planPace: { en: 'For information, not a step: to end the month on the agreed budget, spend can average {x} a day for the remaining {d} days. It is {y} a day now. Never raise a budget to reach this figure.', bg: 'За сведение, не стъпка: за да приключи месецът в договорения бюджет, разходът може да е средно {x} на ден през оставащите {d} дни. Сега е {y} на ден. Никога не вдигай бюджет, за да стигнеш тази сума.' },
  planHow: { en: 'Numbers behind this forecast', bg: 'Числата зад тази прогноза' },
  goalTitle: { en: 'Goal', bg: 'Цел' }, goalNow: { en: 'Goal now: {g}. Monthly budget: {b}.', bg: 'Цел сега: {g}. Месечен бюджет: {b}.' },
  goalNone: { en: 'This client has no goal yet, so the desk proposes nothing for it. Set one under "Goal" on the client\'s page.', bg: 'Този клиент още няма цел, затова бюрото не предлага нищо за него. Задай я в раздела „Цел“ на страницата на клиента.' },
  goalSuggest: { en: 'Suggested provisional goal: {g} — what the account achieved over the last 12 weeks — with {b} a month. It is a starting point, not the client\'s wish. Press "Use as provisional goal" only after the account lead agrees; the lead confirms or corrects it later.', bg: 'Предложена временна цел: {g} — това, което акаунтът е постигнал за последните 12 седмици — с {b} на месец. Това е отправна точка, не желанието на клиента. Натисни „Използвай като временна цел“ само след като отговорникът за акаунта се съгласи; той я потвърждава или поправя по-късно.' },
  goalSuggestNone: { en: 'Not enough data to suggest a goal: {have} results in 12 weeks, at least {need} are needed. Ask the account lead for the client\'s goal and enter it below.', bg: 'Няма достатъчно данни за предложение: {have} резултата за 12 седмици, нужни са поне {need}. Попитай отговорника за акаунта за целта на клиента и я въведи по-долу.' },
  useProvisional: { en: 'Use as provisional goal', bg: 'Използвай като временна цел' }, correctGoal: { en: 'Enter or correct the goal', bg: 'Въведи или поправи целта' },
  goalCorrectNote: { en: 'Only with the account lead\'s word. The change is recorded with today\'s date and the desk recalculates this morning with it.', bg: 'Само с думата на отговорника за акаунта. Промяната се записва с днешна дата и бюрото преизчислява тази сутрин с нея.' },
  kindCpa: { en: 'Cost per result', bg: 'Цена на резултат' }, kindRoas: { en: 'Sales per €1 of ads', bg: 'Продажби на 1 € реклама' },
  goalKindLabel: { en: 'Kind of goal', bg: 'Вид цел' }, goalTargetLabel: { en: 'Target', bg: 'Целева стойност' }, goalBudgetLabel: { en: 'Monthly budget (€)', bg: 'Месечен бюджет (€)' }, saveGoal: { en: 'Save as confirmed goal', bg: 'Запази като потвърдена цел' },
  goalHistory: { en: 'Changes made in the desk: {n}; the last on {d}.', bg: 'Промени в бюрото: {n}; последната на {d}.' },
  goalBad: { en: 'Type plain numbers above zero, for example 25.50 and 1200.', bg: 'Напиши обикновени числа над нула, например 25,50 и 1200.' }, goalBadTarget: { en: 'Target: type a number above zero and at most 100,000, for example 25.50.', bg: 'Целева стойност: напиши число над нула и най-много 100 000, например 25,50.' }, goalBadBudget: { en: 'Monthly budget: type a number above zero and at most 10,000,000, for example 1200.', bg: 'Месечен бюджет: напиши число над нула и най-много 10 000 000, например 1200.' },
  navToday: { en: 'Today', bg: 'Днес' }, navClients: { en: 'Clients', bg: 'Клиенти' },
  navFollowed: { en: 'Followed actions', bg: 'Проследени действия' }, navSettings: { en: 'Settings', bg: 'Настройки' },
  syntheticBanner: { en: 'Practice data: these accounts are invented. No real client is shown.', bg: 'Учебни данни: тези акаунти са измислени. Не се показва реален клиент.' },
  quiet: { en: 'Nothing needs you today. All {n} accounts were checked.', bg: 'Днес нищо не чака твоето решение. Всичките {n} акаунта са проверени.' },
  needsYou: { en: '{n} decisions wait for you today', bg: '{n} решения те чакат днес' },
  needsYou1: { en: '1 decision waits for you today', bg: '1 решение те чака днес' },
  ofWhichBroken: { en: '{n} of them: something is broken — do these first', bg: 'от тях {n}: нещо е счупено — започни с тях' },
  sinceLast: { en: 'Since yesterday: {a} new · {b} changes you made were found in the accounts · {c} results measured', bg: 'От вчера: {a} нови · {b} твои промени са открити в акаунтите · {c} измерени резултата' },
  broken: { en: 'Broken — fix first', bg: 'Счупено — оправи първо' }, overBudget: { en: 'Over budget — today', bg: 'Над бюджета — днес' }, overBudget_done: { en: 'Over budget', bg: 'Над бюджета' }, broken_done: { en: 'Broken', bg: 'Счупено' }, opportunity_done: { en: 'Opportunity', bg: 'Възможност' }, opportunity: { en: 'Opportunity', bg: 'Възможност' },
  worth: { en: 'Expected gain: about {mid} a month', bg: 'Очаквана полза: около {mid} на месец' },
  worthRange: { en: 'most likely between {low} and {high}', bg: 'най-вероятно между {low} и {high}' },
  whyTitle: { en: 'Why we think so', bg: 'Защо мислим така' }, sayTitle: { en: 'How to say it to the client', bg: 'Как да го кажеш на клиента' },
  doTitle: { en: 'What to do — step by step', bg: 'Какво да направиш — стъпка по стъпка' },
  menuNote: { en: 'Menu names are written as Google Ads shows them in English.', bg: 'Имената на менютата са както ги показва Google Ads на английски.' },
  afterTitle: { en: 'What you should see afterwards', bg: 'Какво трябва да видиш след това' },
  wrongTitle: { en: 'If something looks different', bg: 'Ако нещо изглежда различно' },
  undoTitle: { en: 'How to reverse the change in Google Ads', bg: 'Как да върнеш промяната в Google Ads' },
  changesTitle: { en: 'What will change', bg: 'Какво ще се промени' }, staysTitle: { en: 'What stays the same', bg: 'Какво остава същото' },
  nothingTitle: { en: 'If nothing is done', bg: 'Ако не се направи нищо' },
  checkTitle: { en: 'How we will check it worked', bg: 'Как ще проверим дали е проработило' },
  effort: { en: 'Takes about {n} minutes', bg: 'Отнема около {n} минути' },
  approve: { en: 'I will do this', bg: 'Ще го направя' }, approveHelp: { en: 'The desk never changes the account. You make the change by hand; the desk then looks for it and measures the result.', bg: 'Бюрото никога не променя акаунта. Ти правиш промяната на ръка; после бюрото я открива и измерва резултата.' },
  refuse: { en: 'No — with a reason', bg: 'Не — с причина' }, defer: { en: 'Ask me again in a week', bg: 'Питай ме пак след седмица' }, undo: { en: 'Undo my decision', bg: 'Отмени решението ми' },
  refuseTitle: { en: 'Why not? Your reason teaches the desk.', bg: 'Защо не? Причината ти учи бюрото.' },
  evidence: { en: 'Show the numbers behind this', bg: 'Покажи числата зад това' }, hideEvidence: { en: 'Hide the numbers', bg: 'Скрий числата' },
  evMetric: { en: 'What was measured', bg: 'Какво е измерено' }, evValue: { en: 'Value', bg: 'Стойност' }, evPeriod: { en: 'Period', bg: 'Период' }, evHow: { en: 'How it was calculated (exact formula for the account lead; you do not need it to act)', bg: 'Как е изчислено (точната формула, на английски, за отговорника за акаунта; не ти трябва, за да действаш)' }, evFrom: { en: 'Read from', bg: 'Прочетено от' },
  stFact: { en: 'A fact read from the account', bg: 'Факт, прочетен от акаунта' }, stStrong: { en: 'Strong evidence', bg: 'Силно доказателство' }, stModerate: { en: 'Good evidence', bg: 'Добро доказателство' },
  stFactHelp: { en: 'Not an estimate.', bg: 'Не е оценка.' },
  stStrongHelp: { en: 'How sure: numbers like these would turn up by pure chance less than once in a thousand times.', bg: 'Колко е сигурно: такива числа биха се появили по чиста случайност по-рядко от веднъж на хиляда пъти.' },
  stModerateHelp: { en: 'How sure: numbers like these would turn up by pure chance less than once in a hundred times.', bg: 'Колко е сигурно: такива числа биха се появили по чиста случайност по-рядко от веднъж на сто пъти.' },
  status_open: { en: 'Waits for your decision', bg: 'Чака твоето решение' }, status_approved: { en: '"I will do this" — change not yet seen in the account', bg: '„Ще го направя“ — промяната още не се вижда в акаунта' },
  status_change_seen: { en: 'Change found in the account — measuring', bg: 'Промяната е открита в акаунта — измерваме' }, status_measured: { en: 'Result measured', bg: 'Резултатът е измерен' },
  status_refused: { en: 'You said no', bg: 'Каза „не“' }, status_deferred: { en: 'Postponed', bg: 'Отложено' }, status_withdrawn: { en: 'No longer needed', bg: 'Вече не е нужно' },
  colClient: { en: 'Client', bg: 'Клиент' }, colGoal: { en: 'Goal', bg: 'Цел' }, colNow: { en: 'Last 4 weeks', bg: 'Последните 4 седмици' }, colCourse: { en: 'Meeting the goal? (last 4 weeks)', bg: 'Покрива ли целта? (последните 4 седмици)' },
  colMonth: { en: 'Spend this month vs plan', bg: 'Разход този месец спрямо плана' }, colOpen: { en: 'Waiting for you', bg: 'Чакат теб' }, colProgress: { en: 'In motion', bg: 'В ход' },
  course_on: { en: 'Meets the goal', bg: 'Покрива целта' }, course_likely_on: { en: 'Better, not yet certain', bg: 'По-добре, още несигурно' }, course_at_risk: { en: 'Worse, not yet certain', bg: 'По-лошо, още несигурно' }, course_off: { en: 'Misses the goal', bg: 'Не покрива целта' }, course_unknown: { en: 'Not enough data', bg: 'Няма достатъчно данни' },
  course_at_risk_page: { en: 'Worse than the goal, but with this few results it could still be bad luck. Nothing to do about the goal itself; if a card or a note is shown below, follow it.', bg: 'По-лошо от целта, но при толкова малко резултати може още да е лош късмет. За самата цел няма какво да правиш; ако по-долу има карта или бележка, следвай нея.' },
  course_off_page: { en: 'The result misses the goal, and there are enough results to be sure it is not bad luck. If a card is shown below, decide it. If not, the desk has no safe step yet: read "Why nothing is proposed" below and tell the account lead. This is sure for the client as a whole; the reasons below are about single campaigns, where it can still be chance.', bg: 'Резултатът не достига целта и резултатите са достатъчно, за да е сигурно, че не е лош късмет. Ако по-долу има карта, реши я. Ако няма, бюрото още няма безопасна стъпка: прочети „Защо няма предложение“ по-долу и кажи на отговорника за акаунта. Това е сигурно за клиента като цяло; причините по-долу са за отделни кампании, където още може да е случайност.' },
  course_on_help: { en: 'Over the last 4 weeks the result meets the goal, and the whole range in brackets is on the right side of it.', bg: 'За последните 4 седмици резултатът покрива целта и целият диапазон в скобите е от правилната страна.' },
  course_likely_on_help: { en: 'Better than the goal over the last 4 weeks, but the range in brackets crosses the goal, so it is not yet certain. A few more weeks will tell. Nothing to do about the goal itself.', bg: 'По-добре от целта за последните 4 седмици, но диапазонът в скобите минава през целта, затова още не е сигурно. Още няколко седмици ще покажат. Нищо за правене по самата цел.' },
  course_at_risk_help: { en: 'Worse than the goal, but with this few results it could still be bad luck. Nothing to do about the goal itself. If a number waits in "Waiting for you" or the spend cell is yellow, follow that.', bg: 'По-зле от целта, но при толкова малко резултати това може още да е лош късмет. По самата цел няма какво да правиш. Ако в „Чакат теб“ има число или клетката за разхода е жълта, действай по тях.' },
  course_off_help: { en: 'The result misses the goal, and there are enough results to be sure it is not bad luck. If the column "Waiting for you" shows a number, open the client and decide. If it shows none, the desk has no safe step yet: open the client, read "Why nothing is proposed" and tell the account lead.', bg: 'Резултатът не покрива целта и резултатите са достатъчно, за да е сигурно, че не е лош късмет. Ако колоната „Чакат теб“ показва число, отвори клиента и реши. Ако не показва, бюрото още няма безопасна стъпка: отвори клиента, прочети „Защо няма предложение“ и кажи на отговорника за акаунта.' },
  course_unknown_help: { en: 'Too few results in the last 4 weeks to say anything honest.', bg: 'Твърде малко резултати за последните 4 седмици, за да кажем нещо честно.' },
  goalCpa: { en: 'Each {x} should cost at most {t}', bg: '{x} да струва най-много {t}' }, goalRoas: { en: 'Every €1 of ads should bring at least {t} of sales', bg: 'Всяко 1 € реклама да носи поне {t} продажби' },
  nowCpa: { en: '{a} per {x} (between {l} and {h})', bg: '{a} на {x} (между {l} и {h})' }, nowRoas: { en: '{a} of sales per €1 (between {l} and {h})', bg: '{a} продажби на 1 € (между {l} и {h})' },
  provisional: { en: 'Provisional goal — the account lead confirms it', bg: 'Временна цел — отговорникът за акаунта я потвърждава' },
  whyNothing: { en: 'Why nothing is proposed', bg: 'Защо няма предложение' }, whyNothingElse: { en: 'Why nothing else is proposed', bg: 'Защо няма други предложения' }, noRefusals: { en: 'Nothing was held back for this client.', bg: 'Нищо не е задържано за този клиент.' },
  projected: { en: 'heading for {p} of {plan}', bg: 'върви към {p} от {plan}' },
  trackTitle: { en: 'Track record of each kind of proposal', bg: 'Досегашни резултати по вид предложение' },
  trProposed: { en: 'Proposed', bg: 'Предложени' }, trApproved: { en: 'You said yes', bg: 'Каза „да“' }, trRefused: { en: 'You said no', bg: 'Каза „не“' },
  trConfirmed: { en: 'Measured: worked', bg: 'Измерено: проработи' }, trInconclusive: { en: 'Measured: can\'t tell yet', bg: 'Измерено: още не се знае' }, trContradicted: { en: 'Measured: did not work', bg: 'Измерено: не проработи' }, trRestored: { en: 'Fixed', bg: 'Оправено' },
  held: { en: '{n} smaller items are held back so today stays within {b} decisions', bg: '{n} по-малки неща са задържани, за да остане денят в рамките на {b} решения' },
  lang: { en: 'Български', bg: 'English' }, theme: { en: 'Dark theme', bg: 'Тъмна тема' }, themeToLight: { en: 'Light theme', bg: 'Светла тема' },
  step: { en: 'Step', bg: 'Стъпка' }, of: { en: 'of', bg: 'от' }, next: { en: 'Next', bg: 'Следващо' }, prev: { en: 'Previous', bg: 'Предишно' },
  decided: { en: 'Decided', bg: 'Решено' }, allDone: { en: 'That was the last one. The morning is done.', bg: 'Това беше последното. Сутринта е приключена.' },
  open: { en: 'Open', bg: 'Отвори' }, back: { en: 'Back', bg: 'Назад' },
  keys: { en: 'Keys: ↑ ↓ move · Enter open · A yes · N no · L later · U undo · E numbers', bg: 'Клавиши: ↑ ↓ движение · Enter отваряне · A да · N не · L по-късно · U отмяна · E числа' },
  outcomeTitle: { en: 'What happened after the change', bg: 'Какво стана след промяната' },
  waitingChange: { en: 'You said "I will do this" on {d}. The steps are below; the desk looks for the change at each morning check.', bg: 'Каза „Ще го направя“ на {d}. Стъпките са по-долу; бюрото търси промяната при всяка сутрешна проверка.' },
  measuring: { en: 'Change found on {d}. The result will be read on {r}, once late conversions have arrived.', bg: 'Промяната е открита на {d}. Резултатът ще се отчете на {r}, когато пристигнат закъснелите конверсии.' },
  colItem: { en: 'What', bg: 'Какво' }, colStatus: { en: 'Where it stands', bg: 'Докъде е стигнало' }, colResult: { en: 'Result', bg: 'Резултат' },
  sourceFail: { en: 'Data for {c} could not be read this morning ({s}). Nothing is proposed for this client until it can.', bg: 'Данните за {c} не можаха да се прочетат тази сутрин ({s}). Няма предложения за този клиент, докато това не се оправи.' },
  valueAssumption: { en: 'To put results into money, each one is counted at the most the goal lets us pay for it: for example, when the goal is at most €25 per enquiry, every enquiry counts as €25.', bg: 'За да се изразят резултатите в пари, всеки се брои за най-много, колкото целта позволява да платим за него: например при цел до 25 € на запитване всяко запитване се брои за 25 €.' },
};

export const REFUSE_REASONS: Record<string, T> = {
  client_asked_not_to: { en: 'The client asked us not to', bg: 'Клиентът поиска да не го правим' },
  already_done: { en: 'Already handled another way', bg: 'Вече е решено по друг начин' },
  term_is_relevant: { en: 'This search is something the client sells', bg: 'Това търсене е нещо, което клиентът продава' },
  client_approved_budget: { en: 'The client approved the higher budget', bg: 'Клиентът одобри по-високия бюджет' },
  evidence_not_convincing: { en: 'The evidence does not convince me', bg: 'Доказателството не ме убеждава' },
  client_accepts_cost: { en: 'The client knowingly accepts this cost', bg: 'Клиентът съзнателно приема тази цена' },
  wrong_timing: { en: 'Bad timing (promotion, season, holidays)', bg: 'Неподходящ момент (промоция, сезон, празници)' },
};

/** Glossary: a professional term never appears without its meaning one hover or click away. */
export const GLOSSARY: Record<string, { term: T; meaning: T; good?: T }> = {
  account_lead_short: { term: { en: 'the lead', bg: 'отговорника' }, meaning: { en: 'The colleague who is responsible for this client and talks to them. If you do not know who that is for a client, ask your team lead once and write it down.', bg: 'Колегата, който отговаря за този клиент и говори с него. Ако не знаеш кой е за даден клиент, попитай веднъж ръководителя на екипа и си го запиши.' } }, // the short form used after the first mention
  tag: { term: { en: 'tag', bg: 'таг' }, meaning: { en: 'A small piece of code on the client\'s website that tells Google Ads (or Analytics) when something happens, for example that an enquiry was sent. "The tag fires" means it sent that signal.', bg: 'Малко парче код на сайта на клиента, което съобщава на Google Ads (или Analytics), когато нещо се случи, например че е изпратено запитване. „Тагът се задейства“ значи, че е изпратил този сигнал.' } },
  tag_assistant: { term: { en: 'Tag Assistant', bg: 'Tag Assistant' }, meaning: { en: 'A free Google page (tagassistant.google.com) that shows which Google tags fire on a website while you use it. You only look; nothing is changed.', bg: 'Безплатна страница на Google (tagassistant.google.com), която показва кои тагове на Google се задействат на сайта, докато го ползваш. Само гледаш; нищо не се променя.' } },
  campaign_goals: { term: { en: 'campaign\'s goals', bg: 'целите на кампанията' }, meaning: { en: 'The conversion actions a campaign is set to count and bid for. You see them in the campaign: Settings → Goals. Only the account lead changes them.', bg: 'Действията за конверсия, които кампанията брои и по които наддава. Виждат се в кампанията: Settings → Goals. Само отговорникът за акаунта ги променя.' } },
  match_type: { term: { en: '"Match type"', bg: '„Match type“' }, meaning: { en: 'How closely a search must match a blocked search for the block to apply. "Exact match" blocks only that exact search; "Phrase match" and "Broad match" block more searches than intended.', bg: 'Колко точно търсенето трябва да съвпада с блокираното, за да важи блокирането. „Exact match“ блокира само точно това търсене; „Phrase match“ и „Broad match“ блокират повече търсения, отколкото искаме.' } },
  learning_status: { term: { en: '"Learning"', bg: '„Learning“' }, meaning: { en: 'A status Google shows for about a week after a bidding change, while automatic bidding settles. Results in that week swing and are not judged.', bg: 'Статус, който Google показва около седмица след промяна в наддаването, докато автоматичното наддаване се нагласи. Резултатите в тази седмица се колебаят и не се оценяват.' } },
  value_of_results: { term: { en: 'value of results', bg: 'стойност на резултатите' }, meaning: { en: 'Results turned into money: for a shop, the sales value; for enquiries, each one counted at the most the goal lets us pay for it (goal at most €25 per enquiry → each enquiry counts as €25). "Effect in money" is that value minus what was spent.', bg: 'Резултатите, превърнати в пари: при магазин — стойността на продажбите; при запитвания — всяко се брои за най-много, колкото целта позволява да платим (цел до 25 € на запитване → всяко запитване се брои за 25 €). „Ефект в пари“ е тази стойност минус похарченото.' } },
  primary_action: { term: { en: 'primary conversion action', bg: 'основно действие за конверсия' }, meaning: { en: 'A conversion action marked "Primary" in Goals → Conversions → Summary: its results are the ones Google Ads reports as conversions and bids for. A "Secondary" one is only shown for information.', bg: 'Действие за конверсия, отбелязано като „Primary“ в Goals → Conversions → Summary: неговите резултати Google Ads отчита като конверсии и за тях наддава. „Secondary“ се показва само за сведение.' } },
  primary_flag: { term: { en: '"Primary"', bg: '„Primary“' }, meaning: { en: 'In Goals → Conversions → Summary each conversion action is "Primary" (counted as a result and used by automatic bidding) or "Secondary" (only shown for information).', bg: 'В Goals → Conversions → Summary всяко действие за конверсия е „Primary“ (брои се като резултат и по него наддава Google) или „Secondary“ (показва се само за сведение).' } },
  target_roas: { term: { en: 'Target ROAS', bg: 'Target ROAS' }, meaning: { en: 'The sales value per €1 of ads that you ask Google to aim for, written as a percentage: €4 of sales per €1 is 400%.', bg: 'Стойността на продажбите на 1 € реклама, към която молиш Google да се стреми, записана като процент: 4 € продажби на 1 € е 400%.' } },
  portfolio: { term: { en: 'portfolio strategy', bg: 'портфейлна стратегия' }, meaning: { en: 'One bid strategy shared by several campaigns. Changing it changes all of them, so only the account lead decides.', bg: 'Една стратегия за наддаване, обща за няколко кампании. Промяната ѝ променя всички тях, затова решава само отговорникът за акаунта.' } },
  max_value: { term: { en: 'Maximize conversion value', bg: 'Maximize conversion value' }, meaning: { en: 'A Google bid strategy that aims for the most sales value within the budget. A "target return on ad spend" can be added to it.', bg: 'Стратегия на Google, която търси най-голяма стойност на продажбите в рамките на бюджета. Към нея може да се добави „target return on ad spend“.' } },
  max_conv: { term: { en: 'Maximize conversions', bg: 'Maximize conversions' }, meaning: { en: 'A Google bid strategy that aims for the most results within the budget. A "target cost per action" can be added to it.', bg: 'Стратегия на Google, която търси най-много резултати в рамките на бюджета. Към нея може да се добави „target cost per action“.' } },
  limited_budget: { term: { en: 'Limited by budget', bg: 'Limited by budget' }, meaning: { en: 'A campaign status in Google Ads: the campaign would be shown more often if its daily budget were higher.', bg: 'Статус на кампания в Google Ads: кампанията би се показвала по-често, ако дневният ѝ бюджет беше по-висок.' } },
  auto_bidding: { term: { en: 'automatic bidding', bg: 'автоматичното наддаване' }, meaning: { en: 'Google setting the price of each click by itself, from the results it sees counted. When results are not counted, it bids without knowing what works.', bg: 'Google сам определя цената на всеки клик според резултатите, които вижда преброени. Когато резултатите не се броят, той наддава, без да знае кое работи.' } },
  media_plan_doc: { term: { en: 'media plan', bg: 'медия плана' }, meaning: { en: 'The document agreed with the client: goal, monthly budget and what each campaign is for. The account lead keeps it. When there is one, the desk can read the goals from it; otherwise they are entered on each client\'s page.', bg: 'Документът, договорен с клиента: цел, месечен бюджет и за какво е всяка кампания. Пази го отговорникът за акаунта. Когато има такъв, бюрото може да чете целите от него; иначе те се въвеждат на страницата на всеки клиент.' } },
  account_lead: { term: { en: 'account lead', bg: 'отговорника за акаунта' },
    meaning: { en: 'The colleague who is responsible for this client and talks to them. If you do not know who that is for a client, ask your team lead once and write it down.', bg: 'Колегата, който отговаря за този клиент и говори с него. Ако не знаеш кой е за даден клиент, попитай веднъж ръководителя на екипа и си го запиши.' } },
  conversion: { term: { en: 'conversion', bg: 'конверсия' },
    meaning: { en: 'One result the client pays for: a sent enquiry form or a finished order. Example: a visitor fills in the contact form after clicking an ad — that is one conversion.', bg: 'Един резултат, за който клиентът плаща: изпратено запитване или завършена поръчка. Пример: посетител попълва формата за контакт след клик на реклама — това е една конверсия.' },
    good: { en: 'More is better.', bg: 'Повече е по-добре.' } },
  conversion_action: { term: { en: 'conversion action', bg: 'действие за конверсия' },
    meaning: { en: 'The setting in Google Ads that counts results. If it is switched off, results still happen on the website but Google Ads no longer sees them.', bg: 'Настройката в Google Ads, която брои резултатите. Ако е изключена, резултатите на сайта продължават, но Google Ads вече не ги вижда.' } },
  cpa: { term: { en: 'cost per conversion', bg: 'цена на конверсия' },
    meaning: { en: 'Money spent divided by results. Example: €200 spent and 10 enquiries = €20 per enquiry.', bg: 'Похарчените пари, разделени на резултатите. Пример: 200 € разход и 10 запитвания = 20 € на запитване.' },
    good: { en: 'Lower is better. Normal for a client is at or below the goal.', bg: 'По-ниско е по-добре. Нормално за клиента е на или под целта.' } },
  roas: { term: { en: 'sales per €1 of ads', bg: 'продажби на 1 € реклама' },
    meaning: { en: 'Sales value divided by ad spend. Example: €1,000 of orders from €250 of ads = €4 of sales per €1.', bg: 'Стойността на продажбите, разделена на разхода за реклама. Пример: 1000 € поръчки от 250 € реклама = 4 € продажби на 1 €.' },
    good: { en: 'Higher is better. Normal for a client is at or above the goal.', bg: 'По-високо е по-добре. Нормално за клиента е на или над целта.' } },
  daily_budget: { term: { en: 'daily budget', bg: 'дневен бюджет' },
    meaning: { en: 'The average amount a campaign may spend per day. Google may spend up to twice that on a single day, but not more than about 30 times the daily amount in a month.', bg: 'Средната сума, която една кампания може да харчи на ден. Google може да похарчи до двойно в отделен ден, но не повече от около 30 пъти дневната сума за месец.' } },
  search_term: { term: { en: 'search term', bg: 'търсена фраза' },
    meaning: { en: 'The exact words a person typed into Google before clicking the ad.', bg: 'Точните думи, които човек е написал в Google, преди да кликне на рекламата.' } },
  negative_keyword: { term: { en: 'negative keyword', bg: 'отрицателна ключова дума' },
    meaning: { en: 'A word or phrase you tell Google NOT to show the ads for. In square brackets, like [free sofa], it blocks only that exact search.', bg: 'Дума или фраза, за която казваш на Google да НЕ показва рекламите. В квадратни скоби, например [безплатен диван], спира само точно това търсене.' } },
  disapproved: { term: { en: 'rejected', bg: 'отхвърлена' },
    meaning: { en: 'Google checked the ad and refuses to show it, for example because the page it leads to does not open.', bg: 'Google е проверил рекламата и отказва да я показва, например защото страницата, към която води, не се отваря.' } },
  range: { term: { en: 'range', bg: 'диапазон' },
    meaning: { en: 'Small numbers jump around by chance. Instead of one figure we show the limits the true value lies between 9 times out of 10.', bg: 'Малките числа скачат случайно. Вместо една цифра показваме границите, между които истинската стойност попада в 9 от 10 случая.' } },
  lost_to_budget: { term: { en: 'searches missed for lack of budget', bg: 'търсения, изпуснати заради бюджета' },
    meaning: { en: 'The share of times the ad could have been shown but was not, because the day\'s budget was already used up. Example: 30% means roughly 3 of every 10 suitable searches were missed.', bg: 'Делът на случаите, в които рекламата е можела да се покаже, но не е, защото бюджетът за деня вече е бил изчерпан. Пример: 30% значи, че са изпуснати около 3 от всеки 10 подходящи търсения.' },
    good: { en: 'Lower is better.', bg: 'По-ниско е по-добре.' } },
  media_plan: { term: { en: 'agreed budget', bg: 'договорен бюджет' },
    meaning: { en: 'The monthly amount agreed for this client: entered with the goal on the client\'s page, or taken from the media plan.', bg: 'Месечната сума, договорена за този клиент: въведена заедно с целта на страницата му или взета от медия плана.' } },
  learning: { term: { en: 'learning period', bg: 'период на учене' },
    meaning: { en: 'After some changes Google\'s automatic bidding needs about a week to settle. Results in that week are not a fair picture.', bg: 'След някои промени автоматичното наддаване на Google има нужда от около седмица, за да се успокои. Резултатите през тази седмица не са честна картина.' } },
  late_conversions: { term: { en: 'late conversions', bg: 'закъснели конверсии' },
    meaning: { en: 'People often click today and enquire or buy days later. Google adds that result to the day of the click, so the most recent days always look worse than they will end up.', bg: 'Хората често кликат днес, а запитват или купуват дни по-късно. Google добавя резултата към деня на клика, затова последните дни винаги изглеждат по-зле, отколкото ще се окажат.' } },
  impression: { term: { en: 'times shown', bg: 'показвания' },
    meaning: { en: 'How many times the ad appeared on someone\'s screen.', bg: 'Колко пъти рекламата се е появила на нечий екран.' } },
};

function fill(s: string, v: Record<string, string | number>): string { return s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? '')); }
export function ui(key: string, lang: Lang, v: Record<string, string | number> = {}): string { return fill(pick(UI[key]!, lang), v); }

const RESULT: Record<string, Record<'one' | 'many' | 'none' | 'noneCounted' | 'a' | 'did' | 'each', T>> = {
  leadgen: { one: { en: 'enquiry', bg: 'запитване' }, many: { en: 'enquiries', bg: 'запитвания' }, none: { en: 'no enquiries have', bg: 'нито едно запитване' },
    noneCounted: { en: 'no enquiries counted', bg: 'преброено нито едно запитване' },
    a: { en: 'an enquiry', bg: 'едно запитване' }, did: { en: 'sent an enquiry', bg: 'е изпратил запитване' }, each: { en: 'enquiry', bg: 'Всяко запитване' } },
  ecommerce: { one: { en: 'order', bg: 'поръчка' }, many: { en: 'orders', bg: 'поръчки' }, none: { en: 'no orders have', bg: 'нито една поръчка' },
    noneCounted: { en: 'no orders counted', bg: 'преброена нито една поръчка' },
    a: { en: 'an order', bg: 'една поръчка' }, did: { en: 'placed an order', bg: 'е направил поръчка' }, each: { en: 'order', bg: 'Всяка поръчка' } },
};
export function resultWords(vertical: string, lang: Lang) { const R = RESULT[vertical] ?? RESULT.leadgen!; return { one: R.one[lang], many: R.many[lang], none: R.none[lang], noneCounted: R.noneCounted[lang], a: R.a[lang], did: R.did[lang], each: R.each[lang] }; }

const METRIC: Record<string, T> = {
  conversions: { en: 'Results counted', bg: 'Преброени резултати' }, primary_conversion_actions: { en: 'Result counters switched on as "Primary"', bg: 'Броячи на резултати, включени като „Primary“' }, clicks: { en: 'Clicks', bg: 'Кликове' }, cost: { en: 'Money spent', bg: 'Похарчени пари' },
  expected_conversions: { en: 'Results we would expect, cautiously', bg: 'Резултати, които бихме очаквали, предпазливо' }, site_key_events: { en: 'Results counted by the website (Google Analytics)', bg: 'Резултати, преброени от сайта (Google Analytics)' },
  conversion_action_status: { en: 'Status of the result counter', bg: 'Статус на брояча на резултати' }, ad_approval: { en: 'Google\'s decision on the ad', bg: 'Решение на Google за рекламата' },
  impressions_per_day: { en: 'Times shown per day, now', bg: 'Показвания на ден, сега' }, impressions_per_day_usual: { en: 'Times shown per day, usually', bg: 'Показвания на ден, обикновено' },
  expected_gain: { en: 'Expected gain per month', bg: 'Очаквана полза на месец' },
  month_spend_so_far: { en: 'Spend so far this month', bg: 'Разход досега този месец' }, results_pace: { en: 'Results per day, last 4 weeks', bg: 'Резултати на ден, последните 4 седмици' },
  month_projected_results: { en: 'Where this month\'s results are heading', bg: 'Накъде вървят резултатите за месеца' }, suggested_target: { en: 'Suggested goal', bg: 'Предложена цел' }, suggested_monthly_budget: { en: 'Suggested monthly budget', bg: 'Предложен месечен бюджет' },
  conversion_value: { en: 'Sales value', bg: 'Стойност на продажбите' },
  month_projected_spend: { en: 'Where this month\'s spend is heading', bg: 'Накъде върви разходът за месеца' }, month_plan: { en: 'Agreed monthly budget', bg: 'Договорен месечен бюджет' },
  spend_per_day_now: { en: 'Spend per day, now', bg: 'Разход на ден, сега' }, spend_per_day_before: { en: 'Spend per day, before', bg: 'Разход на ден, преди' },
  lost_to_budget: { en: 'Searches missed for lack of budget', bg: 'Търсения, изпуснати заради бюджета' }, cost_per_conversion: { en: 'Cost per result', bg: 'Цена на резултат' }, revenue_per_cost: { en: 'Sales per €1 of ads', bg: 'Продажби на 1 € реклама' },
  term_clicks: { en: 'Clicks from this search', bg: 'Кликове от това търсене' }, term_cost: { en: 'Money spent on this search', bg: 'Пари, похарчени за това търсене' }, term_conversions: { en: 'Results from this search', bg: 'Резултати от това търсене' },
  month_run_rate_after: { en: 'Whole account per month after the raise', bg: 'Целият акаунт на месец след увеличението' },
  new_bid_target: { en: 'New target to aim for', bg: 'Нова цел, към която да се стреми' },
  usual_conversion_rate: { en: 'Usual share of clicks that become results', bg: 'Обичаен дял кликове, които стават резултати' }, conversions_needed_at_goal: { en: 'Results needed to meet the goal', bg: 'Резултати, нужни за покриване на целта' },
};
export function evidenceRow(t: Trace, lang: Lang): { metric: string; value: string; period: string; how: string; from: string } {
  const F = formatters(lang);
  const value = typeof t.value === 'string' ? (lang === 'bg' ? t.value.replace(/\bdisapproved\b/i, 'отхвърлена').replace(/: removed$/, ': премахнато').replace(/: hidden$/, ': скрито').replace(/: enabled$/, ': включено') : t.value) : t.unit === 'eur' ? F.moneyExact(t.value) : t.unit === 'ratio' ? (Math.round(t.value * 100) / 100).toLocaleString(lang === 'bg' ? 'bg-BG' : 'en-GB', { minimumFractionDigits: 2 }) : t.unit === 'share' ? `${(Math.round(t.value * 1000) / 10).toLocaleString(lang === 'bg' ? 'bg-BG' : 'en-GB')}%` : F.num(t.value);
  return { metric: METRIC[t.metric] ? pick(METRIC[t.metric]!, lang) : t.metric, value, period: t.from === t.to ? F.date(t.from) : `${F.dateShort(t.from)} – ${F.dateShort(t.to)}`, how: t.formula, from: t.query };
}

const KIND: Record<string, T> = {
  tracking_stopped: { en: 'Results stopped being counted', bg: 'Резултатите спряха да се броят' }, tracking_missing: { en: 'Nothing is set up to count results', bg: 'Нищо не е настроено да брои резултати' }, ads_disapproved: { en: 'Ad rejected by Google', bg: 'Реклама, отхвърлена от Google' },
  budget_overpace: { en: 'Spending above the agreed budget', bg: 'Разход над договорения бюджет' }, budget_limited_winner: { en: 'Good campaign short of budget', bg: 'Добра кампания с недостатъчен бюджет' },
  wasted_search_term: { en: 'Search that costs money and brings nothing', bg: 'Търсене, което струва пари и не носи нищо' }, campaign_over_target: { en: 'Campaign more expensive than the goal', bg: 'Кампания, по-скъпа от целта' },
  goal: { en: 'Goal', bg: 'Цел' }, source: { en: 'Data', bg: 'Данни' },
};
export function kindName(kind: string, lang: Lang): string { return KIND[kind] ? pick(KIND[kind]!, lang) : kind; }

/** Names are data: cut if very long, and never empty (an emptied name falls back to its id). */
export const clipName = (x: string) => (x.length > 160 ? x.slice(0, 159) + '…' : x);
/** "1 day" / "1 ден", never "1 days". */
const dayWord = (n: number, lang: Lang, more = false) => lang === 'en' ? `${n}${more ? ' more' : ''} ${n === 1 ? 'day' : 'days'}` : `${n} ${n === 1 ? 'ден' : 'дни'}`;
/** The "Counting? Check" box as parts: what is going on, the test as numbered steps, and what happens otherwise. */
export function watchParts(r: Refusal, lang: Lang): { lead: string; steps: string[]; after: string } {
  const en = lang === 'en', F = formatters(lang), f = r.facts, long = Number(f.zeroDays) >= 14;
  return en ? {
    lead: `No results counted for ${dayWord(Number(f.zeroDays), 'en')} (last on ${F.date(String(f.lastDate))}); about ${F.num(Number(f.expected))} would usually have been counted by now. That is unusual but can still be chance, so this is not certain to be a fault yet.${long ? ' It has lasted over two weeks: tell the account lead today.' : ''}`,
    // a test sent without an ad click is never a Google Ads conversion: check that the tag fires, not the conversion count
    steps: ['In your browser open tagassistant.google.com, click "Add domain", type the client\'s website address and click "Connect". The website opens in a new tab.', 'In that new tab send one enquiry through the form with "TEST — please ignore" in the message; you should land on the thank-you page. For a shop: go through checkout only up to the payment step and do not pay — any test purchase is arranged by the account lead with the client.', 'Go back to the Tag Assistant tab. In the list on the left click the thank-you page (for a shop, the last checkout page). Under "Tags fired" find "Google Ads" and, inside it, an event named "conversion". It will not appear under Conversions in Google Ads, because the test came without an ad click — that is normal.', 'Tell the account lead what you saw: "the conversion tag fires" or "it does not fire". If you are not sure, send the lead a screenshot of the Tag Assistant tab.'],
    after: `If you do nothing, in about ${dayWord(Number(f.moreDays), 'en', true)} the desk decides on its own whether counting has stopped; if it has, a "Broken" card appears on Today.`,
  } : {
    lead: `От ${dayWord(Number(f.zeroDays), 'bg')} не е отчетен нито един резултат (последният е на ${F.date(String(f.lastDate))}); обикновено досега биха се отчели около ${F.num(Number(f.expected))}. Това е необичайно, но още може да е случайност, затова още не е сигурно, че е повреда.${long ? ' Продължава повече от две седмици: кажи на отговорника за акаунта още днес.' : ''}`,
    steps: ['В браузъра отвори tagassistant.google.com, кликни „Add domain“, напиши адреса на сайта на клиента и кликни „Connect“. Сайтът се отваря в нов раздел.', 'В този нов раздел изпрати едно запитване през формата с текст „ТЕСТ — моля, не обръщайте внимание“; трябва да стигнеш до страницата „Благодарим“. При магазин: мини през поръчката само до стъпката за плащане и не плащай — всяка тестова покупка урежда отговорникът за акаунта с клиента.', 'Върни се в раздела на Tag Assistant. В списъка вляво кликни страницата „Благодарим“ (при магазин — последната страница на поръчката). Под „Tags fired“ намери „Google Ads“ и в него събитие с име „conversion“. То няма да се появи в Conversions в Google Ads, защото тестът е без клик по реклама — това е нормално.', 'Кажи на отговорника за акаунта какво видя: „тагът за конверсия се задейства“ или „не се задейства“. Ако не си сигурен, изпрати му снимка на екрана на раздела с Tag Assistant.'],
    after: `Ако не направиш нищо, след около ${dayWord(Number(f.moreDays), 'bg')} бюрото само ще реши дали броенето е спряло; ако е, в „Днес“ се появява карта „Счупено“.`,
  };
}
export function refusalText(r: Refusal, names: Record<string, string>, lang: Lang): string {
  const en = lang === 'en', F = formatters(lang), f = r.facts, nm = r.campaignId ? clipName(names[r.campaignId] || r.campaignId) : '', cName = r.campaignId ? (en ? `"${nm}"` : `„${nm}“`) : '';
  // a search is named by its own words, with its campaign after it: the reader looks for the search, not the campaign
  const camp = typeof f.term === 'string' && f.term ? (en ? `the search "${f.term}" in ${cName}` : `търсенето „${f.term}“ в ${cName}`) : cName;
  const what = kindName(r.check, lang);
  switch (r.reasonKey) {
    case 'within_noise': return en ? `${what}${camp ? ' — ' + camp : ''}: the numbers point that way, but the difference could still be chance. More days of data will settle it; nothing to do now.` : `${what}${camp ? ' — ' + camp : ''}: числата сочат натам, но разликата още може да е случайна. Още дни данни ще го решат; сега няма какво да се прави.`;
    case 'too_few_conversions': return en ? `${what} — ${camp}: only ${F.int(Number(f.conversions))} results so far; at least ${F.int(Number(f.need))} are needed before a fair comparison with the goal.` : `${what} — ${camp}: засега само ${F.int(Number(f.conversions))} резултата; нужни са поне ${F.int(Number(f.need))} за честно сравнение с целта.`;
    case 'learning': return en ? `${what} — ${camp}: Google's automatic bidding is still settling after a change. Results in this period are not a fair picture, so we wait.` : `${what} — ${camp}: автоматичното наддаване на Google още се успокоява след промяна. Резултатите в този период не са честна картина, затова чакаме.`;
    case 'would_exceed_plan': return en ? `${what} — ${camp}: more budget would help, but it would take the month above the agreed ${F.money(Number(f.plan))}. Tell the account lead; the lead asks the client for more budget.` : `${what} — ${camp}: повече бюджет би помогнал, но месецът би надхвърлил договорените ${F.money(Number(f.plan))}. Кажи на отговорника за акаунта; той иска повече бюджет от клиента.`;
    case 'tracking_watch': return en
      ? `Counting may have stopped — no results counted for ${dayWord(Number(f.zeroDays), 'en')} (last on ${F.date(String(f.lastDate))}); about ${F.num(Number(f.expected))} would usually have been counted by now. That is unusual but can still be chance, so this is not certain to be a fault yet.${Number(f.zeroDays) >= 14 ? ' It has lasted over two weeks: tell the account lead today.' : ''} To settle it: send one test enquiry through the website form yourself, with "TEST — please ignore" in the message, and tell the account lead you sent it (for a shop, a test order only after the lead agrees); then the next day open Google Ads → Goals → Conversions → Summary and check that it was counted. If it was not, tell the lead. Otherwise the desk decides on its own in about ${dayWord(Number(f.moreDays), 'en', true)}.`
      : `Броенето може да е спряло — от ${dayWord(Number(f.zeroDays), 'bg')} не е отчетен нито един резултат (последният е на ${F.date(String(f.lastDate))}); обикновено досега биха се отчели около ${F.num(Number(f.expected))}. Това е необичайно, но още може да е случайност, затова още не е сигурно, че е повреда.${Number(f.zeroDays) >= 14 ? ' Продължава повече от две седмици: кажи на отговорника за акаунта още днес.' : ''} За да се изясни: изпрати сам едно тестово запитване през формата на сайта с текст „ТЕСТ — моля, не обръщайте внимание“ и кажи на отговорника за акаунта, че е изпратено (при магазин — тестова поръчка само след съгласие на отговорника); а на другия ден отвори Google Ads → Goals → Conversions → Summary и провери дали е отчетен. Ако не е, кажи на отговорника. Иначе бюрото само ще прецени след още около ${dayWord(Number(f.moreDays), 'bg')}.`;
    case 'tracking_broken': return en ? `${what}${camp ? ' — ' + camp : ''}: not judged while results are not being counted. The counting item is on Today or in Followed actions.` : `${what}${camp ? ' — ' + camp : ''}: не се оценява, докато резултатите не се броят. Елементът за броенето е в „Днес“ или в „Проследени действия“.`;
    case 'source_failed': return en ? `Data could not be read this morning (${String(f.source)}). Nothing is proposed until it can.` : `Данните не можаха да се прочетат тази сутрин (${String(f.source)}). Няма предложения, докато това не се оправи.`;
    case 'value_too_small': return en ? `${what}${camp ? ' — ' + camp : ''}: real, but worth only about ${F.money(Number(f.value))} a month — below the ${F.money(Number(f.min))} that earns a place on your desk.` : `${what}${camp ? ' — ' + camp : ''}: реално е, но струва само около ${F.money(Number(f.value))} на месец — под ${F.money(Number(f.min))}, които заслужават място на бюрото ти.`;
    case 'no_goal': return en ? 'This client has no goal yet, so nothing can be judged against one. See "Goal" above.' : 'Този клиент още няма цел, затова нищо не може да се сравни с нея. Виж „Цел“ по-горе.';
    case 'brand_needs_lead': return en ? `${what} — ${camp}: this is the campaign for the client's own name and it costs about ${F.num(Number(f.timesOver))} times what the goal allows. That is unusual and usually means something else is wrong. Tell the account lead; there is no simple step for this one.` : `${what} — ${camp}: това е кампанията за собственото име на клиента и струва около ${F.num(Number(f.timesOver))} пъти повече, отколкото целта позволява. Това е необичайно и обикновено значи, че нещо друго не е наред. Кажи на отговорника за акаунта; за това няма проста стъпка.`;
    case 'too_few_for_target': return en ? `${what} — ${camp}: clearly over the goal, but with only ${F.int(Number(f.conversions))} results a bid target would starve it (at least ${F.int(Number(f.need))} are needed). Tell the account lead: the keywords, the search terms or the page need a look.` : `${what} — ${camp}: явно над целта, но само с ${F.int(Number(f.conversions))} резултата цел на наддаването би я спряла (нужни са поне ${F.int(Number(f.need))}). Кажи на отговорника за акаунта: ключовите думи, търсените фрази или страницата имат нужда от преглед.`;
    case 'brand_term': return en ? `Search "${String(f.term)}" — ${cName}: ${F.int(Number(f.clicks))} clicks and no results. The search contains the client's own name, or it is in the campaign for that name: people who search the name are often existing customers on their way to the site. Do not block it; mention it to the account lead.` : `Търсене „${String(f.term)}“ — ${cName}: ${F.int(Number(f.clicks))} клика и нито един резултат. Търсенето съдържа името на клиента или е в кампанията за това име: хората, които търсят името, често са настоящи клиенти на път към сайта. Не го блокирай; спомени го на отговорника за акаунта.`;
    case 'buying_intent': return en ? `Search "${String(f.term)}" — ${cName}: ${F.int(Number(f.clicks))} clicks and no results, but these people want to buy. Do not block it. The page, the price or the stock is the likelier problem — tell the account lead.` : `Търсене „${String(f.term)}“ — ${cName}: ${F.int(Number(f.clicks))} клика и нито един резултат, но тези хора искат да купят. Не го спирай. По-вероятният проблем е в страницата, цената или наличността — кажи на отговорника за акаунта.`;
    case 'one_change_at_a_time': return en ? `${what} — ${camp}: also over the goal, but a wasted search is being fixed there first. One change at a time, so each effect can be measured.` : `${what} — ${camp}: също е над целта, но там първо се оправя изхабено търсене. По една промяна наведнъж, за да може всеки ефект да се измери.`;
    case 'own_raise': return '';
    case 'over_plan_but_efficient': return en ? `${camp}: spend is up, but no single recent jump in this campaign explains the month going over the plan, so there is no budget step for it. See the note at the top of this page.` : `${camp}: разходът е по-висок, но никой скорошен скок в тази кампания не обяснява сам защо месецът минава плана, затова за нея няма стъпка за бюджета. Виж бележката в горната част на страницата.`;
  }
}

export function outcomeText(o: Outcome, lang: Lang, vertical: string, kind = ''): { verdict: string; lines: string[] } {
  const en = lang === 'en', F = formatters(lang), many = resultWords(vertical, lang).many;
  if (o.kind === 'restored' && kind === 'budget_overpace') return { verdict: en ? 'Worked for that month: spend came back within the budget' : 'Проработи за онзи месец: разходът се върна в бюджета', lines: [en ? 'After the change, daily spend came down to the new daily budget. This is about the month of the change only. Each month is judged on its own: if this month is over the plan again, the Clients page shows it and the desk makes a new card.' : 'След промяната дневният разход слезе до новия дневен бюджет. Това се отнася само за месеца на промяната. Всеки месец се преценява отделно: ако и този месец е над плана, страницата „Клиенти“ го показва и бюрото прави нова карта.'] };
  if (o.kind === 'restored') return { verdict: en ? 'Fixed' : 'Оправено', lines: [en ? 'What the card was about is back to normal (results are counted, the ad is shown, or daily spend is back to the budget).' : 'Това, за което беше картата, отново е нормално (резултатите се броят, рекламата се показва или дневният разход е в рамките на бюджета).'] };
  if (o.kind === 'not_restored') return { verdict: en ? 'Not fixed yet' : 'Още не е оправено', lines: [en ? 'The change was made, but the problem is still there. Open the steps again and read "If something looks different".' : 'Промяната е направена, но проблемът още е налице. Отвори пак стъпките и прочети „Ако нещо изглежда различно“.'] };
  const verdict = o.verdict === 'confirmed' ? (en ? 'Worked' : 'Проработи') : o.verdict === 'contradicted' ? (en ? 'Did not work' : 'Не проработи') : o.final ? (en ? 'Change made — cannot tell if it helped' : 'Промяната е направена — не може да се каже дали е помогнала') : (en ? 'Change made — effect not measurable yet' : 'Промяната е направена — ефектът още не може да се измери');
  const m = (x: number) => F.money(Math.abs(x)), c = (x: number) => F.num(Math.abs(x));
  // each line says the direction in words, so a minus sign is never left to interpretation
  const span = (lo: number, hi: number, f: (x: number) => string, down: string, up: string) => lo < 0 && hi > 0 ? (en ? `somewhere between ${f(lo)} ${down} and ${f(hi)} ${up}` : `някъде между ${f(lo)} ${down} и ${f(hi)} ${up}`)
    : (en ? `between ${f(Math.min(Math.abs(lo), Math.abs(hi)))} and ${f(Math.max(Math.abs(lo), Math.abs(hi)))} ${hi <= 0 ? down : up}` : `между ${f(Math.min(Math.abs(lo), Math.abs(hi)))} и ${f(Math.max(Math.abs(lo), Math.abs(hi)))} ${hi <= 0 ? down : up}`);
  const [cl, cm, ch] = o.cost!, [kl, km, kh] = o.conversions!;
  const lines = [
    en ? `Spend per month: about ${m(cm)} ${cm <= 0 ? 'less' : 'more'} (${span(cl, ch, m, 'less', 'more')}).` : `Разход на месец: около ${m(cm)} ${cm <= 0 ? 'по-малко' : 'повече'} (${span(cl, ch, m, 'по-малко', 'повече')}).`,
    en ? `${many[0]!.toUpperCase() + many.slice(1)} per month: about ${c(km)} ${km < 0 ? 'fewer' : 'more'} (${span(kl, kh, c, 'fewer', 'more')}).` : `${many[0]!.toUpperCase() + many.slice(1)} на месец: около ${c(km)} ${km < 0 ? 'по-малко' : 'повече'} (${span(kl, kh, c, 'по-малко', 'повече')}).`,
    en ? `Together, in money: ${o.mid! >= 0 ? 'a gain' : 'a loss'} of about ${m(o.mid!)} a month (${span(o.low!, o.high!, m, 'loss', 'gain')}).` : `Общо, в пари: ${o.mid! >= 0 ? 'полза' : 'загуба'} от около ${m(o.mid!)} на месец (${span(o.low!, o.high!, m, 'загуба', 'полза')}).`,
    o.verdict === 'inconclusive' ? (en ? 'The range runs from a loss to a gain, so it is too early to be sure. This is normal for small accounts; nothing more is needed from you.' : 'Диапазонът е от загуба до полза, затова е рано да сме сигурни. Това е нормално за малки акаунти; от теб не се иска нищо повече.') : '',
    o.final ? ui('readFinal', lang) : ui('readAgain', lang),
    en ? `Compared ${F.dateShort(o.postFrom!)} – ${F.dateShort(o.postTo!)} with ${F.dateShort(o.preFrom!)} – ${F.dateShort(o.preTo!)}.` : `Сравнени са ${F.dateShort(o.postFrom!)} – ${F.dateShort(o.postTo!)} с ${F.dateShort(o.preFrom!)} – ${F.dateShort(o.preTo!)}.`,
  ].filter(Boolean);
  return { verdict, lines };
}

/**
 * Where the first glossary term starts in a text, allowing the forms a sentence needs: Bulgarian definite
 * and plural endings ("конверсия" → "конверсията", "конверсии", "конверсиите"; "закъснели" → "закъснелите")
 * and English plurals. Whole words only, so "set" never matches inside "settings". Longest term wins at a place.
 */
const termRes = new Map<string, RegExp>();
function termRe(w: string, lang: Lang): RegExp {
  const key = lang + '|' + w; const hit = termRes.get(key); if (hit) return hit;
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const word = (x: string) => {
    if (!/^\p{L}+$/u.test(x)) return esc(x);
    if (lang === 'en') return esc(x) + '(?:s|es)?';
    const stem = /[яа]$/u.test(x) ? x.slice(0, -1) : x;
    return `(?:${esc(x)}|${esc(stem)})(?:та|то|те|ът|ят|а|я|и|ите|ия|ии|иите|ове|овете)?`;
  };
  const re = new RegExp(`(?<![\\p{L}\\d])${w.split(/(\s+)/).map((part) => (/^\s+$/.test(part) ? '\\s+' : word(part))).join('')}(?![\\p{L}\\d])`, 'iu');
  termRes.set(key, re); return re;
}
export function findTerm(text: string, lang: Lang): { i: number; k: string; len: number } | null {
  let best: { i: number; k: string; len: number } | null = null;
  for (const k of Object.keys(GLOSSARY)) {
    const m = termRe(GLOSSARY[k]!.term[lang], lang).exec(text);
    if (m && (!best || m.index < best.i || (m.index === best.i && m[0].length > best.len))) best = { i: m.index, k, len: m[0].length };
  }
  return best;
}
