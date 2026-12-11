/**
 * All words the interface shows, in English and Bulgarian. Pure functions: (item, language) -> text.
 * Numbers come only from `facts`, `value` and `outcome`, which the engine computed; nothing here
 * calculates or invents a figure. External text (client, campaign, search term names) is inserted
 * as plain text by the renderer, never as markup.
 */
import type { Item, Outcome } from '../engine/desk';
import type { Proposal, Refusal, Trace } from '../engine/types';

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
    num: (x: number) => num.format(x), int: (x: number) => int.format(Math.round(x)),
    pct: (share: number) => `${int.format(Math.round(share * 100))}%`,
    date: (iso: string) => (iso ? date.format(d(iso)) : ''), dateShort: (iso: string) => (iso ? dateShort.format(d(iso)) : ''),
  };
}

type T = Record<Lang, string>;
const pick = (t: T, lang: Lang) => t[lang];

/** Interface labels. */
export const UI: Record<string, T> = {
  appName: { en: 'Decision desk', bg: 'Бюро за решения' },
  navToday: { en: 'Today', bg: 'Днес' }, navClients: { en: 'Clients', bg: 'Клиенти' },
  navFollowed: { en: 'Followed actions', bg: 'Проследени действия' }, navSettings: { en: 'Settings', bg: 'Настройки' },
  syntheticBanner: { en: 'Practice data: these accounts are invented. No real client is shown.', bg: 'Учебни данни: тези акаунти са измислени. Не се показва реален клиент.' },
  quiet: { en: 'Nothing needs you today. All {n} accounts were checked this morning.', bg: 'Днес нищо не чака твоето решение. Всичките {n} акаунта са проверени тази сутрин.' },
  needsYou: { en: '{n} decisions wait for you today', bg: '{n} решения те чакат днес' },
  needsYou1: { en: '1 decision waits for you today', bg: '1 решение те чака днес' },
  ofWhichBroken: { en: '{n} of them: something is broken — do these first', bg: 'от тях {n}: нещо е счупено — започни с тях' },
  sinceLast: { en: 'Since yesterday: {a} new · {b} changes you made were found in the accounts · {c} results measured', bg: 'От вчера: {a} нови · {b} твои промени са открити в акаунтите · {c} измерени резултата' },
  broken: { en: 'Broken — fix first', bg: 'Счупено — оправи първо' }, opportunity: { en: 'Opportunity', bg: 'Възможност' },
  worth: { en: 'Worth about {mid} a month', bg: 'Струва около {mid} на месец' },
  worthRange: { en: 'most likely between {low} and {high}', bg: 'най-вероятно между {low} и {high}' },
  whyTitle: { en: 'Why we think so', bg: 'Защо мислим така' }, sayTitle: { en: 'How to say it to the client', bg: 'Как да го кажеш на клиента' },
  doTitle: { en: 'What to do — step by step', bg: 'Какво да направиш — стъпка по стъпка' },
  menuNote: { en: 'Menu names are written as Google Ads shows them in English.', bg: 'Имената на менютата са както ги показва Google Ads на английски.' },
  afterTitle: { en: 'What you should see afterwards', bg: 'Какво трябва да видиш след това' },
  wrongTitle: { en: 'If something looks different', bg: 'Ако нещо изглежда различно' },
  undoTitle: { en: 'How to undo it', bg: 'Как да го върнеш' },
  changesTitle: { en: 'What will change', bg: 'Какво ще се промени' }, staysTitle: { en: 'What stays the same', bg: 'Какво остава същото' },
  nothingTitle: { en: 'If nothing is done', bg: 'Ако не се направи нищо' },
  checkTitle: { en: 'How we will check it worked', bg: 'Как ще проверим дали е проработило' },
  effort: { en: 'Takes about {n} minutes', bg: 'Отнема около {n} минути' },
  approve: { en: 'I will do this', bg: 'Ще го направя' }, approveHelp: { en: 'The desk never changes the account. You make the change by hand; the desk then looks for it and measures the result.', bg: 'Бюрото никога не променя акаунта. Ти правиш промяната на ръка; после бюрото я открива и измерва резултата.' },
  refuse: { en: 'No — with a reason', bg: 'Не — с причина' }, defer: { en: 'Ask me again in a week', bg: 'Попитай ме пак след седмица' }, undo: { en: 'Undo my decision', bg: 'Отмени решението ми' },
  refuseTitle: { en: 'Why not? Your reason teaches the desk.', bg: 'Защо не? Причината ти учи бюрото.' },
  evidence: { en: 'Show the numbers behind this', bg: 'Покажи числата зад това' }, hideEvidence: { en: 'Hide the numbers', bg: 'Скрий числата' },
  evMetric: { en: 'What was measured', bg: 'Какво е измерено' }, evValue: { en: 'Value', bg: 'Стойност' }, evPeriod: { en: 'Period', bg: 'Период' }, evHow: { en: 'How it was calculated', bg: 'Как е изчислено' }, evFrom: { en: 'Read from', bg: 'Прочетено от' },
  stFact: { en: 'A fact read from the account', bg: 'Факт, прочетен от акаунта' }, stStrong: { en: 'Strong evidence', bg: 'Силно доказателство' }, stModerate: { en: 'Good evidence', bg: 'Добро доказателство' },
  stFactHelp: { en: 'This is not an estimate. The account itself says so.', bg: 'Това не е оценка. Самият акаунт го показва.' },
  stStrongHelp: { en: 'If nothing were wrong, numbers like these would appear by chance less than once in a thousand times.', bg: 'Ако всичко беше наред, такива числа биха се появили случайно по-рядко от веднъж на хиляда пъти.' },
  stModerateHelp: { en: 'If nothing were wrong, numbers like these would appear by chance less than once in a hundred times.', bg: 'Ако всичко беше наред, такива числа биха се появили случайно по-рядко от веднъж на сто пъти.' },
  status_open: { en: 'Waits for your decision', bg: 'Чака твоето решение' }, status_approved: { en: 'You said yes — change not yet seen in the account', bg: 'Каза „да" — промяната още не се вижда в акаунта' },
  status_change_seen: { en: 'Change found in the account — measuring', bg: 'Промяната е открита в акаунта — измерваме' }, status_measured: { en: 'Result measured', bg: 'Резултатът е измерен' },
  status_refused: { en: 'You said no', bg: 'Каза „не"' }, status_deferred: { en: 'Postponed', bg: 'Отложено' }, status_withdrawn: { en: 'No longer needed', bg: 'Вече не е нужно' },
  colClient: { en: 'Client', bg: 'Клиент' }, colGoal: { en: 'Goal', bg: 'Цел' }, colNow: { en: 'Last 4 weeks', bg: 'Последните 4 седмици' }, colCourse: { en: 'On course?', bg: 'В посока ли е?' },
  colMonth: { en: 'Spend this month vs plan', bg: 'Разход този месец спрямо плана' }, colOpen: { en: 'Waiting for you', bg: 'Чакат теб' }, colProgress: { en: 'In progress', bg: 'В ход' },
  course_on: { en: 'On course', bg: 'В посока' }, course_at_risk: { en: 'At risk', bg: 'Под риск' }, course_off: { en: 'Off course', bg: 'Извън посока' }, course_unknown: { en: 'Not enough data', bg: 'Няма достатъчно данни' },
  course_on_help: { en: 'Even allowing for luck, the result meets the goal.', bg: 'Дори с отчитане на случайността резултатът покрива целта.' },
  course_at_risk_help: { en: 'The result misses the goal, but the gap could still be chance. Watch, do not act yet.', bg: 'Резултатът е под целта, но разликата може да е случайна. Наблюдавай, още не действай.' },
  course_off_help: { en: 'Even allowing for luck, the result misses the goal.', bg: 'Дори с отчитане на случайността резултатът е под целта.' },
  course_unknown_help: { en: 'Too few results in the last 4 weeks to say anything honest.', bg: 'Твърде малко резултати за последните 4 седмици, за да кажем нещо честно.' },
  goalCpa: { en: 'Each {x} should cost at most {t}', bg: '{x} да струва най-много {t}' }, goalRoas: { en: 'Every €1 of ads should bring at least {t} of sales', bg: 'Всяко 1 € реклама да носи поне {t} продажби' },
  nowCpa: { en: '{a} per {x} (between {l} and {h})', bg: '{a} на {x} (между {l} и {h})' }, nowRoas: { en: '{a} of sales per €1 (between {l} and {h})', bg: '{a} продажби на 1 € (между {l} и {h})' },
  provisional: { en: 'Provisional goal — please confirm', bg: 'Временна цел — моля, потвърди' },
  whyNothing: { en: 'Why nothing is proposed', bg: 'Защо няма предложение' }, noRefusals: { en: 'Nothing was held back for this client.', bg: 'Нищо не е задържано за този клиент.' },
  projected: { en: 'heading for {p} of {plan}', bg: 'върви към {p} от {plan}' },
  trackTitle: { en: 'How often each kind of proposal turned out right', bg: 'Колко често всеки вид предложение се оказва вярно' },
  trProposed: { en: 'Proposed', bg: 'Предложени' }, trApproved: { en: 'You said yes', bg: 'Каза „да"' }, trRefused: { en: 'You said no', bg: 'Каза „не"' },
  trConfirmed: { en: 'Measured: worked', bg: 'Измерено: проработи' }, trInconclusive: { en: 'Measured: can\'t tell yet', bg: 'Измерено: още не се знае' }, trContradicted: { en: 'Measured: did not work', bg: 'Измерено: не проработи' }, trRestored: { en: 'Fixed', bg: 'Оправено' },
  held: { en: '{n} smaller items are held back so today stays within {b} decisions', bg: '{n} по-малки неща са задържани, за да остане денят в рамките на {b} решения' },
  lang: { en: 'Български', bg: 'English' }, theme: { en: 'Light / dark', bg: 'Светло / тъмно' },
  step: { en: 'Step', bg: 'Стъпка' }, of: { en: 'of', bg: 'от' }, next: { en: 'Next', bg: 'Следващо' }, prev: { en: 'Previous', bg: 'Предишно' },
  decided: { en: 'Decided', bg: 'Решено' }, allDone: { en: 'That was the last one. The morning is done.', bg: 'Това беше последното. Сутринта е приключена.' },
  open: { en: 'Open', bg: 'Отвори' }, back: { en: 'Back', bg: 'Назад' }, close: { en: 'Close', bg: 'Затвори' },
  keys: { en: 'Keys: ↑ ↓ move · Enter open · A yes · N no · L later · U undo · E numbers', bg: 'Клавиши: ↑ ↓ движение · Enter отваряне · A да · N не · L по-късно · U отмяна · E числа' },
  outcomeTitle: { en: 'What happened after the change', bg: 'Какво стана след промяната' },
  waitingChange: { en: 'Approved on {d}. The change has not appeared in the account yet. If you have made it, it will be found at the next morning check.', bg: 'Одобрено на {d}. Промяната още не се вижда в акаунта. Ако си я направил, ще бъде открита при следващата сутрешна проверка.' },
  measuring: { en: 'Change found on {d}. The result will be read on {r}, once late conversions have arrived.', bg: 'Промяната е открита на {d}. Резултатът ще се отчете на {r}, когато пристигнат закъснелите конверсии.' },
  colItem: { en: 'What', bg: 'Какво' }, colStatus: { en: 'Where it stands', bg: 'Докъде е стигнало' }, colResult: { en: 'Result', bg: 'Резултат' },
  sourceFail: { en: 'Data for {c} could not be read this morning ({s}). Nothing is proposed for this client until it can.', bg: 'Данните за {c} не можаха да се прочетат тази сутрин ({s}). Няма предложения за този клиент, докато това не се оправи.' },
  valueAssumption: { en: 'Money values assume a result is worth exactly what the goal allows us to pay for it. Enter the real value in the client\'s goal to sharpen them.', bg: 'Стойностите в пари приемат, че един резултат струва точно толкова, колкото целта позволява да платим за него. Въведи реалната стойност в целта на клиента, за да станат по-точни.' },
};

