/**
 * The words of each decision card, English and Bulgarian. Pure: (item, names, language) -> text.
 * Every number comes from `facts`/`value` computed by the engine. External names are passed
 * through `q()` which only wraps them in quotes — the renderer shows them as plain text.
 */
import type { Item } from '../engine/desk';
import { formatters, resultWords, ui, type Lang } from './text';

export interface CardText {
  cls: string; client: string; where: string;
  /** short line for lists (no client name) */ title: string;
  headline: string; worth: string; worthRange: string;
  why: string[]; strength: string; strengthHelp: string; say: string;
  /** things to check before touching anything */ before: string[];
  steps: string[]; after: string; wrong: string[]; undo: string;
  /** when the fix is not yours to make: who to tell and a message you can forward */ handover: { to: string; message: string } | null;
  changes: string; stays: string; ifNothing: string; check: string; effort: string;
  refuseReasons: string[];
}

export function cardText(item: Item, names: Record<string, string>, vertical: string, lang: Lang): CardText {
  const p = item.proposal, f = p.facts, F = formatters(lang), en = lang === 'en';
  // names are data: shown in quotes, cut if very long, never able to pose as part of an instruction
  const clip = (x: string) => (x.length > 60 ? x.slice(0, 59) + '…' : x);
  const client = clip(names[p.clientId] ?? p.clientId), camp = p.campaignId ? clip(names[p.campaignId] ?? p.campaignId) : '';
  const W = resultWords(vertical, lang), one = W.one, many = W.many;
  const n = (k: string) => Number(f[k] ?? 0), s = (k: string) => String(f[k] ?? '');
  const q = (x: string) => (en ? `"${x}"` : `„${x}“`);
  const days = (k: number) => (en ? `${k} ${k === 1 ? 'day' : 'days'}` : `${k} ${k === 1 ? 'ден' : 'дни'}`);
  const results = (k: number) => `${F.int(k)} ${Math.round(k) === 1 ? one : many}`;
  const open1 = en ? `Open Google Ads and choose the account ${q(client)} (the account name is at the top left). Check the name twice: several clients have campaigns with similar names.`
    : `Отвори Google Ads и избери акаунта ${q(client)} (името на акаунта е горе вляво). Провери името два пъти: няколко клиента имат кампании с подобни имена.`;
  const budgetSteps = (to: number) => en ? [
    open1, 'In the left menu click "Campaigns", then "Campaigns" again to see the list.', `Find the row ${q(camp)}.`,
    'In the "Budget" column move the mouse over the amount and click the small pencil.',
    `Type ${F.typed(to)} (that is ${F.moneyExact(to)}). This is the amount PER DAY, not per month. Click "Save".`,
  ] : [
    open1, 'В лявото меню кликни „Campaigns“, после пак „Campaigns“, за да видиш списъка.', `Намери реда ${q(camp)}.`,
    'В колоната „Budget“ посочи сумата с мишката и кликни малкия молив.',
    `Напиши ${F.typed(to)} (тоест ${F.moneyExact(to)}; с точка, както го приема Google Ads). Това е сумата НА ДЕН, не на месец. Кликни „Save“.`,
  ];
  const budgetWrong = en ? ['If the "Budget" column shows a name with a small "shared" label instead of an amount, several campaigns draw from one budget. Do not change it. Choose "Ask me again in a week" and tell the account lead.', 'On a single day Google may spend up to twice the daily budget. That is normal and evens out over the month.']
    : ['Ако в колоната „Budget“ вместо сума има име с малък етикет „shared“, няколко кампании теглят от един бюджет. Не го променяй. Избери „Попитай ме пак след седмица“ и кажи на отговорника за акаунта.', 'В отделен ден Google може да похарчи до двойно над дневния бюджет. Това е нормално и се изравнява в рамките на месеца.'];
  const budgetUndo = (back: number) => en ? `Repeat the same steps and type the amount it had before your change: ${F.moneyExact(back)} per day.` : `Повтори същите стъпки и напиши сумата отпреди твоята промяна: ${F.moneyExact(back)} на ден.`;
  const prePost = (d: string) => en ? `On ${F.date(d)} the desk compares the two weeks after your change with the weeks before it, and uses this client's other campaigns to tell a real effect from a busy or quiet season. It waits until then because late conversions need time to arrive. You do not need to do anything.`
    : `На ${F.date(d)} бюрото сравнява двете седмици след твоята промяна със седмиците преди нея и използва другите кампании на клиента, за да различи истински ефект от силен или слаб сезон. Чака дотогава, защото закъснелите конверсии имат нужда от време, за да пристигнат. Не е нужно да правиш нищо.`;

  const base = {
    cls: ui(p.cls, lang), client, where: camp,
    worth: p.value ? ui('worth', lang, { mid: F.money(p.value.mid) }) : '',
    worthRange: p.value ? ui('worthRange', lang, { low: F.money(p.value.low), high: F.money(p.value.high) }) : '',
    strength: ui(p.strength === 'fact' ? 'stFact' : p.strength === 'strong' ? 'stStrong' : 'stModerate', lang),
    strengthHelp: ui(p.strength === 'fact' ? 'stFactHelp' : p.strength === 'strong' ? 'stStrongHelp' : 'stModerateHelp', lang),
    effort: ui('effort', lang, { n: p.effortMin }), before: [] as string[], handover: null as CardText['handover'],
  };
  const reasons = (...keys: string[]) => [...keys, 'client_asked_not_to', 'already_done', 'evidence_not_convincing', 'wrong_timing'];

  switch (p.kind) {
    case 'tracking_stopped': {
      const known = n('statusKnown') === 1, site = n('siteEvents'), name = s('actionName'), long = n('longOutage') === 1;
      const why = en ? [
        known ? `In Google Ads the setting that counts results, ${q(name)}, is switched off or removed. This is read directly from the account.` : `In these ${days(n('zeroDays'))} the ads were clicked ${F.int(n('clicks'))} times. That many clicks normally bring at least ${results(Math.max(1, n('expected')))}, even at a slow pace. Getting none by chance is very unlikely.`,
        site > 0 ? `The website's own counter (Google Analytics, all visitors) still recorded ${results(site)} in the same days. So visitors are still converting — it is the counting in Google Ads that broke.` : 'The website\'s own counter (Google Analytics) recorded none either. The form or checkout itself may be broken — test it first.',
      ] : [
        known ? `В Google Ads настройката, която брои резултатите, ${q(name)}, е изключена или премахната. Това е прочетено директно от акаунта.` : `През тези ${days(n('zeroDays'))} рекламите са кликнати ${F.int(n('clicks'))} пъти. Толкова кликове обикновено носят поне ${results(Math.max(1, n('expected')))} дори при слабо темпо. Да няма нито едно по случайност е много малко вероятно.`,
        site > 0 ? `Собственият брояч на сайта (Google Analytics, всички посетители) е записал ${results(site)} през същите дни. Значи посетителите продължават да стават клиенти — счупено е броенето в Google Ads.` : 'Собственият брояч на сайта (Google Analytics) също не е записал нищо. Възможно е самата форма или количка да е счупена — първо я изпробвай.',
      ];
      const shop = vertical === 'ecommerce', silent = n('siteSilent') === 1;
      const testFirst = en ? `First test the website yourself: ${shop ? 'place a test order' : 'send a test enquiry'} the way a visitor would. If it does not go through, stop here: tell the account lead at once and send the message below. The ads are paying for visitors who cannot ${shop ? 'buy' : 'enquire'}.`
        : `Първо изпробвай сайта сам: ${shop ? 'направи тестова поръчка' : 'изпрати тестово запитване'}, както би го направил посетител. Ако не минава, спри дотук: кажи веднага на отговорника за акаунта и изпрати съобщението по-долу. Рекламите плащат за посетители, които не могат да ${shop ? 'купят' : 'изпратят запитване'}.`;
      const steps = en ? [...(silent ? [testFirst] : []), open1, 'In the left menu click "Goals", then "Conversions", then "Summary".',
        `Find the row ${q(name)} and read its "Status" column.`,
        `If the row is missing: above the table set the status filter to "All". If the row ${q(name)} then shows "Removed", tick only that row, click "Edit" and choose "Enable". There is nothing else to press: the row returns to the list. Do not enable any other removed row — that could count results twice.`,
        'If the status shows a warning such as "No recent conversions" or "Inactive": the code on the website has stopped reporting. This is not yours to fix. Send the message below to the person who looks after the website.',
        'If the status says anything else that you do not recognise, change nothing: copy the exact words and send them to the account lead.',
        ...(long ? [`When counting works again, tell the account lead that results were not counted from ${F.date(s('zeroFrom'))} until the fix. The lead decides whether Google's automatic bidding should be told to ignore those days. Do not change bidding settings yourself.`] : []),
        'Do not change budgets or ads while the counting is broken.']
        : [...(silent ? [testFirst] : []), open1, 'В лявото меню кликни „Goals“, после „Conversions“, после „Summary“.',
          `Намери реда ${q(name)} и прочети колоната „Status“.`,
          `Ако редът липсва: над таблицата сложи филтъра за статус на „All“. Ако тогава редът ${q(name)} показва „Removed“, сложи отметка само на него, кликни „Edit“ и избери „Enable“. Няма какво друго да натискаш: редът се връща в списъка. Не включвай друг премахнат ред — това може да брои резултатите двойно.`,
          'Ако статусът показва предупреждение като „No recent conversions“ или „Inactive“: кодът на сайта е спрял да изпраща данни. Това не е за теб да го поправяш. Изпрати съобщението по-долу на човека, който се грижи за сайта.',
          'Ако статусът показва нещо друго, което не разпознаваш, не променяй нищо: препиши точните думи и ги изпрати на отговорника за акаунта.',
          ...(long ? [`Когато броенето тръгне отново, кажи на отговорника за акаунта, че резултатите не са броени от ${F.date(s('zeroFrom'))} до поправката. Той решава дали автоматичното наддаване на Google да пренебрегне тези дни. Не променяй сам настройките на наддаването.`] : []),
          'Не променяй бюджети и реклами, докато броенето е счупено.'];
      return { ...base,
        title: known ? (en ? `Counting of ${many} switched off` : `Броенето на ${many} е изключено`) : (en ? `No ${many} counted for ${days(n('zeroDays'))}` : `${days(n('zeroDays'))} без преброени ${many}`),
        headline: silent && known ? (en ? `Two things at once since ${F.date(s('zeroFrom'))}: the setting that counts ${many} in Google Ads, ${q(name)}, is switched off, and the website's own counter shows none either. Test the ${shop ? 'checkout' : 'form'} first, then switch the counting back on.` : `Две неща едновременно от ${F.date(s('zeroFrom'))}: настройката, която брои ${many} в Google Ads, ${q(name)}, е изключена, а и собственият брояч на сайта не показва нищо. Първо изпробвай ${shop ? 'количката' : 'формата'}, после включи броенето обратно.`)
          : silent ? (en ? `No ${many} recorded since ${F.date(s('zeroFrom'))} — not in Google Ads and not on the website's own counter. The ${shop ? 'checkout' : 'form'} may be broken.` : `От ${F.date(s('zeroFrom'))} няма записани ${many} — нито в Google Ads, нито в собствения брояч на сайта. Възможно е ${one === 'поръчка' ? 'количката' : 'формата'} да е счупена.`)
          : known ? (en ? `The setting that counts ${many} in Google Ads, ${q(name)}, has been switched off. Nothing has been counted since ${F.date(s('zeroFrom'))}.` : `Настройката, която брои ${many} в Google Ads, ${q(name)}, е изключена. От ${F.date(s('zeroFrom'))} не се брои нищо.`)
          : (en ? `The ads still get clicks, but ${W.none} been counted for ${days(n('zeroDays'))} (since ${F.date(s('zeroFrom'))}).` : `Рекламите получават кликове, но от ${days(n('zeroDays'))} (от ${F.date(s('zeroFrom'))}) не е ${W.noneCounted}.`),
        worth: en ? 'No money estimate: everything else we measure depends on this.' : 'Без оценка в пари: всичко останало, което мерим, зависи от това.', worthRange: '',
        why,
        say: n('siteSilent') === 1 ? (en ? `Since ${F.date(s('zeroFrom'))} neither of our two counters has recorded any ${many}. That can be a fault in the counting or in the ${shop ? 'checkout' : 'form'} itself; we do not know yet which. We are testing the ${shop ? 'checkout' : 'form'} today and will tell you what we find.` : `От ${F.date(s('zeroFrom'))} нито един от двата ни брояча не е записал ${many}. Причината може да е в броенето или в ${shop ? 'самата количка' : 'самата форма'}; още не знаем кое от двете. Днес изпробваме ${shop ? 'количката' : 'формата'} и ще ви кажем какво сме открили.`) : en ? `Google Ads has stopped counting your ${many}. The ads are still running, but until this is fixed we cannot see what works, and Google's automatic bidding has nothing to learn from.` : `Google Ads е спрял да брои вашите ${many}. Рекламите продължават да вървят, но докато това не се оправи, не виждаме кое работи, а автоматичното наддаване на Google няма от какво да се учи.`,
        before: [
          ...(n('veryLong') === 1 ? [en ? `This has lasted ${days(n('zeroDays'))}. Tell the account lead today: after this long, Google's automatic bidding needs a decision only the lead can take.` : `Това продължава от ${days(n('zeroDays'))}. Кажи на отговорника за акаунта още днес: след толкова време автоматичното наддаване на Google има нужда от решение, което само той може да вземе.`] : []),
          ...(known ? [en ? `Someone removed or switched off ${q(name)}${s('removedOn') ? ' on ' + F.date(s('removedOn')) : ''}. Ask the account lead whether that was on purpose before you switch it back on.` : `Някой е премахнал или изключил ${q(name)}${s('removedOn') ? ' на ' + F.date(s('removedOn')) : ''}. Попитай отговорника за акаунта дали е било нарочно, преди да го включиш обратно.`] : []),
        ],
        steps,
        handover: { to: en ? 'The person who looks after the client\'s website (the account lead knows who). After sending, press "Ask me again in a week".' : 'Човекът, който се грижи за сайта на клиента (отговорникът за акаунта знае кой е). След като го изпратиш, натисни „Попитай ме пак след седмица“.',
          message: n('siteSilent') === 1 ? (en ? `Hello, since ${F.date(s('zeroFrom'))} neither Google Ads nor Google Analytics has recorded any ${many} from the website. Could you test the ${one === 'order' ? 'checkout' : 'enquiry form'} today and tell me whether it works? The ads are still sending visitors. Thank you.` : `Здравейте, от ${F.date(s('zeroFrom'))} нито Google Ads, нито Google Analytics са записали ${many} от сайта. Може ли днес да изпробвате ${one === 'поръчка' ? 'количката' : 'формата за запитване'} и да ми кажете дали работи? Рекламите продължават да водят посетители. Благодаря.`) : en ? `Hello, since ${F.date(s('zeroFrom'))} Google Ads has not recorded any ${many} from the website, although visitors still click the ads. Could you check that the Google tag still runs on the page shown after ${W.a} is completed (the "thank you" page), and tell me when it is fixed? Thank you.`
            : `Здравейте, от ${F.date(s('zeroFrom'))} Google Ads не е записал ${W.none} от сайта, въпреки че посетителите продължават да кликат на рекламите. Може ли да проверите дали Google тагът все още се зарежда на страницата, която се показва след завършване на ${one === 'поръчка' ? 'поръчка' : 'запитване'} (страницата „Благодарим“), и да ми кажете, когато е оправено? Благодаря.` },
        after: en ? `Within a day the "Status" of ${q(name)} shows no warning and today's "Conversions" figure is above zero.` : `До един ден „Status“ на ${q(name)} е без предупреждение, а числото „Conversions“ за днес е над нула.`,
        wrong: en ? ['If after 24 hours nothing has changed, the cause is on the website. Send the message below and choose "Ask me again in a week".'] : ['Ако след 24 часа нищо не се е променило, причината е в сайта. Изпрати съобщението по-долу и избери „Попитай ме пак след седмица“.'],
        undo: en ? 'Nothing to undo: you only switch the counting back on.' : 'Няма какво да се връща: само включваш броенето обратно.',
        changes: en ? `New ${many} are counted again from the moment it is fixed.` : `Новите ${many} се броят отново от момента на поправката.`,
        stays: en ? 'Budgets and ads are not touched. The days already missed cannot be recovered.' : 'Бюджетите и рекламите не се пипат. Вече пропуснатите дни не могат да се възстановят.',
        ifNothing: en ? 'Each further day, automatic bidding has less to learn from and this month\'s report shows fewer results than really happened.' : 'С всеки следващ ден автоматичното наддаване има все по-малко, от което да се учи, а отчетът за месеца показва по-малко резултати от реалните.',
        check: en ? `The desk looks again on ${F.date(p.readOn)}: "fixed" means new ${many} are being counted.` : `Бюрото поглежда пак на ${F.date(p.readOn)}: „оправено“ значи, че новите ${many} се броят.`,
        refuseReasons: reasons(),
      };
    }
    case 'ads_disapproved': {
      const stopped = n('stopped') === 1, topic = s('topic');
      return { ...base,
        title: en ? (stopped ? `${q(camp)} is not shown: ad rejected` : `${q(camp)} shown ${n('dropPct')}% less: ad rejected`) : (stopped ? `${q(camp)} не се показва: отхвърлена реклама` : `${q(camp)} се показва с ${n('dropPct')}% по-малко: отхвърлена реклама`),
        headline: en ? (stopped ? `Google rejected an ad and the campaign ${q(camp)} has stopped being shown.` : `Google rejected an ad and the campaign ${q(camp)} is shown ${n('dropPct')}% less than usual.`)
          : (stopped ? `Google отхвърли реклама и кампанията ${q(camp)} спря да се показва.` : `Google отхвърли реклама и кампанията ${q(camp)} се показва с ${n('dropPct')}% по-малко от обичайното.`),
        worth: p.value ? base.worth : (en ? `No money estimate. It was bringing about ${results(n('conversionsLost'))} a month that are now lost.` : `Без оценка в пари. Носеше около ${results(n('conversionsLost'))} на месец, които сега се губят.`),
        why: en ? [`Google marks ${n('adsRejected')} of ${n('adsTotal')} ad(s) in this campaign as "Disapproved". The reason it gives: ${q(topic)}.`, `The campaign is usually shown about ${F.int(n('impressionsUsual'))} times a day. Yesterday it was shown ${F.int(n('impressionsRecent'))} times.`]
          : [`Google отбелязва ${n('adsRejected')} от ${n('adsTotal')} реклами в тази кампания като „Disapproved“ (неодобрена). Причината, която дава: ${q(topic)}.`, `Кампанията обикновено се показва около ${F.int(n('impressionsUsual'))} пъти на ден. Вчера е показана ${F.int(n('impressionsRecent'))} пъти.`],
        say: en ? (stopped ? 'Google rejected an ad, so that campaign is not being shown at the moment.' : 'Google rejected one of the ads, so that campaign is being shown less than usual.') + ' We are having the cause fixed and asking Google to check the ad again; that usually takes one working day.'
          : (stopped ? 'Google отхвърли реклама и в момента тази кампания не се показва.' : 'Google отхвърли една от рекламите и тази кампания се показва по-малко от обичайното.') + ' Отстраняваме причината и искаме от Google нова проверка; обикновено отнема един работен ден.',
        before: stopped ? [en ? 'This campaign is not being shown at all. Tell the account lead today, before you start.' : 'Тази кампания изобщо не се показва. Кажи на отговорника за акаунта още днес, преди да започнеш.'] : [],
        steps: en ? [open1, 'In the left menu click "Campaigns", then "Ads".', `In the table find the ad of the campaign ${q(camp)} whose "Status" column says "Disapproved".`,
          'Move the mouse over the word "Disapproved". A box opens with the exact reason. Read it.',
          'If the reason is about the page the ad leads to (for example "Destination not working"): open the ad\'s address (the "Final URL" shown under the ad when you click the pencil) in your browser and on your phone. Whether or not it opens for you, send the message below to the person who looks after the website — Google\'s checker may be blocked even when the page opens for people. Then STOP: the next two steps are for later or for a different reason.',
          'If the reason is about the ad\'s wording: click the pencil next to the ad, correct only the part the reason names, and click "Save". Google checks the ad again automatically.',
          'When the website person confirms the page is fixed: open the same box, click "Appeal", choose "Made changes to comply with policy", leave "This ad" selected and click "Submit". Then press "I will do this" in the desk.',
          'If the reason is about something else, or you are not sure what it means, do not change anything: ask the account lead.']
          : [open1, 'В лявото меню кликни „Campaigns“, после „Ads“.', `В таблицата намери рекламата на кампанията ${q(camp)}, при която колоната „Status“ показва „Disapproved“.`,
            'Посочи с мишката думата „Disapproved“. Отваря се прозорче с точната причина. Прочети я.',
            'Ако причината е свързана със страницата, към която води рекламата (например „Destination not working“): отвори адреса на рекламата („Final URL“, показан под рекламата, когато кликнеш молива) в браузъра и на телефона. Независимо дали при теб се отваря, изпрати съобщението по-долу на човека, който се грижи за сайта — проверката на Google може да е блокирана, дори когато страницата се отваря за хората. После СПРИ: следващите две стъпки са за по-късно или за друга причина.',
            'Ако причината е свързана с текста на рекламата: кликни молива до рекламата, поправи само частта, която причината назовава, и кликни „Save“. Google проверява рекламата отново автоматично.',
            'Когато човекът за сайта потвърди, че страницата е оправена: отвори същото прозорче, кликни „Appeal“, избери „Made changes to comply with policy“, остави избрано „This ad“ и кликни „Submit“. После натисни „Ще го направя“ в бюрото.',
            'Ако причината е за нещо друго или не си сигурен какво значи, не променяй нищо: попитай отговорника за акаунта.'],
        handover: { to: en ? 'The person who looks after the client\'s website (the account lead knows who). After sending, press "Ask me again in a week".' : 'Човекът, който се грижи за сайта на клиента (отговорникът за акаунта знае кой е). След като го изпратиш, натисни „Попитай ме пак след седмица“.',
          message: en ? `Hello, Google has rejected an ad for the campaign ${q(camp)} with the reason ${q(topic)}. Could you check that the page the ad leads to opens correctly on computer and phone, and that Google's automatic checker (AdsBot) is not blocked by the firewall or by country? Please tell me when it is fixed so I can ask Google to review the ad again. Thank you.`
            : `Здравейте, Google отхвърли реклама за кампанията ${q(camp)} с причина ${q(topic)}. Може ли да проверите дали страницата, към която води рекламата, се отваря правилно на компютър и телефон, и дали автоматичната проверка на Google (AdsBot) не е блокирана от защитната стена или по държава? Моля, кажете ми, когато е оправено, за да поискам от Google нова проверка на рекламата. Благодаря.` },
        after: en ? 'The ad\'s status changes to "Under review" (Google is checking it) and then, usually within one working day, to "Eligible" (it may be shown again).' : 'Статусът на рекламата става „Under review“ (Google я проверява), а после, обикновено до един работен ден, „Eligible“ (може отново да се показва).',
        wrong: en ? ['If it turns "Disapproved" again, the cause is not fixed yet. Read the reason again. Do not edit the wording just to force a new check, and do not create a copy of the ad to get around it: Google treats both as a violation.'] : ['Ако отново стане „Disapproved“, причината още не е оправена. Прочети я пак. Не редактирай текста само за да предизвикаш нова проверка и не създавай копие на рекламата, за да я заобиколиш: Google смята и двете за нарушение.'],
        undo: en ? 'Nothing to undo: you are restoring the ad, not changing the plan.' : 'Няма какво да се връща: възстановяваш рекламата, не променяш плана.',
        changes: en ? `The campaign is shown as before. The lost showings were worth about ${results(n('conversionsLost'))} a month.` : `Кампанията се показва както преди. Изгубените показвания носеха около ${results(n('conversionsLost'))} на месец.`,
        stays: en ? 'Budgets and the other campaigns are not touched.' : 'Бюджетите и останалите кампании не се пипат.',
        ifNothing: en ? 'The rejected ad stays off and its results are lost every day.' : 'Отхвърлената реклама остава спряна и резултатите ѝ се губят всеки ден.',
        check: en ? `The desk looks again on ${F.date(p.readOn)}: "fixed" means the ad is approved and the campaign is shown as usual.` : `Бюрото поглежда пак на ${F.date(p.readOn)}: „оправено“ значи, че рекламата е одобрена и кампанията се показва както обикновено.`,
        refuseReasons: reasons(),
      };
    }
    case 'budget_overpace': {
      const changed = s('changedOn') !== '' && n('budgetOld') > 0;
      const why = en ? [`${q(camp)} now spends about ${F.money(n('spendNow'))} a day. Before, it spent about ${F.money(n('spendBefore'))} a day.`] : [`${q(camp)} вече харчи около ${F.money(n('spendNow'))} на ден. Преди харчеше около ${F.money(n('spendBefore'))} на ден.`];
      if (changed) why.push(en ? `On ${F.date(s('changedOn'))} someone changed its daily budget from ${F.moneyExact(n('budgetOld'))} to ${F.moneyExact(n('budgetNow'))}.` : `На ${F.date(s('changedOn'))} някой е променил дневния ѝ бюджет от ${F.moneyExact(n('budgetOld'))} на ${F.moneyExact(n('budgetNow'))}.`);
      if (n('mayBeEarning') === 1) why.push(en ? 'We cannot yet tell whether the extra money brings enough results — there are too few to judge. Going over the agreed budget is a fact either way.' : 'Още не можем да кажем дали допълнителните пари носят достатъчно резултати — те са твърде малко за преценка. Превишаването на договорения бюджет е факт и в двата случая.');
      const late = n('tooLate') === 1, left = n('daysLeft');
      if (late) why.push(en ? `Only ${days(left)} of the month are left. Lowering the budget now saves about ${F.money(n('canStillSave'))} of the ${F.money(n('overBy'))}; the rest is already spent.` : `От месеца остават само ${days(left)}. Намаляването на бюджета сега спестява около ${F.money(n('canStillSave'))} от ${F.money(n('overBy'))}; останалото вече е похарчено.`);
      return { ...base,
        title: en ? `Heading ${n('overPct')}% over the agreed budget` : `Върви към ${n('overPct')}% над договорения бюджет`,
        headline: late ? (en ? `This month will end at about ${F.money(n('projected'))}; the agreed budget is ${F.money(n('plan'))}. It is too late to win that back this month. Tell the account lead today and lower the budget so next month starts at the agreed pace.` : `Този месец ще приключи с около ${F.money(n('projected'))}; договореният бюджет е ${F.money(n('plan'))}. Вече е късно това да се навакса този месец. Кажи на отговорника за акаунта още днес и намали бюджета, за да започне следващият месец с договореното темпо.`)
          : en ? `This month is heading for ${F.money(n('projected'))} of spend. The agreed budget is ${F.money(n('plan'))}.` : `Този месец върви към ${F.money(n('projected'))} разход. Договореният бюджет е ${F.money(n('plan'))}.`,
        worth: en ? `About ${F.money(n('overBy'))} over the agreed budget this month if nothing changes.` : `Около ${F.money(n('overBy'))} над договорения бюджет този месец, ако нищо не се промени.`, worthRange: '',
        why,
        before: [...(late ? [en ? 'Tell the account lead today that this month ends above the agreed budget. The client should hear it from us before they see the invoice.' : 'Кажи на отговорника за акаунта още днес, че месецът приключва над договорения бюджет. Клиентът трябва да го научи от нас, преди да види фактурата.'] : []), ...(en ? [changed ? `Ask the account lead who raised the budget on ${F.date(s('changedOn'))}. If the client agreed to spend more, do not change anything: choose "No — the client approved the higher budget".` : 'Ask the account lead whether the client agreed to spend more. If yes, choose "No — the client approved the higher budget".']
          : [changed ? `Попитай отговорника за акаунта кой е вдигнал бюджета на ${F.date(s('changedOn'))}. Ако клиентът се е съгласил да харчи повече, не променяй нищо: избери „Не — клиентът одобри по-високия бюджет“.` : 'Попитай отговорника за акаунта дали клиентът се е съгласил да харчи повече. Ако да, избери „Не — клиентът одобри по-високия бюджет“.'])],
        say: late ? (en ? `This month we will end about ${F.money(n('overBy'))} above what you approved, and it is too late in the month to win that back. I am bringing one campaign's daily budget back down now so that next month starts at the agreed pace.` : `Този месец ще приключим с около ${F.money(n('overBy'))} над одобреното и вече е късно това да се навакса. Връщам дневния бюджет на една кампания надолу сега, за да започне следващият месец с договореното темпо.`) : en ? `At the current pace we would spend about ${F.money(n('overBy'))} more than you approved this month, so I am bringing one campaign's daily budget back down. If you would rather keep the higher spend, tell me and we will update the plan.` : `С текущото темпо ще похарчим около ${F.money(n('overBy'))} повече от одобреното за месеца, затова връщам дневния бюджет на една кампания надолу. Ако предпочитате по-високия разход, кажете ми и ще обновим плана.`,
        steps: budgetSteps(n('budgetNew')),
        after: en ? `The "Budget" column of ${q(camp)} shows ${F.moneyExact(n('budgetNew'))}/day. Its daily spend falls from today.` : `Колоната „Budget“ на ${q(camp)} показва ${F.moneyExact(n('budgetNew'))}/ден. Дневният ѝ разход намалява още от днес.`,
        wrong: budgetWrong, undo: budgetUndo(n('budgetNow')),
        changes: en ? `${q(camp)} may spend about ${F.moneyExact(n('budgetNew'))} a day instead of ${F.moneyExact(n('budgetNow'))}. Money already spent this month is not recovered.` : `${q(camp)} ще може да харчи около ${F.moneyExact(n('budgetNew'))} на ден вместо ${F.moneyExact(n('budgetNow'))}. Вече похарченото този месец не се връща.`,
        stays: en ? 'The other campaigns, the ads and the bidding are not touched.' : 'Останалите кампании, рекламите и наддаването не се пипат.',
        ifNothing: late ? (en ? `This month ends about ${F.money(n('overBy'))} above what the client approved, and next month starts at the same pace.` : `Месецът приключва с около ${F.money(n('overBy'))} над одобреното от клиента, а следващият започва със същото темпо.`) : en ? `The month ends about ${F.money(n('overBy'))} above what the client approved.` : `Месецът приключва с около ${F.money(n('overBy'))} над одобреното от клиента.`,
        check: prePost(p.readOn), refuseReasons: reasons('client_approved_budget'),
      };
    }
    case 'budget_limited_winner': {
      const cpa = s('goalKind') === 'cpa';
      return { ...base,
        title: en ? `${q(camp)}: beats the goal, short of budget` : `${q(camp)}: по-добра от целта, не ѝ стига бюджет`,
        headline: en ? `${q(camp)} brings ${many} cheaper than the goal, but its daily budget is too small: it misses about ${F.pct(n('lost'))} of the searches it could appear for.` : `${q(camp)} носи ${many} по-евтино от целта, но дневният ѝ бюджет е малък: изпуска около ${F.pct(n('lost'))} от търсенията, при които може да се покаже.`,
        why: en ? [cpa ? `In the last ${days(n('days'))} it brought ${results(n('conversions'))} for ${F.money(n('cost'))}. That is ${F.moneyExact(n('goalNow'))} each; the goal allows ${F.moneyExact(n('target'))}.` : `In the last ${days(n('days'))} it spent ${F.money(n('cost'))} and brought ${results(n('conversions'))}: ${F.moneyExact(n('goalNow'))} of sales for every €1; the goal is ${F.moneyExact(n('target'))}.`,
          cpa ? `Small numbers jump around, so the honest statement is a range: ${W.a} costs between ${F.moneyExact(n('cpaLow'))} and ${F.moneyExact(n('cpaHigh'))}.` : 'Even allowing for luck, the return stays above the goal.',
          `It spends about ${F.money(n('spendDay'))} a day of a ${F.moneyExact(n('budgetNow'))} daily budget: the budget is what stops it.`,
          `With the raise, the whole account would spend about ${F.money(n('afterRaise'))} a month; the agreed budget is ${F.money(n('plan'))}.`, ...(p.value && p.value.low < 0 ? [ui('mayLose', lang)] : [])]
          : [cpa ? `За последните ${days(n('days'))} донесе ${results(n('conversions'))} за ${F.money(n('cost'))}. Това е по ${F.moneyExact(n('goalNow'))}; целта позволява ${F.moneyExact(n('target'))}.` : `За последните ${days(n('days'))} похарчи ${F.money(n('cost'))} и донесе ${results(n('conversions'))}: ${F.moneyExact(n('goalNow'))} продажби на всяко 1 €; целта е ${F.moneyExact(n('target'))}.`,
            cpa ? `Малките числа скачат, затова честното твърдение е диапазон: ${W.a} струва между ${F.moneyExact(n('cpaLow'))} и ${F.moneyExact(n('cpaHigh'))}.` : 'Дори с отчитане на случайността възвръщаемостта остава над целта.',
            `Харчи около ${F.money(n('spendDay'))} на ден при дневен бюджет ${F.moneyExact(n('budgetNow'))}: спира я бюджетът.`,
            `С увеличението целият акаунт би харчил около ${F.money(n('afterRaise'))} на месец; договореният бюджет е ${F.money(n('plan'))}.`, ...(p.value && p.value.low < 0 ? [ui('mayLose', lang)] : [])],
        say: en ? 'This campaign brings results for less than your goal and its daily budget holds it back, so we are giving it a little more. The account as a whole stays within the agreed monthly budget.' : 'Тази кампания носи резултати по-евтино от вашата цел, а дневният бюджет я ограничава, затова ѝ даваме малко повече. Акаунтът като цяло остава в договорения месечен бюджет.',
        before: [en ? `In the campaign list, look at the "Status" column of ${q(camp)}. It should say "Limited by budget". If it says anything else, do not raise the budget: choose "No — the evidence does not convince me".` : `В списъка с кампании виж колоната „Status“ на ${q(camp)}. Трябва да пише „Limited by budget“. Ако пише друго, не вдигай бюджета: избери „Не — доказателството не ме убеждава“.`],
        steps: budgetSteps(n('budgetNew')),
        after: en ? `The "Budget" column of ${q(camp)} shows ${F.moneyExact(n('budgetNew'))}/day.` : `Колоната „Budget“ на ${q(camp)} показва ${F.moneyExact(n('budgetNew'))}/ден.`,
        wrong: budgetWrong, undo: budgetUndo(n('budgetNow')),
        changes: en ? `About ${F.money(n('extraCost'))} more spend a month on this campaign (from ${F.moneyExact(n('budgetNow'))} to ${F.moneyExact(n('budgetNew'))} a day), and more ${many} at a price better than the goal.` : `Около ${F.money(n('extraCost'))} повече разход на месец за тази кампания (от ${F.moneyExact(n('budgetNow'))} на ${F.moneyExact(n('budgetNew'))} на ден) и повече ${many} на цена, по-добра от целта.`,
        stays: en ? 'The other campaigns are not touched.' : 'Останалите кампании не се пипат.',
        ifNothing: en ? 'The best-value campaign keeps missing searches it could have answered.' : 'Кампанията с най-добра стойност продължава да изпуска търсения, на които можеше да отговори.',
        check: prePost(p.readOn), refuseReasons: reasons(),
      };
    }
    case 'wasted_search_term': {
      const term = s('term');
      return { ...base,
        title: en ? `Search ${q(term)}: ${F.int(n('clicks'))} clicks, no ${many}` : `Търсене ${q(term)}: ${F.int(n('clicks'))} клика, без ${many}`,
        headline: en ? `People who searched ${q(term)} clicked ${F.int(n('clicks'))} times and cost ${F.money(n('cost'))} in ${days(n('days'))}. None of them ${W.did}.` : `Хора, търсили ${q(term)}, са кликнали ${F.int(n('clicks'))} пъти и са стрували ${F.money(n('cost'))} за ${days(n('days'))}. Нито един не ${W.did}.`,
        why: en ? [`In this campaign about ${F.num(n('usualPer100'))} of every 100 clicks become ${many}. So ${F.int(n('clicks'))} clicks would normally bring about ${results(n('expected'))}.`, `Even a search that is ${n('weakerPct')}% worse than usual would have brought about ${results(n('expectedReduced'))}. Zero is too unlikely to be bad luck.`]
          : [`В тази кампания около ${F.num(n('usualPer100'))} от всеки 100 клика стават ${many}. Значи ${F.int(n('clicks'))} клика обикновено биха донесли около ${results(n('expected'))}.`, `Дори търсене, което е с ${n('weakerPct')}% по-слабо от обичайното, би донесло около ${results(n('expectedReduced'))}. Нула е твърде малко вероятно, за да е лош късмет.`],
        before: en ? [`Read the search itself: ${q(term)}. If you are not sure whether the client sells this, ask the account lead before blocking. If the client does sell it, or the words show the person wants to buy, choose "No — this search is something the client sells".`]
          : [`Прочети самото търсене: ${q(term)}. Ако не си сигурен дали клиентът продава това, попитай отговорника за акаунта, преди да го спреш. Ако клиентът го продава или думите показват, че човекът иска да купи, избери „Не — това търсене е нещо, което клиентът продава“.`],
        say: en ? `In ${days(n('days'))}, ${F.int(n('clicks'))} people who searched for ${q(term)} clicked your ad and none of them ${W.did}, so we will stop showing the ad for that search.` : `За ${days(n('days'))} ${F.int(n('clicks'))} души, търсили ${q(term)}, са кликнали на рекламата и нито един не ${W.did}, затова спираме да показваме рекламата при това търсене.`,
        steps: en ? [open1,
          'In the left menu click "Campaigns", then "Audiences, keywords and content", then "Search keywords".', 'At the top of the page click the tab "Negative search keywords".',
          `Click the blue plus button. Choose "Add negative keywords", then under "Add to" choose "Campaign" (not "Account", not "Ad group") and pick ${q(camp)}.`,
          `In the text box type the search WITH the square brackets, exactly like this: [${term}]`, 'Before saving, look at the box again: the brackets must be there. Click "Save".']
          : [open1,
            'В лявото меню кликни „Campaigns“, после „Audiences, keywords and content“, после „Search keywords“.', 'В горната част на страницата кликни раздела „Negative search keywords“.',
            `Кликни синия бутон с плюс. Избери „Add negative keywords“, после под „Add to“ избери „Campaign“ (не „Account“, не „Ad group“) и посочи ${q(camp)}.`,
            `В текстовото поле напиши търсенето С квадратните скоби, точно така: [${term}]`, 'Преди да запазиш, погледни полето още веднъж: скобите трябва да са там. Кликни „Save“.'],
        after: en ? `The list shows [${term}] with "Exact match" in the "Match type" column and ${q(camp)} in the "Added to" column.` : `Списъкът показва [${term}] с „Exact match“ в колоната „Match type“ и ${q(camp)} в колоната „Added to“.`,
        wrong: en ? ['If the "Match type" column says "Broad match" or "Phrase match", the square brackets were left out and Google will block more searches than intended. Remove the row and add it again with the brackets.'] : ['Ако колоната „Match type“ показва „Broad match“ или „Phrase match“, квадратните скоби са пропуснати и Google ще спре повече търсения от замисленото. Изтрий реда и го добави пак със скобите.'],
        undo: en ? 'Open the same list, tick the box next to the row, click "Edit" and choose "Remove". Tell the account lead about the client\'s complaint. Then open "Followed actions" in the desk, click this item, and press "Undo my decision" if the button is still there; the desk will not propose this search again for at least three months either way.' : 'Отвори същия списък, сложи отметка до реда, кликни „Edit“ и избери „Remove“. Кажи на отговорника за акаунта за оплакването на клиента. После отвори „Проследени действия“ в бюрото, отвори реда и натисни „Отмени решението ми“, ако бутонът още е там; и в двата случая бюрото няма да предложи това търсене отново поне три месеца.',
        changes: en ? `The ad is no longer shown to people who type exactly ${q(term)}. The money it used goes to searches that do bring ${many}.` : `Рекламата вече не се показва на хора, които пишат точно ${q(term)}. Парите, които е харчила, отиват за търсения, които носят ${many}.`,
        stays: en ? 'Every other search still shows the ads, including longer searches that contain these words. Budgets are not touched.' : 'При всички останали търсения рекламите се показват както досега, включително по-дълги търсения, които съдържат тези думи. Бюджетите не се пипат.',
        ifNothing: en ? 'We keep paying for clicks that have never brought a result.' : 'Продължаваме да плащаме за кликове, които никога не са донесли резултат.',
        check: prePost(p.readOn), refuseReasons: reasons('term_is_relevant'),
      };
    }
    case 'campaign_over_target': {
      const cpa = s('goalKind') === 'cpa';
      const typed = cpa ? F.typed(n('newTarget')) : `${n('newTargetPct')}%`;
      return { ...base,
        title: en ? `${q(camp)}: costs more than the goal allows` : `${q(camp)}: струва повече, отколкото целта позволява`,
        headline: en ? `${q(camp)} has cost clearly more per ${one} than the goal allows, for ${days(n('days'))}.` : `${q(camp)} от ${days(n('days'))} струва явно повече на ${one}, отколкото целта позволява.`,
        why: en ? [cpa ? `In that time it spent ${F.money(n('cost'))} and brought ${results(n('conversions'))}: ${F.moneyExact(n('cpa'))} each. The goal allows ${F.moneyExact(n('target'))}.` : `In that time it spent ${F.money(n('cost'))} and brought ${results(n('conversions'))}: ${F.moneyExact(n('roas'))} of sales for every €1. The goal is ${F.moneyExact(n('target'))}.`,
          `To meet the goal, that much money should have brought about ${results(n('shouldHave'))}. A gap this large over this long is too unlikely to be bad luck.`,
          `We move one step at a time: the price we ask Google to aim for is ${n('stepPct')}% better than today's, not the full goal. Asking for the full goal at once would make Google stop showing the ads.`,
          cpa ? `Today one ${one} costs ${F.moneyExact(n('cpa'))}. The next step is ${F.moneyExact(n('newTarget'))}.` : `Today every €1 brings ${F.moneyExact(n('roas'))} of sales. The next step is ${F.moneyExact(n('newTarget'))} for every €1. Google Ads wants this written as a percentage: ${F.moneyExact(n('newTarget'))} for every €1 is ${n('newTargetPct')}%.`]
          : [cpa ? `За това време похарчи ${F.money(n('cost'))} и донесе ${results(n('conversions'))}: по ${F.moneyExact(n('cpa'))}. Целта позволява ${F.moneyExact(n('target'))}.` : `За това време похарчи ${F.money(n('cost'))} и донесе ${results(n('conversions'))}: ${F.moneyExact(n('roas'))} продажби на всяко 1 €. Целта е ${F.moneyExact(n('target'))}.`,
            `За да покрие целта, с толкова пари трябваше да донесе около ${results(n('shouldHave'))}. Толкова голяма разлика за толкова дълго време е твърде малко вероятно да е лош късмет.`,
            `Движим се стъпка по стъпка: цената, към която искаме Google да се стреми, е с ${n('stepPct')}% по-добра от днешната, а не цялата цел. Ако поискаме цялата цел наведнъж, Google ще спре да показва рекламите.`,
            cpa ? `Днес ${one === 'поръчка' ? 'една поръчка' : 'едно запитване'} струва ${F.moneyExact(n('cpa'))}. Следващата стъпка е ${F.moneyExact(n('newTarget'))}.` : `Днес всяко 1 € носи ${F.moneyExact(n('roas'))} продажби. Следващата стъпка е ${F.moneyExact(n('newTarget'))} на всяко 1 €. Google Ads иска това като процент: ${F.moneyExact(n('newTarget'))} на всяко 1 € е ${n('newTargetPct')}%.`],
        before: en ? [`Open the campaign's search terms ("Campaigns" → "Insights and reports" → "Search terms", filtered to ${q(camp)}). If most of the money goes to searches the client does not sell, tell the account lead instead of continuing: the problem is the searches, not the price.`,
          'In the campaign\'s "Settings", section "Bidding", check what it says now and write it down — you need it if you undo this later. If it is not "Maximise conversions" or "Maximise conversion value", stop and tell the account lead.']
          : [`Отвори търсените фрази на кампанията („Campaigns“ → „Insights and reports“ → „Search terms“, филтрирано за ${q(camp)}). Ако повечето пари отиват за търсения, които клиентът не продава, кажи на отговорника за акаунта, вместо да продължаваш: проблемът е в търсенията, не в цената.`,
            'В „Settings“ на кампанията, секция „Bidding“, виж какво пише сега и си го запиши — ще ти трябва, ако по-късно връщаш промяната. Ако не е „Maximise conversions“ или „Maximise conversion value“, спри и кажи на отговорника за акаунта.'],
        say: en ? `This campaign has been more expensive than your goal for long enough that it is not bad luck. We are telling Google the price we are willing to pay per ${one}, so it stops bidding on the clicks that cost too much.` : `Тази кампания е по-скъпа от вашата цел от достатъчно дълго време, за да не е лош късмет. Казваме на Google каква цена сме готови да платим за ${one}, за да спре да наддава за кликовете, които струват твърде много.`,
        steps: en ? [open1, 'In the left menu click "Campaigns", then "Campaigns" again to see the list.', `Click the name ${q(camp)}, then click "Settings" in the menu of that campaign.`, 'Open the section "Bidding".',
          ...(cpa ? [`Tick the box "Set a target cost per action" and type ${typed}. If the box is already ticked with another amount, stop and ask the account lead.`] : ['Click "Change bid strategy" and choose "Conversion value" (this tells Google to aim for sales value, not the number of orders).', `Tick the box "Set a target return on ad spend" and type ${typed}.`]), 'Click "Save".']
          : [open1, 'В лявото меню кликни „Campaigns“, после пак „Campaigns“, за да видиш списъка.', `Кликни името ${q(camp)}, после „Settings“ в менюто на тази кампания.`, 'Отвори секцията „Bidding“.',
            ...(cpa ? [`Сложи отметка на „Set a target cost per action“ и напиши ${typed} (с точка). Ако отметката вече е сложена с друга сума, спри и попитай отговорника за акаунта.`] : ['Кликни „Change bid strategy“ и избери „Conversion value“ (така казваш на Google да се стреми към стойност на продажбите, а не към брой поръчки).', `Сложи отметка на „Set a target return on ad spend“ и напиши ${typed}.`]), 'Кликни „Save“.'],
        after: en ? `In the campaign list, the "Bid strategy type" column of ${q(camp)} now shows the target. For about a week the status may say "Learning".` : `В списъка с кампании колоната „Bid strategy type“ на ${q(camp)} вече показва целта. Около седмица статусът може да е „Learning“.`,
        wrong: en ? ['While the status says "Learning", Google\'s automatic bidding is settling in. Spend and results can swing in that week. Do not judge the campaign and do not change it again until the desk reports the result.', 'If spend drops to almost nothing after the first week, the target is too strict for this campaign. Undo it and tell the account lead.']
          : ['Докато статусът е „Learning“, автоматичното наддаване на Google се настройва. Разходът и резултатите могат да се люлеят през тази седмица. Не оценявай кампанията и не я променяй пак, докато бюрото не съобщи резултата.', 'Ако след първата седмица разходът падне почти до нула, целта е твърде строга за тази кампания. Върни я и кажи на отговорника за акаунта.'],
        undo: en ? `Open the same "Bidding" section and untick the box.${cpa ? '' : ' If you changed the bid strategy in step 5, click "Change bid strategy" and choose what you wrote down before you started.'} Click "Save".` : `Отвори същата секция „Bidding“ и махни отметката.${cpa ? '' : ' Ако в стъпка 5 си сменил стратегията, кликни „Change bid strategy“ и избери това, което си записа преди да започнеш.'} Кликни „Save“.`,
        changes: en ? `Google bids less for this campaign's clicks and skips the most expensive ones. It will probably spend a little less and bring ${many} at a better price. If it works, the desk proposes the next step later.` : `Google наддава по-малко за кликовете на тази кампания и пропуска най-скъпите. Вероятно ще харчи малко по-малко и ще носи ${many} на по-добра цена. Ако проработи, бюрото по-късно предлага следващата стъпка.`,
        stays: en ? 'The campaign keeps running with the same budget, ads and keywords. The other campaigns are not touched.' : 'Кампанията продължава със същия бюджет, реклами и ключови думи. Останалите кампании не се пипат.',
        ifNothing: en ? 'It keeps spending at a cost the goal does not allow.' : 'Продължава да харчи на цена, която целта не позволява.',
        check: prePost(p.readOn), refuseReasons: reasons(),
      };
    }
  }
}