export const REFUSE_REASONS: Record<string, T> = {
  client_asked_not_to: { en: 'The client asked us not to', bg: 'Клиентът поиска да не го правим' },
  already_done: { en: 'Already handled another way', bg: 'Вече е решено по друг начин' },
  term_is_relevant: { en: 'This search is something the client sells', bg: 'Това търсене е нещо, което клиентът продава' },
  client_approved_budget: { en: 'The client approved the higher budget', bg: 'Клиентът одобри по-високия бюджет' },
  evidence_not_convincing: { en: 'The evidence does not convince me', bg: 'Доказателството не ме убеждава' },
  wrong_timing: { en: 'Bad timing (promotion, season, holidays)', bg: 'Неподходящ момент (промоция, сезон, празници)' },
};

/** Glossary: a professional term never appears without its meaning one hover or click away. */
export const GLOSSARY: Record<string, { term: T; meaning: T; good?: T }> = {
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
  disapproved: { term: { en: 'disapproved ad', bg: 'неодобрена реклама' },
    meaning: { en: 'Google checked the ad and refuses to show it, for example because the page it leads to does not open.', bg: 'Google е проверил рекламата и отказва да я показва, например защото страницата, към която води, не се отваря.' } },
  range: { term: { en: 'range', bg: 'диапазон' },
    meaning: { en: 'Small numbers jump around by chance. Instead of one figure we show the limits the true value lies between 9 times out of 10.', bg: 'Малките числа скачат случайно. Вместо една цифра показваме границите, между които истинската стойност попада в 9 от 10 случая.' } },
  lost_to_budget: { term: { en: 'searches missed for lack of budget', bg: 'търсения, изпуснати заради бюджета' },
    meaning: { en: 'The share of times the ad could have been shown but was not, because the day\'s budget was already used up. Example: 30% means roughly 3 of every 10 suitable searches were missed.', bg: 'Делът на случаите, в които рекламата е можела да се покаже, но не е, защото бюджетът за деня вече е бил изчерпан. Пример: 30% значи, че са изпуснати около 3 от всеки 10 подходящи търсения.' },
    good: { en: 'Lower is better.', bg: 'По-ниско е по-добре.' } },
  media_plan: { term: { en: 'agreed budget', bg: 'договорен бюджет' },
    meaning: { en: 'The monthly amount the client approved, taken from the client\'s media plan.', bg: 'Месечната сума, която клиентът е одобрил, взета от медия плана на клиента.' } },
  learning: { term: { en: 'learning period', bg: 'период на учене' },
    meaning: { en: 'After some changes Google\'s automatic bidding needs up to about a week to settle. Results in that week are not a fair picture.', bg: 'След някои промени автоматичното наддаване на Google има нужда от около седмица, за да се успокои. Резултатите през тази седмица не са честна картина.' } },
  late_conversions: { term: { en: 'late conversions', bg: 'закъснели конверсии' },
    meaning: { en: 'People often click today and enquire or buy days later. Google adds that result to the day of the click, so the most recent days always look worse than they will end up.', bg: 'Хората често кликат днес, а запитват или купуват дни по-късно. Google добавя резултата към деня на клика, затова последните дни винаги изглеждат по-зле, отколкото ще се окажат.' } },
  impression: { term: { en: 'times shown', bg: 'показвания' },
    meaning: { en: 'How many times the ad appeared on someone\'s screen.', bg: 'Колко пъти рекламата се е появила на нечий екран.' } },
};

function fill(s: string, v: Record<string, string | number>): string { return s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? '')); }
export function ui(key: string, lang: Lang, v: Record<string, string | number> = {}): string { return fill(pick(UI[key]!, lang), v); }

export interface CardText {
  cls: string; client: string; where: string; headline: string;
  worth: string; worthRange: string; why: string[]; strength: string; strengthHelp: string; say: string;
  steps: string[]; after: string; wrong: string[]; undo: string; changes: string; stays: string; ifNothing: string; check: string; effort: string;
  terms: string[]; refuseReasons: string[];
}

const RESULT: Record<string, { one: T; many: T; none: T; a: T; did: T; each: T }> = {
  leadgen: { one: { en: 'enquiry', bg: 'запитване' }, many: { en: 'enquiries', bg: 'запитвания' }, none: { en: 'no enquiries have', bg: 'нито едно запитване' },
    a: { en: 'an enquiry', bg: 'едно запитване' }, did: { en: 'sent an enquiry', bg: 'е изпратил запитване' }, each: { en: 'enquiry', bg: 'Всяко запитване' } },
  ecommerce: { one: { en: 'order', bg: 'поръчка' }, many: { en: 'orders', bg: 'поръчки' }, none: { en: 'no orders have', bg: 'нито една поръчка' },
    a: { en: 'an order', bg: 'една поръчка' }, did: { en: 'placed an order', bg: 'е направил поръчка' }, each: { en: 'order', bg: 'Всяка поръчка' } },
};
export function resultWords(vertical: string, lang: Lang) { const R = RESULT[vertical] ?? RESULT.leadgen!; return { one: R.one[lang], many: R.many[lang], none: R.none[lang], a: R.a[lang], did: R.did[lang], each: R.each[lang] }; }

export function cardText(item: Item, names: Record<string, string>, vertical: string, lang: Lang): CardText {
  const p = item.proposal, f = p.facts, F = formatters(lang), en = lang === 'en';
  const client = names[p.clientId] ?? p.clientId, camp = p.campaignId ? names[p.campaignId] ?? p.campaignId : '';
  const W = resultWords(vertical, lang), one = W.one, many = W.many;
  const n = (k: string) => Number(f[k] ?? 0), s = (k: string) => String(f[k] ?? '');
  const open1 = en ? `Open Google Ads and choose the account "${client}" (the account name is at the top left).` : `Отвори Google Ads и избери акаунта „${client}" (името на акаунта е горе вляво).`;
  const budgetSteps = (to: number) => en ? [
    open1, 'In the left menu click "Campaigns", then "Campaigns" again to see the list.',
    `Find the row "${camp}".`, 'In the "Budget" column move the mouse over the amount and click the small pencil.',
    `Type ${F.money(to)} (this is the amount per day) and click "Save".`,
  ] : [
    open1, 'В лявото меню кликни „Campaigns", после пак „Campaigns", за да видиш списъка.',
    `Намери реда „${camp}".`, 'В колоната „Budget" посочи сумата с мишката и кликни малкия молив.',
    `Напиши ${F.money(to)} (това е сумата на ден) и кликни „Save".`,
  ];
  const budgetWrong = en ? ['If the "Budget" column shows a name with a small "shared" label instead of an amount, this budget is shared by several campaigns. Stop and ask the team lead.', 'On a single day Google may spend up to twice the daily budget. That is normal and evens out over the month.']
    : ['Ако в колоната „Budget" вместо сума има име с малък етикет „shared", този бюджет е общ за няколко кампании. Спри и попитай ръководителя на екипа.', 'В отделен ден Google може да похарчи до двойно над дневния бюджет. Това е нормално и се изравнява в рамките на месеца.'];
  const budgetUndo = (back: number) => en ? `Repeat the same steps and type the old amount, ${F.money(back)}.` : `Повтори същите стъпки и напиши старата сума, ${F.money(back)}.`;
  const prePost = (d: string) => en ? `On ${F.date(d)} we compare the two weeks after your change with the four weeks before it, using this client's other campaigns to rule out a busy or quiet season. We wait until then so that late conversions have arrived.`
    : `На ${F.date(d)} сравняваме двете седмици след твоята промяна с четирите седмици преди нея, като използваме другите кампании на клиента, за да изключим силен или слаб сезон. Чакаме дотогава, за да пристигнат закъснелите конверсии.`;

  const base = {
    cls: ui(p.cls, lang), client, where: camp,
    worth: p.value ? ui('worth', lang, { mid: F.money(p.value.mid) }) : '',
    worthRange: p.value ? ui('worthRange', lang, { low: F.money(p.value.low), high: F.money(p.value.high) }) : '',
    strength: ui(p.strength === 'fact' ? 'stFact' : p.strength === 'strong' ? 'stStrong' : 'stModerate', lang),
    strengthHelp: ui(p.strength === 'fact' ? 'stFactHelp' : p.strength === 'strong' ? 'stStrongHelp' : 'stModerateHelp', lang),
    effort: ui('effort', lang, { n: p.effortMin }),
  };
  const reasons = (...keys: string[]) => [...keys, 'client_asked_not_to', 'already_done', 'evidence_not_convincing', 'wrong_timing'];

  switch (p.kind) {
    case 'tracking_stopped': {
      const known = n('statusKnown') === 1, site = n('siteEvents');
      const why = en ? [
        known ? 'In Google Ads the setting that counts results is switched off or removed. This is read directly from the account.' : `In these ${n('zeroDays')} days the ads were clicked ${F.int(n('clicks'))} times. That many clicks normally bring about ${F.num(n('expected'))} ${many} even on a slow week. Getting none by chance is very unlikely.`,
        site > 0 ? `The website's own counter (Google Analytics) still recorded ${F.int(site)} ${many} in the same days. So visitors are still converting — it is the counting in Google Ads that broke.` : 'The website\'s own counter (Google Analytics) recorded none either. The form or checkout itself may be broken — test it first.',
      ] : [
        known ? 'В Google Ads настройката, която брои резултатите, е изключена или премахната. Това е прочетено директно от акаунта.' : `През тези ${n('zeroDays')} дни рекламите са кликнати ${F.int(n('clicks'))} пъти. Толкова кликове обикновено носят около ${F.num(n('expected'))} ${many} дори в слаба седмица. Да няма нито едно по случайност е много малко вероятно.`,
        site > 0 ? `Собственият брояч на сайта (Google Analytics) е записал ${F.int(site)} ${many} през същите дни. Значи посетителите продължават да оставят ${many} — счупено е броенето в Google Ads.` : 'Собственият брояч на сайта (Google Analytics) също не е записал нищо. Възможно е самата форма или количка да е счупена — първо я изпробвай.',
      ];
      return { ...base,
        headline: en ? `${client}: the ads still get clicks, but ${W.none} been counted for ${n('zeroDays')} days (since ${F.date(s('zeroFrom'))}).` : `${client}: рекламите получават кликове, но от ${n('zeroDays')} дни (от ${F.date(s('zeroFrom'))}) не е преброено ${W.none}.`,
        worth: en ? 'Cannot be put in money — everything else we measure depends on this' : 'Не може да се изрази в пари — всичко останало, което мерим, зависи от това', worthRange: '',
        why,
        say: en ? `Google Ads has stopped counting your ${many}. The ads are still running, but until this is fixed we cannot see what works, and Google's automatic bidding is working blind.` : `Google Ads е спрял да брои вашите ${many}. Рекламите продължават да вървят, но докато това не се оправи, не виждаме кое работи, а автоматичното наддаване на Google работи на сляпо.`,
        steps: en ? [open1, 'In the left menu click "Goals", then "Conversions", then "Summary".',
          'Find the main result in the list (its name is in the numbers below) and read the "Status" column.',
          'If the row is missing: above the table set the status filter to "All". If the row then shows "Removed", tick its box, click "Edit" and choose "Enable".',
          'If the status says "No recent conversions" or "Inactive": the code on the website has stopped reporting. Send a test enquiry or test order on the website yourself, then tell whoever maintains the website that the Google tag does not fire on the thank-you page.',
          'Do not change budgets, bids or ads while the counting is broken.']
          : [open1, 'В лявото меню кликни „Goals", после „Conversions", после „Summary".',
            'Намери основния резултат в списъка (името му е в числата по-долу) и прочети колоната „Status".',
            'Ако редът липсва: над таблицата сложи филтъра за статус на „All". Ако тогава редът показва „Removed", сложи отметка, кликни „Edit" и избери „Enable".',
            'Ако статусът е „No recent conversions" или „Inactive": кодът на сайта е спрял да изпраща данни. Изпрати сам тестово запитване или тестова поръчка през сайта, после кажи на човека, който поддържа сайта, че Google тагът не се задейства на страницата „Благодарим".',
            'Не променяй бюджети, оферти и реклами, докато броенето е счупено.'],
        after: en ? 'Within a day the "Status" column says "Recording conversions" and today\'s "Conversions" figure is above zero.' : 'До един ден колоната „Status" показва „Recording conversions", а числото „Conversions" за днес е над нула.',
        wrong: en ? ['If after 24 hours the status has not changed, the cause is on the website, not in Google Ads. Pass it to whoever maintains the site and mark this item "No — already handled another way" only when they confirm.'] : ['Ако след 24 часа статусът не се е променил, причината е в сайта, а не в Google Ads. Предай го на човека, който поддържа сайта, и отбележи „Не — вече е решено по друг начин" едва когато потвърдят.'],
        undo: en ? 'Nothing to undo: you only switch the counting back on.' : 'Няма какво да се връща: само включваш броенето обратно.',
        changes: en ? `New ${many} are counted again from the moment it is fixed.` : `Новите ${many} се броят отново от момента на поправката.`,
        stays: en ? 'Budgets, bids and ads are not touched. The days already missed cannot be recovered.' : 'Бюджетите, офертите и рекламите не се пипат. Вече пропуснатите дни не могат да се възстановят.',
        ifNothing: en ? 'Each further day, automatic bidding has less to learn from and this month\'s report shows fewer results than really happened.' : 'С всеки следващ ден автоматичното наддаване има все по-малко, от което да се учи, а отчетът за месеца показва по-малко резултати от реалните.',
        check: en ? `We look again on ${F.date(p.readOn)}: "fixed" means new ${many} are being counted.` : `Поглеждаме пак на ${F.date(p.readOn)}: „оправено" значи, че новите ${many} се броят.`,
        terms: ['conversion', 'conversion_action'], refuseReasons: reasons(),
      };
    }
    case 'ads_disapproved': {
      return { ...base,
        headline: en ? `${client}: the campaign "${camp}" has almost stopped being shown — Google rejected its ad.` : `${client}: кампанията „${camp}" почти спря да се показва — Google отхвърли рекламата ѝ.`,
        worth: p.value ? base.worth : (en ? 'Value not shown: before it stopped, this campaign cost about as much as its results were worth' : 'Стойност не се показва: преди да спре, тази кампания струваше приблизително колкото носеха резултатите ѝ'),
        why: en ? [`Google marks the ad as "Disapproved". The reason it gives: "${s('topic')}".`, `The campaign used to be shown about ${F.int(n('impressionsUsual'))} times a day. In the last two days it was shown ${F.int(n('impressionsRecent'))} times in total.`]
          : [`Google отбелязва рекламата като „Disapproved" (неодобрена). Причината, която дава: „${s('topic')}".`, `Кампанията се показваше около ${F.int(n('impressionsUsual'))} пъти на ден. През последните два дни е показана общо ${F.int(n('impressionsRecent'))} пъти.`],
        say: en ? `Google rejected one of your ads, so that campaign is not being shown. We are fixing the cause and asking Google to check it again; that usually takes one working day.` : `Google отхвърли една от вашите реклами и затова тази кампания не се показва. Оправяме причината и искаме от Google нова проверка; обикновено отнема един работен ден.`,
        steps: en ? [open1, 'In the left menu click "Campaigns", then "Ads".', `In the table find the ad of the campaign "${camp}" whose "Status" column says "Disapproved" in red.`,
          'Move the mouse over the word "Disapproved". A box opens with the exact reason. Read it.',
          'Fix the cause. If the reason is about the page the ad leads to: open that page in your browser and check that it loads. If the reason is about the wording: click the pencil next to the ad, correct the text and click "Save".',
          'If you changed the ad, Google re-checks it automatically. If you only fixed the website, open the same box again, click "Appeal" and choose "Made changes to comply with policy".']
          : [open1, 'В лявото меню кликни „Campaigns", после „Ads".', `В таблицата намери рекламата на кампанията „${camp}", при която колоната „Status" показва „Disapproved" в червено.`,
            'Посочи с мишката думата „Disapproved". Отваря се прозорче с точната причина. Прочети я.',
            'Оправи причината. Ако е свързана със страницата, към която води рекламата: отвори страницата в браузъра и провери дали се зарежда. Ако е свързана с текста: кликни молива до рекламата, поправи текста и кликни „Save".',
            'Ако си променил рекламата, Google я проверява отново автоматично. Ако си оправил само сайта, отвори пак същото прозорче, кликни „Appeal" и избери „Made changes to comply with policy".'],
        after: en ? 'The status changes to "Under review" and then, usually within one working day, to "Eligible".' : 'Статусът става „Under review", а после, обикновено до един работен ден, „Eligible".',
        wrong: en ? ['If it turns "Disapproved" again, the cause is not fixed yet — read the reason again. Do not create a copy of the ad to get around the check; Google treats that as a violation.'] : ['Ако отново стане „Disapproved", причината още не е оправена — прочети я пак. Не създавай копие на рекламата, за да заобиколиш проверката; Google го смята за нарушение.'],
        undo: en ? 'Nothing to undo: you are restoring the ad, not changing the plan.' : 'Няма какво да се връща: възстановяваш рекламата, не променяш плана.',
        changes: en ? `The campaign is shown again. Before it stopped, it brought about ${F.num(n('conversionsUsual'))} ${many} a month.` : `Кампанията отново се показва. Преди да спре, носеше около ${F.num(n('conversionsUsual'))} ${many} на месец.`,
        stays: en ? 'Budgets and the other campaigns are not touched.' : 'Бюджетите и останалите кампании не се пипат.',
        ifNothing: en ? 'The campaign stays switched off by Google and its results are lost every day.' : 'Кампанията остава спряна от Google и резултатите ѝ се губят всеки ден.',
        check: en ? `We look again on ${F.date(p.readOn)}: "fixed" means the ad is approved and the campaign is being shown.` : `Поглеждаме пак на ${F.date(p.readOn)}: „оправено" значи, че рекламата е одобрена и кампанията се показва.`,
        terms: ['disapproved', 'impression', 'conversion'], refuseReasons: reasons(),
      };
    }
    case 'budget_overpace': {
      const changed = s('changedOn') !== '' && n('budgetOld') > 0;
      const why = en ? [`"${camp}" now spends about ${F.money(n('spendNow'))} a day. Before, it spent about ${F.money(n('spendBefore'))} a day.`] : [`„${camp}" вече харчи около ${F.money(n('spendNow'))} на ден. Преди харчеше около ${F.money(n('spendBefore'))} на ден.`];
      if (changed) why.push(en ? `On ${F.date(s('changedOn'))} its daily budget was changed from ${F.money(n('budgetOld'))} to ${F.money(n('budgetNow'))}.` : `На ${F.date(s('changedOn'))} дневният ѝ бюджет е променен от ${F.money(n('budgetOld'))} на ${F.money(n('budgetNow'))}.`);
      if (n('mayBeEarning') === 1) why.push(en ? 'We cannot yet tell whether the extra money brings enough results — there are too few to judge. Going over the agreed budget is certain either way.' : 'Още не можем да кажем дали допълнителните пари носят достатъчно резултати — те са твърде малко за преценка. Превишаването на договорения бюджет е сигурно и в двата случая.');
      return { ...base,
        headline: en ? `${client}: this month is heading for ${F.money(n('projected'))} of spend. The agreed budget is ${F.money(n('plan'))}.` : `${client}: този месец върви към ${F.money(n('projected'))} разход. Договореният бюджет е ${F.money(n('plan'))}.`,
        worth: p.value ? base.worth : (en ? `About ${F.money(n('overBy'))} over the agreed budget this month if nothing changes` : `Около ${F.money(n('overBy'))} над договорения бюджет този месец, ако нищо не се промени`),
        why,
        say: en ? `At the current pace we would spend about ${F.money(n('overBy'))} more than you approved this month, so I am bringing one campaign's daily budget back down. If you would rather keep the higher spend, tell me and we will update the plan.` : `С текущото темпо ще похарчим около ${F.money(n('overBy'))} повече от одобреното за месеца, затова връщам дневния бюджет на една кампания надолу. Ако предпочитате по-високия разход, кажете ми и ще обновим плана.`,
        steps: budgetSteps(n('budgetNew')),
        after: en ? `The "Budget" column of "${camp}" shows ${F.money(n('budgetNew'))}/day. From tomorrow its daily spend falls.` : `Колоната „Budget" на „${camp}" показва ${F.money(n('budgetNew'))}/ден. От утре дневният ѝ разход намалява.`,
        wrong: [...budgetWrong, en ? 'If the client has already agreed to spend more, do not change anything: choose "No — the client approved the higher budget".' : 'Ако клиентът вече се е съгласил да харчи повече, не променяй нищо: избери „Не — клиентът одобри по-високия бюджет".'],
        undo: budgetUndo(n('budgetNow')),
        changes: en ? `"${camp}" may spend at most about ${F.money(n('budgetNew'))} a day instead of ${F.money(n('budgetNow'))}.` : `„${camp}" ще може да харчи най-много около ${F.money(n('budgetNew'))} на ден вместо ${F.money(n('budgetNow'))}.`,
        stays: en ? 'The other campaigns, the ads and the bidding are not touched.' : 'Останалите кампании, рекламите и наддаването не се пипат.',
        ifNothing: en ? `The month ends about ${F.money(n('overBy'))} above what the client approved.` : `Месецът приключва с около ${F.money(n('overBy'))} над одобреното от клиента.`,
        check: prePost(p.readOn), terms: ['daily_budget', 'media_plan', 'late_conversions'], refuseReasons: reasons('client_approved_budget'),
      };
    }
    case 'budget_limited_winner': {
      const cpa = s('goalKind') === 'cpa';
      return { ...base,
        headline: en ? `${client}: "${camp}" brings ${many} cheaper than the goal, but its daily money runs out and it misses about ${F.pct(n('lost'))} of suitable searches.` : `${client}: „${camp}" носи ${many} по-евтино от целта, но дневните ѝ пари свършват и изпуска около ${F.pct(n('lost'))} от подходящите търсения.`,
        why: en ? [cpa ? `Recently it brought ${F.int(n('conversions'))} ${many} for ${F.money(n('cost'))}. That is ${F.money(n('goalNow'))} each; the goal allows ${F.money(n('target'))}.` : `Recently it spent ${F.money(n('cost'))} and brought ${F.int(n('conversions'))} ${many}: ${F.money(n('goalNow'))} of sales for every €1; the goal is ${F.money(n('target'))}.`,
          cpa ? `Small numbers jump around, so the honest statement is: each ${one} costs between ${F.money(n('cpaLow'))} and ${F.money(n('cpaHigh'))}. That whole range is at or under the goal.` : 'Even allowing for luck, the return stays above the goal.',
          `On an average day the budget ran out early enough to miss about ${F.pct(n('lost'))} of the searches the ad could have appeared for.`]
          : [cpa ? `Напоследък донесе ${F.int(n('conversions'))} ${many} за ${F.money(n('cost'))}. Това е по ${F.money(n('goalNow'))} на ${one}; целта позволява ${F.money(n('target'))}.` : `Напоследък похарчи ${F.money(n('cost'))} и донесе ${F.int(n('conversions'))} ${many}: ${F.money(n('goalNow'))} продажби на всяко 1 €; целта е ${F.money(n('target'))}.`,
            cpa ? `Малките числа скачат, затова честното твърдение е: ${W.a} струва между ${F.money(n('cpaLow'))} и ${F.money(n('cpaHigh'))}. Целият този диапазон е на или под целта.` : 'Дори с отчитане на случайността възвръщаемостта остава над целта.',
            `В обичаен ден бюджетът свършва достатъчно рано, за да се изпуснат около ${F.pct(n('lost'))} от търсенията, при които рекламата можеше да се покаже.`],
        say: en ? 'This campaign gives us the best value in the account and its budget runs out during the day, so we are giving it a little more. The account as a whole stays within the agreed monthly budget.' : 'Тази кампания ни дава най-добрата стойност в акаунта, а бюджетът ѝ свършва през деня, затова ѝ даваме малко повече. Акаунтът като цяло остава в договорения месечен бюджет.',
        steps: budgetSteps(n('budgetNew')),
        after: en ? `The "Budget" column of "${camp}" shows ${F.money(n('budgetNew'))}/day.` : `Колоната „Budget" на „${camp}" показва ${F.money(n('budgetNew'))}/ден.`,
        wrong: budgetWrong, undo: budgetUndo(n('budgetNow')),
        changes: en ? `About ${F.money(n('extraCost'))} more spend a month on this campaign (from ${F.money(n('budgetNow'))} to ${F.money(n('budgetNew'))} a day).` : `Около ${F.money(n('extraCost'))} повече разход на месец за тази кампания (от ${F.money(n('budgetNow'))} на ${F.money(n('budgetNew'))} на ден).`,
        stays: en ? 'The other campaigns are not touched and the account stays within the agreed monthly budget.' : 'Останалите кампании не се пипат и акаунтът остава в договорения месечен бюджет.',
        ifNothing: en ? 'The best-value campaign keeps missing searches every afternoon.' : 'Кампанията с най-добра стойност продължава да изпуска търсения всеки следобед.',
        check: prePost(p.readOn), terms: ['lost_to_budget', 'daily_budget', cpa ? 'cpa' : 'roas', 'range', 'late_conversions'], refuseReasons: reasons(),
      };
    }
    case 'wasted_search_term': {
      const term = s('term');
      return { ...base,
        headline: en ? `${client}: people who searched "${term}" clicked ${F.int(n('clicks'))} times and cost ${F.money(n('cost'))} in ${n('days')} days. None of them ${W.did}.`
          : `${client}: хора, търсили „${term}", са кликнали ${F.int(n('clicks'))} пъти и са стрували ${F.money(n('cost'))} за ${n('days')} дни. Нито един не ${W.did}.`,
        why: en ? [`Other searches in this campaign turn into ${many} about ${F.num(n('usualRate'))} times in every 100 clicks. So ${F.int(n('clicks'))} clicks would normally bring about ${F.num(n('expected'))}.`, `Even a search that turns into ${many} ${n('weakerPct')}% less often than usual would bring about ${F.num(n('expectedAtHalf'))}. Getting zero is too unlikely to be bad luck.`]
          : [`Другите търсения в тази кампания стават ${many} в около ${F.num(n('usualRate'))} от всеки 100 клика. Значи ${F.int(n('clicks'))} клика обикновено биха донесли около ${F.num(n('expected'))}.`, `Дори търсене, което става ${many} с ${n('weakerPct')}% по-рядко от обичайното, би донесло около ${F.num(n('expectedAtHalf'))}. Нула е твърде малко вероятно, за да е лош късмет.`],
        say: en ? `People who search for "${term}" are not looking for what you sell, so we will stop paying for those clicks.` : `Хората, които търсят „${term}", не търсят това, което продавате, затова спираме да плащаме за тези кликове.`,
        steps: en ? ['First read the search itself. If it IS something the client sells, stop and choose "No — this search is something the client sells".', open1,
          'In the left menu click "Campaigns", then "Audiences, keywords and content", then "Search keywords".', 'At the top of the page click the tab "Negative search keywords".',
          `Click the blue plus button. Choose "Add negative keywords", then under "Add to" choose "Campaign" and pick "${camp}".`,
          `In the text box type the search with square brackets, exactly like this: [${term}]`, 'Click "Save".']
          : ['Първо прочети самото търсене. Ако това Е нещо, което клиентът продава, спри и избери „Не — това търсене е нещо, което клиентът продава".', open1,
            'В лявото меню кликни „Campaigns", после „Audiences, keywords and content", после „Search keywords".', 'В горната част на страницата кликни раздела „Negative search keywords".',
            `Кликни синия бутон с плюс. Избери „Add negative keywords", после под „Add to" избери „Campaign" и посочи „${camp}".`,
            `В текстовото поле напиши търсенето с квадратни скоби, точно така: [${term}]`, 'Кликни „Save".'],
        after: en ? `The list shows [${term}] with "Exact match" in the "Match type" column and "${camp}" in the "Added to" column.` : `Списъкът показва [${term}] с „Exact match" в колоната „Match type" и „${camp}" в колоната „Added to".`,
        wrong: en ? ['If the "Match type" column says "Broad match" or "Phrase match", the square brackets were left out and Google will block more searches than intended. Remove the row and add it again with the brackets.'] : ['Ако колоната „Match type" показва „Broad match" или „Phrase match", квадратните скоби са пропуснати и Google ще спре повече търсения от замисленото. Изтрий реда и го добави пак със скобите.'],
        undo: en ? 'Open the same list, tick the box next to the row and click "Remove".' : 'Отвори същия списък, сложи отметка до реда и кликни „Remove".',
        changes: en ? `The ads are no longer shown to people who type exactly "${term}". That saves about ${F.money(n('costMonth'))} a month.` : `Рекламите вече не се показват на хора, които пишат точно „${term}". Това спестява около ${F.money(n('costMonth'))} на месец.`,
        stays: en ? 'Every other search still shows the ads. Budgets are not touched.' : 'При всички останали търсения рекламите се показват както досега. Бюджетите не се пипат.',
        ifNothing: en ? `We keep paying about ${F.money(n('costMonth'))} a month for clicks that have never brought a result.` : `Продължаваме да плащаме около ${F.money(n('costMonth'))} на месец за кликове, които никога не са донесли резултат.`,
        check: prePost(p.readOn), terms: ['search_term', 'negative_keyword', 'conversion', 'late_conversions'], refuseReasons: reasons('term_is_relevant'),
      };
    }
    case 'campaign_over_target': {
      const cpa = s('goalKind') === 'cpa';
      return { ...base,
        headline: en ? `${client}: "${camp}" costs clearly more per ${one} than the goal allows, and has done so for weeks.` : `${client}: „${camp}" струва явно повече на ${one}, отколкото целта позволява, и това продължава от седмици.`,
        why: en ? [cpa ? `Over the period it spent ${F.money(n('cost'))} and brought ${F.int(n('conversions'))} ${many}: ${F.money(n('cpa'))} each. The goal allows ${F.money(n('target'))}.` : `Over the period it spent ${F.money(n('cost'))} and brought ${F.int(n('conversions'))} ${many}: ${F.money(n('roas'))} of sales for every €1. The goal is ${F.money(n('target'))}.`,
          `To meet the goal, that much money should have brought about ${F.num(n('shouldHave'))} ${many}. A gap this large over this long is too unlikely to be bad luck.`]
          : [cpa ? `За периода похарчи ${F.money(n('cost'))} и донесе ${F.int(n('conversions'))} ${many}: по ${F.money(n('cpa'))} на ${one}. Целта позволява ${F.money(n('target'))}.` : `За периода похарчи ${F.money(n('cost'))} и донесе ${F.int(n('conversions'))} ${many}: ${F.money(n('roas'))} продажби на всяко 1 €. Целта е ${F.money(n('target'))}.`,
            `За да покрие целта, с толкова пари трябваше да донесе около ${F.num(n('shouldHave'))} ${many}. Толкова голяма разлика за толкова дълго време е твърде малко вероятно да е лош късмет.`],
        say: en ? 'This campaign has been too expensive for long enough that it is not bad luck. We are giving it less money while we work out why.' : 'Тази кампания е твърде скъпа от достатъчно дълго време, за да не е лош късмет. Даваме ѝ по-малко пари, докато разберем защо.',
        steps: budgetSteps(n('budgetNew')),
        after: en ? `The "Budget" column of "${camp}" shows ${F.money(n('budgetNew'))}/day. It was spending about ${F.money(n('spendDay'))} a day, so from tomorrow it spends less.` : `Колоната „Budget" на „${camp}" показва ${F.money(n('budgetNew'))}/ден. Досега харчеше около ${F.money(n('spendDay'))} на ден, така че от утре харчи по-малко.`,
        wrong: [...budgetWrong, en ? 'After a budget change Google\'s automatic bidding may need about a week to settle. Do not judge this campaign during that week.' : 'След промяна на бюджета автоматичното наддаване на Google може да има нужда от около седмица, за да се успокои. Не оценявай кампанията през тази седмица.'],
        undo: budgetUndo(n('budgetNow')),
        changes: en ? `"${camp}" spends about a third less: at most ${F.money(n('budgetNew'))} a day instead of about ${F.money(n('spendDay'))}.` : `„${camp}" харчи с около една трета по-малко: най-много ${F.money(n('budgetNew'))} на ден вместо около ${F.money(n('spendDay'))}.`,
        stays: en ? 'The campaign keeps running. Ads, keywords and the other campaigns are not touched.' : 'Кампанията продължава да работи. Рекламите, ключовите думи и останалите кампании не се пипат.',
        ifNothing: en ? 'It keeps spending at a cost the goal does not allow.' : 'Продължава да харчи на цена, която целта не позволява.',
        check: prePost(p.readOn), terms: [cpa ? 'cpa' : 'roas', 'daily_budget', 'learning', 'late_conversions'], refuseReasons: reasons(),
      };
    }
  }
}

const METRIC: Record<string, T> = {
  conversions: { en: 'Results counted', bg: 'Преброени резултати' }, clicks: { en: 'Clicks', bg: 'Кликове' }, cost: { en: 'Money spent', bg: 'Похарчени пари' },
  expected_conversions: { en: 'Results we would expect, cautiously', bg: 'Резултати, които бихме очаквали, предпазливо' }, site_key_events: { en: 'Results counted by the website (Google Analytics)', bg: 'Резултати, преброени от сайта (Google Analytics)' },
  conversion_action_status: { en: 'Status of the result counter', bg: 'Статус на брояча на резултати' }, ad_approval: { en: 'Google\'s decision on the ad', bg: 'Решение на Google за рекламата' },
  impressions_per_day: { en: 'Times shown per day, now', bg: 'Показвания на ден, сега' }, impressions_per_day_usual: { en: 'Times shown per day, usually', bg: 'Показвания на ден, обикновено' },
  month_projected_spend: { en: 'Where this month\'s spend is heading', bg: 'Накъде върви разходът за месеца' }, month_plan: { en: 'Agreed monthly budget', bg: 'Договорен месечен бюджет' },
  spend_per_day_now: { en: 'Spend per day, now', bg: 'Разход на ден, сега' }, spend_per_day_before: { en: 'Spend per day, before', bg: 'Разход на ден, преди' },
  lost_to_budget: { en: 'Searches missed for lack of budget', bg: 'Търсения, изпуснати заради бюджета' }, cost_per_conversion: { en: 'Cost per result', bg: 'Цена на резултат' }, revenue_per_cost: { en: 'Sales per €1 of ads', bg: 'Продажби на 1 € реклама' },
  term_clicks: { en: 'Clicks from this search', bg: 'Кликове от това търсене' }, term_cost: { en: 'Money spent on this search', bg: 'Пари, похарчени за това търсене' }, term_conversions: { en: 'Results from this search', bg: 'Резултати от това търсене' },
  usual_conversion_rate: { en: 'Usual share of clicks that become results', bg: 'Обичаен дял кликове, които стават резултати' }, conversions_needed_at_goal: { en: 'Results needed to meet the goal', bg: 'Резултати, нужни за покриване на целта' },
};
export function evidenceRow(t: Trace, lang: Lang): { metric: string; value: string; period: string; how: string; from: string } {
  const F = formatters(lang);
  const value = typeof t.value === 'string' ? t.value : t.unit === 'eur' ? F.money(t.value) : t.unit === 'share' ? `${F.num(t.value * 100)}%` : F.num(t.value);
  return { metric: METRIC[t.metric] ? pick(METRIC[t.metric]!, lang) : t.metric, value, period: t.from === t.to ? F.date(t.from) : `${F.dateShort(t.from)} – ${F.dateShort(t.to)}`, how: t.formula, from: t.query };
}

const KIND: Record<string, T> = {
  tracking_stopped: { en: 'Results stopped being counted', bg: 'Резултатите спряха да се броят' }, ads_disapproved: { en: 'Ad rejected by Google', bg: 'Реклама, отхвърлена от Google' },
  budget_overpace: { en: 'Spending above the agreed budget', bg: 'Разход над договорения бюджет' }, budget_limited_winner: { en: 'Good campaign short of budget', bg: 'Добра кампания с недостатъчен бюджет' },
  wasted_search_term: { en: 'Search that costs money and brings nothing', bg: 'Търсене, което струва пари и не носи нищо' }, campaign_over_target: { en: 'Campaign more expensive than the goal', bg: 'Кампания, по-скъпа от целта' },
  goal: { en: 'Goal', bg: 'Цел' }, source: { en: 'Data', bg: 'Данни' },
};
export function kindName(kind: string, lang: Lang): string { return KIND[kind] ? pick(KIND[kind]!, lang) : kind; }

export function refusalText(r: Refusal, names: Record<string, string>, lang: Lang): string {
  const en = lang === 'en', F = formatters(lang), camp = r.campaignId ? `"${names[r.campaignId] ?? r.campaignId}"` : '', f = r.facts;
  const what = kindName(r.check, lang);
  switch (r.reasonKey) {
    case 'within_noise': return en ? `${what}${camp ? ' — ' + camp : ''}: the numbers point that way, but the difference could still be chance. More days of data will settle it; nothing to do now.` : `${what}${camp ? ' — ' + camp : ''}: числата сочат натам, но разликата още може да е случайна. Още дни данни ще го решат; сега няма какво да се прави.`;
    case 'too_few_conversions': return en ? `${what} — ${camp}: only ${F.int(Number(f.conversions))} results so far; at least ${F.int(Number(f.need))} are needed before a fair comparison with the goal.` : `${what} — ${camp}: засега само ${F.int(Number(f.conversions))} резултата; нужни са поне ${F.int(Number(f.need))} за честно сравнение с целта.`;
    case 'learning': return en ? `${what} — ${camp}: Google's automatic bidding is still settling after a change. Results in this period are not a fair picture, so we wait.` : `${what} — ${camp}: автоматичното наддаване на Google още се успокоява след промяна. Резултатите в този период не са честна картина, затова чакаме.`;
    case 'would_exceed_plan': return en ? `${what} — ${camp}: more budget would help, but it would take the month above the agreed ${F.money(Number(f.plan))}. Ask the client for budget first.` : `${what} — ${camp}: повече бюджет би помогнал, но месецът би надхвърлил договорените ${F.money(Number(f.plan))}. Първо поискай бюджет от клиента.`;
    case 'tracking_broken': return en ? `${what}${camp ? ' — ' + camp : ''}: not judged while results are not being counted. Fix the counting first.` : `${what}${camp ? ' — ' + camp : ''}: не се оценява, докато резултатите не се броят. Първо оправи броенето.`;
    case 'source_failed': return en ? `Data could not be read this morning (${String(f.source)}). Nothing is proposed until it can.` : `Данните не можаха да се прочетат тази сутрин (${String(f.source)}). Няма предложения, докато това не се оправи.`;
    case 'value_too_small': return en ? `${what}${camp ? ' — ' + camp : ''}: real, but worth only about ${F.money(Number(f.value))} a month — below the ${F.money(Number(f.min))} that earns a place on your desk.` : `${what}${camp ? ' — ' + camp : ''}: реално е, но струва само около ${F.money(Number(f.value))} на месец — под ${F.money(Number(f.min))}, които заслужават място на бюрото ти.`;
    case 'no_goal': return en ? 'No goal is set for this client, so nothing can be ranked. Add a goal.' : 'За този клиент няма зададена цел, затова нищо не може да се подреди. Добави цел.';
    case 'over_plan_but_efficient': return en ? `Spending is above the plan, but within normal week-to-week variation.` : `Разходът е над плана, но в рамките на обичайните колебания между седмиците.`;
  }
}

export function outcomeText(o: Outcome, lang: Lang, vertical: string): { verdict: string; lines: string[] } {
  const en = lang === 'en', F = formatters(lang), many = resultWords(vertical, lang).many;
  if (o.kind === 'restored') return { verdict: en ? 'Fixed' : 'Оправено', lines: [en ? 'Counting and showing are back to normal.' : 'Броенето и показването отново са нормални.'] };
  if (o.kind === 'not_restored') return { verdict: en ? 'Not fixed yet' : 'Още не е оправено', lines: [en ? 'The change was made, but the problem is still there. Open the recipe again and check the "If something looks different" part.' : 'Промяната е направена, но проблемът още е налице. Отвори пак рецептата и виж частта „Ако нещо изглежда различно".'] };
  const verdict = o.verdict === 'confirmed' ? (en ? 'Worked' : 'Проработи') : o.verdict === 'contradicted' ? (en ? 'Did not work' : 'Не проработи') : (en ? 'Cannot tell yet' : 'Още не се знае');
  const sign = (x: number) => (x > 0 ? '+' : '') + F.money(x), signN = (x: number) => (x > 0 ? '+' : '') + F.num(x);
  const lines = [
    en ? `Spend per month: ${sign(o.cost![1])} (between ${sign(o.cost![0])} and ${sign(o.cost![2])}).` : `Разход на месец: ${sign(o.cost![1])} (между ${sign(o.cost![0])} и ${sign(o.cost![2])}).`,
    en ? `${many[0]!.toUpperCase() + many.slice(1)} per month: ${signN(o.conversions![1])} (between ${signN(o.conversions![0])} and ${signN(o.conversions![2])}).` : `${many[0]!.toUpperCase() + many.slice(1)} на месец: ${signN(o.conversions![1])} (между ${signN(o.conversions![0])} и ${signN(o.conversions![2])}).`,
    en ? `Together, in money: ${sign(o.mid!)} a month (between ${sign(o.low!)} and ${sign(o.high!)}).` : `Общо, в пари: ${sign(o.mid!)} на месец (между ${sign(o.low!)} и ${sign(o.high!)}).`,
    o.verdict === 'inconclusive' ? (en ? 'The range includes zero, so two weeks are not enough to be sure. This is normal for small accounts.' : 'Диапазонът включва нулата, затова две седмици не стигат, за да сме сигурни. Това е нормално за малки акаунти.') : '',
    en ? `Compared ${F.dateShort(o.postFrom!)} – ${F.dateShort(o.postTo!)} with ${F.dateShort(o.preFrom!)} – ${F.dateShort(o.preTo!)}.` : `Сравнени са ${F.dateShort(o.postFrom!)} – ${F.dateShort(o.postTo!)} с ${F.dateShort(o.preFrom!)} – ${F.dateShort(o.preTo!)}.`,
  ].filter(Boolean);
  return { verdict, lines };
}
