"use strict";
(() => {
  // src/ui/text.ts
  var LOCALE = { en: "en-IE", bg: "bg-BG" };
  function formatters(lang) {
    const loc = LOCALE[lang];
    const money0 = new Intl.NumberFormat(loc, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
    const money2 = new Intl.NumberFormat(loc, { style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const num = new Intl.NumberFormat(loc, { maximumFractionDigits: 1 });
    const int = new Intl.NumberFormat(loc, { maximumFractionDigits: 0 });
    const date = new Intl.DateTimeFormat(loc, { day: "numeric", month: "long", timeZone: "UTC" });
    const dateShort = new Intl.DateTimeFormat(loc, { day: "numeric", month: "short", timeZone: "UTC" });
    const d = (iso) => /* @__PURE__ */ new Date(iso + "T00:00:00Z");
    return {
      money: (x) => (Math.abs(x) < 10 && x % 1 !== 0 ? money2 : money0).format(x),
      /** goals and unit costs keep their cents */
      moneyExact: (x) => (x % 1 !== 0 ? money2 : money0).format(x),
      num: (x) => num.format(x),
      int: (x) => int.format(Math.round(x)),
      pct: (share) => `${int.format(Math.round(share * 100))}%`,
      date: (iso) => iso ? date.format(d(iso)) : "",
      dateShort: (iso) => iso ? dateShort.format(d(iso)) : ""
    };
  }
  var pick = (t2, lang) => t2[lang];
  var UI = {
    appName: { en: "Decision desk", bg: "\u0411\u044E\u0440\u043E \u0437\u0430 \u0440\u0435\u0448\u0435\u043D\u0438\u044F" },
    navToday: { en: "Today", bg: "\u0414\u043D\u0435\u0441" },
    navClients: { en: "Clients", bg: "\u041A\u043B\u0438\u0435\u043D\u0442\u0438" },
    navFollowed: { en: "Followed actions", bg: "\u041F\u0440\u043E\u0441\u043B\u0435\u0434\u0435\u043D\u0438 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044F" },
    navSettings: { en: "Settings", bg: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438" },
    syntheticBanner: { en: "Practice data: these accounts are invented. No real client is shown.", bg: "\u0423\u0447\u0435\u0431\u043D\u0438 \u0434\u0430\u043D\u043D\u0438: \u0442\u0435\u0437\u0438 \u0430\u043A\u0430\u0443\u043D\u0442\u0438 \u0441\u0430 \u0438\u0437\u043C\u0438\u0441\u043B\u0435\u043D\u0438. \u041D\u0435 \u0441\u0435 \u043F\u043E\u043A\u0430\u0437\u0432\u0430 \u0440\u0435\u0430\u043B\u0435\u043D \u043A\u043B\u0438\u0435\u043D\u0442." },
    quiet: { en: "Nothing needs you today. All {n} accounts were checked this morning.", bg: "\u0414\u043D\u0435\u0441 \u043D\u0438\u0449\u043E \u043D\u0435 \u0447\u0430\u043A\u0430 \u0442\u0432\u043E\u0435\u0442\u043E \u0440\u0435\u0448\u0435\u043D\u0438\u0435. \u0412\u0441\u0438\u0447\u043A\u0438\u0442\u0435 {n} \u0430\u043A\u0430\u0443\u043D\u0442\u0430 \u0441\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u0438 \u0442\u0430\u0437\u0438 \u0441\u0443\u0442\u0440\u0438\u043D." },
    needsYou: { en: "{n} decisions wait for you today", bg: "{n} \u0440\u0435\u0448\u0435\u043D\u0438\u044F \u0442\u0435 \u0447\u0430\u043A\u0430\u0442 \u0434\u043D\u0435\u0441" },
    needsYou1: { en: "1 decision waits for you today", bg: "1 \u0440\u0435\u0448\u0435\u043D\u0438\u0435 \u0442\u0435 \u0447\u0430\u043A\u0430 \u0434\u043D\u0435\u0441" },
    ofWhichBroken: { en: "{n} of them: something is broken \u2014 do these first", bg: "\u043E\u0442 \u0442\u044F\u0445 {n}: \u043D\u0435\u0449\u043E \u0435 \u0441\u0447\u0443\u043F\u0435\u043D\u043E \u2014 \u0437\u0430\u043F\u043E\u0447\u043D\u0438 \u0441 \u0442\u044F\u0445" },
    sinceLast: { en: "Since yesterday: {a} new \xB7 {b} changes you made were found in the accounts \xB7 {c} results measured", bg: "\u041E\u0442 \u0432\u0447\u0435\u0440\u0430: {a} \u043D\u043E\u0432\u0438 \xB7 {b} \u0442\u0432\u043E\u0438 \u043F\u0440\u043E\u043C\u0435\u043D\u0438 \u0441\u0430 \u043E\u0442\u043A\u0440\u0438\u0442\u0438 \u0432 \u0430\u043A\u0430\u0443\u043D\u0442\u0438\u0442\u0435 \xB7 {c} \u0438\u0437\u043C\u0435\u0440\u0435\u043D\u0438 \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0430" },
    broken: { en: "Broken \u2014 fix first", bg: "\u0421\u0447\u0443\u043F\u0435\u043D\u043E \u2014 \u043E\u043F\u0440\u0430\u0432\u0438 \u043F\u044A\u0440\u0432\u043E" },
    opportunity: { en: "Opportunity", bg: "\u0412\u044A\u0437\u043C\u043E\u0436\u043D\u043E\u0441\u0442" },
    worth: { en: "Worth about {mid} a month", bg: "\u0421\u0442\u0440\u0443\u0432\u0430 \u043E\u043A\u043E\u043B\u043E {mid} \u043D\u0430 \u043C\u0435\u0441\u0435\u0446" },
    worthRange: { en: "most likely between {low} and {high}", bg: "\u043D\u0430\u0439-\u0432\u0435\u0440\u043E\u044F\u0442\u043D\u043E \u043C\u0435\u0436\u0434\u0443 {low} \u0438 {high}" },
    whyTitle: { en: "Why we think so", bg: "\u0417\u0430\u0449\u043E \u043C\u0438\u0441\u043B\u0438\u043C \u0442\u0430\u043A\u0430" },
    sayTitle: { en: "How to say it to the client", bg: "\u041A\u0430\u043A \u0434\u0430 \u0433\u043E \u043A\u0430\u0436\u0435\u0448 \u043D\u0430 \u043A\u043B\u0438\u0435\u043D\u0442\u0430" },
    doTitle: { en: "What to do \u2014 step by step", bg: "\u041A\u0430\u043A\u0432\u043E \u0434\u0430 \u043D\u0430\u043F\u0440\u0430\u0432\u0438\u0448 \u2014 \u0441\u0442\u044A\u043F\u043A\u0430 \u043F\u043E \u0441\u0442\u044A\u043F\u043A\u0430" },
    menuNote: { en: "Menu names are written as Google Ads shows them in English.", bg: "\u0418\u043C\u0435\u043D\u0430\u0442\u0430 \u043D\u0430 \u043C\u0435\u043D\u044E\u0442\u0430\u0442\u0430 \u0441\u0430 \u043A\u0430\u043A\u0442\u043E \u0433\u0438 \u043F\u043E\u043A\u0430\u0437\u0432\u0430 Google Ads \u043D\u0430 \u0430\u043D\u0433\u043B\u0438\u0439\u0441\u043A\u0438." },
    afterTitle: { en: "What you should see afterwards", bg: "\u041A\u0430\u043A\u0432\u043E \u0442\u0440\u044F\u0431\u0432\u0430 \u0434\u0430 \u0432\u0438\u0434\u0438\u0448 \u0441\u043B\u0435\u0434 \u0442\u043E\u0432\u0430" },
    wrongTitle: { en: "If something looks different", bg: "\u0410\u043A\u043E \u043D\u0435\u0449\u043E \u0438\u0437\u0433\u043B\u0435\u0436\u0434\u0430 \u0440\u0430\u0437\u043B\u0438\u0447\u043D\u043E" },
    undoTitle: { en: "How to undo it", bg: "\u041A\u0430\u043A \u0434\u0430 \u0433\u043E \u0432\u044A\u0440\u043D\u0435\u0448" },
    changesTitle: { en: "What will change", bg: "\u041A\u0430\u043A\u0432\u043E \u0449\u0435 \u0441\u0435 \u043F\u0440\u043E\u043C\u0435\u043D\u0438" },
    staysTitle: { en: "What stays the same", bg: "\u041A\u0430\u043A\u0432\u043E \u043E\u0441\u0442\u0430\u0432\u0430 \u0441\u044A\u0449\u043E\u0442\u043E" },
    nothingTitle: { en: "If nothing is done", bg: "\u0410\u043A\u043E \u043D\u0435 \u0441\u0435 \u043D\u0430\u043F\u0440\u0430\u0432\u0438 \u043D\u0438\u0449\u043E" },
    checkTitle: { en: "How we will check it worked", bg: "\u041A\u0430\u043A \u0449\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u0438\u043C \u0434\u0430\u043B\u0438 \u0435 \u043F\u0440\u043E\u0440\u0430\u0431\u043E\u0442\u0438\u043B\u043E" },
    effort: { en: "Takes about {n} minutes", bg: "\u041E\u0442\u043D\u0435\u043C\u0430 \u043E\u043A\u043E\u043B\u043E {n} \u043C\u0438\u043D\u0443\u0442\u0438" },
    approve: { en: "I will do this", bg: "\u0429\u0435 \u0433\u043E \u043D\u0430\u043F\u0440\u0430\u0432\u044F" },
    approveHelp: { en: "The desk never changes the account. You make the change by hand; the desk then looks for it and measures the result.", bg: "\u0411\u044E\u0440\u043E\u0442\u043E \u043D\u0438\u043A\u043E\u0433\u0430 \u043D\u0435 \u043F\u0440\u043E\u043C\u0435\u043D\u044F \u0430\u043A\u0430\u0443\u043D\u0442\u0430. \u0422\u0438 \u043F\u0440\u0430\u0432\u0438\u0448 \u043F\u0440\u043E\u043C\u044F\u043D\u0430\u0442\u0430 \u043D\u0430 \u0440\u044A\u043A\u0430; \u043F\u043E\u0441\u043B\u0435 \u0431\u044E\u0440\u043E\u0442\u043E \u044F \u043E\u0442\u043A\u0440\u0438\u0432\u0430 \u0438 \u0438\u0437\u043C\u0435\u0440\u0432\u0430 \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0430." },
    refuse: { en: "No \u2014 with a reason", bg: "\u041D\u0435 \u2014 \u0441 \u043F\u0440\u0438\u0447\u0438\u043D\u0430" },
    defer: { en: "Ask me again in a week", bg: "\u041F\u043E\u043F\u0438\u0442\u0430\u0439 \u043C\u0435 \u043F\u0430\u043A \u0441\u043B\u0435\u0434 \u0441\u0435\u0434\u043C\u0438\u0446\u0430" },
    undo: { en: "Undo my decision", bg: "\u041E\u0442\u043C\u0435\u043D\u0438 \u0440\u0435\u0448\u0435\u043D\u0438\u0435\u0442\u043E \u043C\u0438" },
    refuseTitle: { en: "Why not? Your reason teaches the desk.", bg: "\u0417\u0430\u0449\u043E \u043D\u0435? \u041F\u0440\u0438\u0447\u0438\u043D\u0430\u0442\u0430 \u0442\u0438 \u0443\u0447\u0438 \u0431\u044E\u0440\u043E\u0442\u043E." },
    evidence: { en: "Show the numbers behind this", bg: "\u041F\u043E\u043A\u0430\u0436\u0438 \u0447\u0438\u0441\u043B\u0430\u0442\u0430 \u0437\u0430\u0434 \u0442\u043E\u0432\u0430" },
    hideEvidence: { en: "Hide the numbers", bg: "\u0421\u043A\u0440\u0438\u0439 \u0447\u0438\u0441\u043B\u0430\u0442\u0430" },
    evMetric: { en: "What was measured", bg: "\u041A\u0430\u043A\u0432\u043E \u0435 \u0438\u0437\u043C\u0435\u0440\u0435\u043D\u043E" },
    evValue: { en: "Value", bg: "\u0421\u0442\u043E\u0439\u043D\u043E\u0441\u0442" },
    evPeriod: { en: "Period", bg: "\u041F\u0435\u0440\u0438\u043E\u0434" },
    evHow: { en: "How it was calculated", bg: "\u041A\u0430\u043A \u0435 \u0438\u0437\u0447\u0438\u0441\u043B\u0435\u043D\u043E" },
    evFrom: { en: "Read from", bg: "\u041F\u0440\u043E\u0447\u0435\u0442\u0435\u043D\u043E \u043E\u0442" },
    stFact: { en: "A fact read from the account", bg: "\u0424\u0430\u043A\u0442, \u043F\u0440\u043E\u0447\u0435\u0442\u0435\u043D \u043E\u0442 \u0430\u043A\u0430\u0443\u043D\u0442\u0430" },
    stStrong: { en: "Strong evidence", bg: "\u0421\u0438\u043B\u043D\u043E \u0434\u043E\u043A\u0430\u0437\u0430\u0442\u0435\u043B\u0441\u0442\u0432\u043E" },
    stModerate: { en: "Good evidence", bg: "\u0414\u043E\u0431\u0440\u043E \u0434\u043E\u043A\u0430\u0437\u0430\u0442\u0435\u043B\u0441\u0442\u0432\u043E" },
    stFactHelp: { en: "This is not an estimate. The account itself says so.", bg: "\u0422\u043E\u0432\u0430 \u043D\u0435 \u0435 \u043E\u0446\u0435\u043D\u043A\u0430. \u0421\u0430\u043C\u0438\u044F\u0442 \u0430\u043A\u0430\u0443\u043D\u0442 \u0433\u043E \u043F\u043E\u043A\u0430\u0437\u0432\u0430." },
    stStrongHelp: { en: "If nothing were wrong, numbers like these would appear by chance less than once in a thousand times.", bg: "\u0410\u043A\u043E \u0432\u0441\u0438\u0447\u043A\u043E \u0431\u0435\u0448\u0435 \u043D\u0430\u0440\u0435\u0434, \u0442\u0430\u043A\u0438\u0432\u0430 \u0447\u0438\u0441\u043B\u0430 \u0431\u0438\u0445\u0430 \u0441\u0435 \u043F\u043E\u044F\u0432\u0438\u043B\u0438 \u0441\u043B\u0443\u0447\u0430\u0439\u043D\u043E \u043F\u043E-\u0440\u044F\u0434\u043A\u043E \u043E\u0442 \u0432\u0435\u0434\u043D\u044A\u0436 \u043D\u0430 \u0445\u0438\u043B\u044F\u0434\u0430 \u043F\u044A\u0442\u0438." },
    stModerateHelp: { en: "If nothing were wrong, numbers like these would appear by chance less than once in a hundred times.", bg: "\u0410\u043A\u043E \u0432\u0441\u0438\u0447\u043A\u043E \u0431\u0435\u0448\u0435 \u043D\u0430\u0440\u0435\u0434, \u0442\u0430\u043A\u0438\u0432\u0430 \u0447\u0438\u0441\u043B\u0430 \u0431\u0438\u0445\u0430 \u0441\u0435 \u043F\u043E\u044F\u0432\u0438\u043B\u0438 \u0441\u043B\u0443\u0447\u0430\u0439\u043D\u043E \u043F\u043E-\u0440\u044F\u0434\u043A\u043E \u043E\u0442 \u0432\u0435\u0434\u043D\u044A\u0436 \u043D\u0430 \u0441\u0442\u043E \u043F\u044A\u0442\u0438." },
    status_open: { en: "Waits for your decision", bg: "\u0427\u0430\u043A\u0430 \u0442\u0432\u043E\u0435\u0442\u043E \u0440\u0435\u0448\u0435\u043D\u0438\u0435" },
    status_approved: { en: "You said yes \u2014 change not yet seen in the account", bg: '\u041A\u0430\u0437\u0430 \u201E\u0434\u0430" \u2014 \u043F\u0440\u043E\u043C\u044F\u043D\u0430\u0442\u0430 \u043E\u0449\u0435 \u043D\u0435 \u0441\u0435 \u0432\u0438\u0436\u0434\u0430 \u0432 \u0430\u043A\u0430\u0443\u043D\u0442\u0430' },
    status_change_seen: { en: "Change found in the account \u2014 measuring", bg: "\u041F\u0440\u043E\u043C\u044F\u043D\u0430\u0442\u0430 \u0435 \u043E\u0442\u043A\u0440\u0438\u0442\u0430 \u0432 \u0430\u043A\u0430\u0443\u043D\u0442\u0430 \u2014 \u0438\u0437\u043C\u0435\u0440\u0432\u0430\u043C\u0435" },
    status_measured: { en: "Result measured", bg: "\u0420\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u044A\u0442 \u0435 \u0438\u0437\u043C\u0435\u0440\u0435\u043D" },
    status_refused: { en: "You said no", bg: '\u041A\u0430\u0437\u0430 \u201E\u043D\u0435"' },
    status_deferred: { en: "Postponed", bg: "\u041E\u0442\u043B\u043E\u0436\u0435\u043D\u043E" },
    status_withdrawn: { en: "No longer needed", bg: "\u0412\u0435\u0447\u0435 \u043D\u0435 \u0435 \u043D\u0443\u0436\u043D\u043E" },
    colClient: { en: "Client", bg: "\u041A\u043B\u0438\u0435\u043D\u0442" },
    colGoal: { en: "Goal", bg: "\u0426\u0435\u043B" },
    colNow: { en: "Last 4 weeks", bg: "\u041F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0442\u0435 4 \u0441\u0435\u0434\u043C\u0438\u0446\u0438" },
    colCourse: { en: "On course?", bg: "\u0412 \u043F\u043E\u0441\u043E\u043A\u0430 \u043B\u0438 \u0435?" },
    colMonth: { en: "Spend this month vs plan", bg: "\u0420\u0430\u0437\u0445\u043E\u0434 \u0442\u043E\u0437\u0438 \u043C\u0435\u0441\u0435\u0446 \u0441\u043F\u0440\u044F\u043C\u043E \u043F\u043B\u0430\u043D\u0430" },
    colOpen: { en: "Waiting for you", bg: "\u0427\u0430\u043A\u0430\u0442 \u0442\u0435\u0431" },
    colProgress: { en: "In progress", bg: "\u0412 \u0445\u043E\u0434" },
    course_on: { en: "On course", bg: "\u0412 \u043F\u043E\u0441\u043E\u043A\u0430" },
    course_at_risk: { en: "At risk", bg: "\u041F\u043E\u0434 \u0440\u0438\u0441\u043A" },
    course_off: { en: "Off course", bg: "\u0418\u0437\u0432\u044A\u043D \u043F\u043E\u0441\u043E\u043A\u0430" },
    course_unknown: { en: "Not enough data", bg: "\u041D\u044F\u043C\u0430 \u0434\u043E\u0441\u0442\u0430\u0442\u044A\u0447\u043D\u043E \u0434\u0430\u043D\u043D\u0438" },
    course_on_help: { en: "Even allowing for luck, the result meets the goal.", bg: "\u0414\u043E\u0440\u0438 \u0441 \u043E\u0442\u0447\u0438\u0442\u0430\u043D\u0435 \u043D\u0430 \u0441\u043B\u0443\u0447\u0430\u0439\u043D\u043E\u0441\u0442\u0442\u0430 \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u044A\u0442 \u043F\u043E\u043A\u0440\u0438\u0432\u0430 \u0446\u0435\u043B\u0442\u0430." },
    course_at_risk_help: { en: "The result misses the goal, but the gap could still be chance. Watch, do not act yet.", bg: "\u0420\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u044A\u0442 \u0435 \u043F\u043E\u0434 \u0446\u0435\u043B\u0442\u0430, \u043D\u043E \u0440\u0430\u0437\u043B\u0438\u043A\u0430\u0442\u0430 \u043C\u043E\u0436\u0435 \u0434\u0430 \u0435 \u0441\u043B\u0443\u0447\u0430\u0439\u043D\u0430. \u041D\u0430\u0431\u043B\u044E\u0434\u0430\u0432\u0430\u0439, \u043E\u0449\u0435 \u043D\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0430\u0439." },
    course_off_help: { en: "Even allowing for luck, the result misses the goal.", bg: "\u0414\u043E\u0440\u0438 \u0441 \u043E\u0442\u0447\u0438\u0442\u0430\u043D\u0435 \u043D\u0430 \u0441\u043B\u0443\u0447\u0430\u0439\u043D\u043E\u0441\u0442\u0442\u0430 \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u044A\u0442 \u0435 \u043F\u043E\u0434 \u0446\u0435\u043B\u0442\u0430." },
    course_unknown_help: { en: "Too few results in the last 4 weeks to say anything honest.", bg: "\u0422\u0432\u044A\u0440\u0434\u0435 \u043C\u0430\u043B\u043A\u043E \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438 \u0437\u0430 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0442\u0435 4 \u0441\u0435\u0434\u043C\u0438\u0446\u0438, \u0437\u0430 \u0434\u0430 \u043A\u0430\u0436\u0435\u043C \u043D\u0435\u0449\u043E \u0447\u0435\u0441\u0442\u043D\u043E." },
    goalCpa: { en: "Each {x} should cost at most {t}", bg: "{x} \u0434\u0430 \u0441\u0442\u0440\u0443\u0432\u0430 \u043D\u0430\u0439-\u043C\u043D\u043E\u0433\u043E {t}" },
    goalRoas: { en: "Every \u20AC1 of ads should bring at least {t} of sales", bg: "\u0412\u0441\u044F\u043A\u043E 1 \u20AC \u0440\u0435\u043A\u043B\u0430\u043C\u0430 \u0434\u0430 \u043D\u043E\u0441\u0438 \u043F\u043E\u043D\u0435 {t} \u043F\u0440\u043E\u0434\u0430\u0436\u0431\u0438" },
    nowCpa: { en: "{a} per {x} (between {l} and {h})", bg: "{a} \u043D\u0430 {x} (\u043C\u0435\u0436\u0434\u0443 {l} \u0438 {h})" },
    nowRoas: { en: "{a} of sales per \u20AC1 (between {l} and {h})", bg: "{a} \u043F\u0440\u043E\u0434\u0430\u0436\u0431\u0438 \u043D\u0430 1 \u20AC (\u043C\u0435\u0436\u0434\u0443 {l} \u0438 {h})" },
    provisional: { en: "Provisional goal \u2014 please confirm", bg: "\u0412\u0440\u0435\u043C\u0435\u043D\u043D\u0430 \u0446\u0435\u043B \u2014 \u043C\u043E\u043B\u044F, \u043F\u043E\u0442\u0432\u044A\u0440\u0434\u0438" },
    whyNothing: { en: "Why nothing is proposed", bg: "\u0417\u0430\u0449\u043E \u043D\u044F\u043C\u0430 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435" },
    noRefusals: { en: "Nothing was held back for this client.", bg: "\u041D\u0438\u0449\u043E \u043D\u0435 \u0435 \u0437\u0430\u0434\u044A\u0440\u0436\u0430\u043D\u043E \u0437\u0430 \u0442\u043E\u0437\u0438 \u043A\u043B\u0438\u0435\u043D\u0442." },
    projected: { en: "heading for {p} of {plan}", bg: "\u0432\u044A\u0440\u0432\u0438 \u043A\u044A\u043C {p} \u043E\u0442 {plan}" },
    trackTitle: { en: "How often each kind of proposal turned out right", bg: "\u041A\u043E\u043B\u043A\u043E \u0447\u0435\u0441\u0442\u043E \u0432\u0441\u0435\u043A\u0438 \u0432\u0438\u0434 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u0441\u0435 \u043E\u043A\u0430\u0437\u0432\u0430 \u0432\u044F\u0440\u043D\u043E" },
    trProposed: { en: "Proposed", bg: "\u041F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438" },
    trApproved: { en: "You said yes", bg: '\u041A\u0430\u0437\u0430 \u201E\u0434\u0430"' },
    trRefused: { en: "You said no", bg: '\u041A\u0430\u0437\u0430 \u201E\u043D\u0435"' },
    trConfirmed: { en: "Measured: worked", bg: "\u0418\u0437\u043C\u0435\u0440\u0435\u043D\u043E: \u043F\u0440\u043E\u0440\u0430\u0431\u043E\u0442\u0438" },
    trInconclusive: { en: "Measured: can't tell yet", bg: "\u0418\u0437\u043C\u0435\u0440\u0435\u043D\u043E: \u043E\u0449\u0435 \u043D\u0435 \u0441\u0435 \u0437\u043D\u0430\u0435" },
    trContradicted: { en: "Measured: did not work", bg: "\u0418\u0437\u043C\u0435\u0440\u0435\u043D\u043E: \u043D\u0435 \u043F\u0440\u043E\u0440\u0430\u0431\u043E\u0442\u0438" },
    trRestored: { en: "Fixed", bg: "\u041E\u043F\u0440\u0430\u0432\u0435\u043D\u043E" },
    held: { en: "{n} smaller items are held back so today stays within {b} decisions", bg: "{n} \u043F\u043E-\u043C\u0430\u043B\u043A\u0438 \u043D\u0435\u0449\u0430 \u0441\u0430 \u0437\u0430\u0434\u044A\u0440\u0436\u0430\u043D\u0438, \u0437\u0430 \u0434\u0430 \u043E\u0441\u0442\u0430\u043D\u0435 \u0434\u0435\u043D\u044F\u0442 \u0432 \u0440\u0430\u043C\u043A\u0438\u0442\u0435 \u043D\u0430 {b} \u0440\u0435\u0448\u0435\u043D\u0438\u044F" },
    lang: { en: "\u0411\u044A\u043B\u0433\u0430\u0440\u0441\u043A\u0438", bg: "English" },
    theme: { en: "Light / dark", bg: "\u0421\u0432\u0435\u0442\u043B\u043E / \u0442\u044A\u043C\u043D\u043E" },
    step: { en: "Step", bg: "\u0421\u0442\u044A\u043F\u043A\u0430" },
    of: { en: "of", bg: "\u043E\u0442" },
    next: { en: "Next", bg: "\u0421\u043B\u0435\u0434\u0432\u0430\u0449\u043E" },
    prev: { en: "Previous", bg: "\u041F\u0440\u0435\u0434\u0438\u0448\u043D\u043E" },
    decided: { en: "Decided", bg: "\u0420\u0435\u0448\u0435\u043D\u043E" },
    allDone: { en: "That was the last one. The morning is done.", bg: "\u0422\u043E\u0432\u0430 \u0431\u0435\u0448\u0435 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u043E\u0442\u043E. \u0421\u0443\u0442\u0440\u0438\u043D\u0442\u0430 \u0435 \u043F\u0440\u0438\u043A\u043B\u044E\u0447\u0435\u043D\u0430." },
    open: { en: "Open", bg: "\u041E\u0442\u0432\u043E\u0440\u0438" },
    back: { en: "Back", bg: "\u041D\u0430\u0437\u0430\u0434" },
    close: { en: "Close", bg: "\u0417\u0430\u0442\u0432\u043E\u0440\u0438" },
    keys: { en: "Keys: \u2191 \u2193 move \xB7 Enter open \xB7 A yes \xB7 N no \xB7 L later \xB7 U undo \xB7 E numbers", bg: "\u041A\u043B\u0430\u0432\u0438\u0448\u0438: \u2191 \u2193 \u0434\u0432\u0438\u0436\u0435\u043D\u0438\u0435 \xB7 Enter \u043E\u0442\u0432\u0430\u0440\u044F\u043D\u0435 \xB7 A \u0434\u0430 \xB7 N \u043D\u0435 \xB7 L \u043F\u043E-\u043A\u044A\u0441\u043D\u043E \xB7 U \u043E\u0442\u043C\u044F\u043D\u0430 \xB7 E \u0447\u0438\u0441\u043B\u0430" },
    outcomeTitle: { en: "What happened after the change", bg: "\u041A\u0430\u043A\u0432\u043E \u0441\u0442\u0430\u043D\u0430 \u0441\u043B\u0435\u0434 \u043F\u0440\u043E\u043C\u044F\u043D\u0430\u0442\u0430" },
    waitingChange: { en: "Approved on {d}. The change has not appeared in the account yet. If you have made it, it will be found at the next morning check.", bg: "\u041E\u0434\u043E\u0431\u0440\u0435\u043D\u043E \u043D\u0430 {d}. \u041F\u0440\u043E\u043C\u044F\u043D\u0430\u0442\u0430 \u043E\u0449\u0435 \u043D\u0435 \u0441\u0435 \u0432\u0438\u0436\u0434\u0430 \u0432 \u0430\u043A\u0430\u0443\u043D\u0442\u0430. \u0410\u043A\u043E \u0441\u0438 \u044F \u043D\u0430\u043F\u0440\u0430\u0432\u0438\u043B, \u0449\u0435 \u0431\u044A\u0434\u0435 \u043E\u0442\u043A\u0440\u0438\u0442\u0430 \u043F\u0440\u0438 \u0441\u043B\u0435\u0434\u0432\u0430\u0449\u0430\u0442\u0430 \u0441\u0443\u0442\u0440\u0435\u0448\u043D\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0430." },
    measuring: { en: "Change found on {d}. The result will be read on {r}, once late conversions have arrived.", bg: "\u041F\u0440\u043E\u043C\u044F\u043D\u0430\u0442\u0430 \u0435 \u043E\u0442\u043A\u0440\u0438\u0442\u0430 \u043D\u0430 {d}. \u0420\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u044A\u0442 \u0449\u0435 \u0441\u0435 \u043E\u0442\u0447\u0435\u0442\u0435 \u043D\u0430 {r}, \u043A\u043E\u0433\u0430\u0442\u043E \u043F\u0440\u0438\u0441\u0442\u0438\u0433\u043D\u0430\u0442 \u0437\u0430\u043A\u044A\u0441\u043D\u0435\u043B\u0438\u0442\u0435 \u043A\u043E\u043D\u0432\u0435\u0440\u0441\u0438\u0438." },
    colItem: { en: "What", bg: "\u041A\u0430\u043A\u0432\u043E" },
    colStatus: { en: "Where it stands", bg: "\u0414\u043E\u043A\u044A\u0434\u0435 \u0435 \u0441\u0442\u0438\u0433\u043D\u0430\u043B\u043E" },
    colResult: { en: "Result", bg: "\u0420\u0435\u0437\u0443\u043B\u0442\u0430\u0442" },
    sourceFail: { en: "Data for {c} could not be read this morning ({s}). Nothing is proposed for this client until it can.", bg: "\u0414\u0430\u043D\u043D\u0438\u0442\u0435 \u0437\u0430 {c} \u043D\u0435 \u043C\u043E\u0436\u0430\u0445\u0430 \u0434\u0430 \u0441\u0435 \u043F\u0440\u043E\u0447\u0435\u0442\u0430\u0442 \u0442\u0430\u0437\u0438 \u0441\u0443\u0442\u0440\u0438\u043D ({s}). \u041D\u044F\u043C\u0430 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u0437\u0430 \u0442\u043E\u0437\u0438 \u043A\u043B\u0438\u0435\u043D\u0442, \u0434\u043E\u043A\u0430\u0442\u043E \u0442\u043E\u0432\u0430 \u043D\u0435 \u0441\u0435 \u043E\u043F\u0440\u0430\u0432\u0438." },
    valueAssumption: { en: "Money values assume a result is worth exactly what the goal allows us to pay for it. Enter the real value in the client's goal to sharpen them.", bg: "\u0421\u0442\u043E\u0439\u043D\u043E\u0441\u0442\u0438\u0442\u0435 \u0432 \u043F\u0430\u0440\u0438 \u043F\u0440\u0438\u0435\u043C\u0430\u0442, \u0447\u0435 \u0435\u0434\u0438\u043D \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442 \u0441\u0442\u0440\u0443\u0432\u0430 \u0442\u043E\u0447\u043D\u043E \u0442\u043E\u043B\u043A\u043E\u0432\u0430, \u043A\u043E\u043B\u043A\u043E\u0442\u043E \u0446\u0435\u043B\u0442\u0430 \u043F\u043E\u0437\u0432\u043E\u043B\u044F\u0432\u0430 \u0434\u0430 \u043F\u043B\u0430\u0442\u0438\u043C \u0437\u0430 \u043D\u0435\u0433\u043E. \u0412\u044A\u0432\u0435\u0434\u0438 \u0440\u0435\u0430\u043B\u043D\u0430\u0442\u0430 \u0441\u0442\u043E\u0439\u043D\u043E\u0441\u0442 \u0432 \u0446\u0435\u043B\u0442\u0430 \u043D\u0430 \u043A\u043B\u0438\u0435\u043D\u0442\u0430, \u0437\u0430 \u0434\u0430 \u0441\u0442\u0430\u043D\u0430\u0442 \u043F\u043E-\u0442\u043E\u0447\u043D\u0438." }
  };
  var REFUSE_REASONS = {
    client_asked_not_to: { en: "The client asked us not to", bg: "\u041A\u043B\u0438\u0435\u043D\u0442\u044A\u0442 \u043F\u043E\u0438\u0441\u043A\u0430 \u0434\u0430 \u043D\u0435 \u0433\u043E \u043F\u0440\u0430\u0432\u0438\u043C" },
    already_done: { en: "Already handled another way", bg: "\u0412\u0435\u0447\u0435 \u0435 \u0440\u0435\u0448\u0435\u043D\u043E \u043F\u043E \u0434\u0440\u0443\u0433 \u043D\u0430\u0447\u0438\u043D" },
    term_is_relevant: { en: "This search is something the client sells", bg: "\u0422\u043E\u0432\u0430 \u0442\u044A\u0440\u0441\u0435\u043D\u0435 \u0435 \u043D\u0435\u0449\u043E, \u043A\u043E\u0435\u0442\u043E \u043A\u043B\u0438\u0435\u043D\u0442\u044A\u0442 \u043F\u0440\u043E\u0434\u0430\u0432\u0430" },
    client_approved_budget: { en: "The client approved the higher budget", bg: "\u041A\u043B\u0438\u0435\u043D\u0442\u044A\u0442 \u043E\u0434\u043E\u0431\u0440\u0438 \u043F\u043E-\u0432\u0438\u0441\u043E\u043A\u0438\u044F \u0431\u044E\u0434\u0436\u0435\u0442" },
    evidence_not_convincing: { en: "The evidence does not convince me", bg: "\u0414\u043E\u043A\u0430\u0437\u0430\u0442\u0435\u043B\u0441\u0442\u0432\u043E\u0442\u043E \u043D\u0435 \u043C\u0435 \u0443\u0431\u0435\u0436\u0434\u0430\u0432\u0430" },
    wrong_timing: { en: "Bad timing (promotion, season, holidays)", bg: "\u041D\u0435\u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449 \u043C\u043E\u043C\u0435\u043D\u0442 (\u043F\u0440\u043E\u043C\u043E\u0446\u0438\u044F, \u0441\u0435\u0437\u043E\u043D, \u043F\u0440\u0430\u0437\u043D\u0438\u0446\u0438)" }
  };
  var GLOSSARY = {
    conversion: {
      term: { en: "conversion", bg: "\u043A\u043E\u043D\u0432\u0435\u0440\u0441\u0438\u044F" },
      meaning: { en: "One result the client pays for: a sent enquiry form or a finished order. Example: a visitor fills in the contact form after clicking an ad \u2014 that is one conversion.", bg: "\u0415\u0434\u0438\u043D \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442, \u0437\u0430 \u043A\u043E\u0439\u0442\u043E \u043A\u043B\u0438\u0435\u043D\u0442\u044A\u0442 \u043F\u043B\u0430\u0449\u0430: \u0438\u0437\u043F\u0440\u0430\u0442\u0435\u043D\u043E \u0437\u0430\u043F\u0438\u0442\u0432\u0430\u043D\u0435 \u0438\u043B\u0438 \u0437\u0430\u0432\u044A\u0440\u0448\u0435\u043D\u0430 \u043F\u043E\u0440\u044A\u0447\u043A\u0430. \u041F\u0440\u0438\u043C\u0435\u0440: \u043F\u043E\u0441\u0435\u0442\u0438\u0442\u0435\u043B \u043F\u043E\u043F\u044A\u043B\u0432\u0430 \u0444\u043E\u0440\u043C\u0430\u0442\u0430 \u0437\u0430 \u043A\u043E\u043D\u0442\u0430\u043A\u0442 \u0441\u043B\u0435\u0434 \u043A\u043B\u0438\u043A \u043D\u0430 \u0440\u0435\u043A\u043B\u0430\u043C\u0430 \u2014 \u0442\u043E\u0432\u0430 \u0435 \u0435\u0434\u043D\u0430 \u043A\u043E\u043D\u0432\u0435\u0440\u0441\u0438\u044F." },
      good: { en: "More is better.", bg: "\u041F\u043E\u0432\u0435\u0447\u0435 \u0435 \u043F\u043E-\u0434\u043E\u0431\u0440\u0435." }
    },
    conversion_action: {
      term: { en: "conversion action", bg: "\u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435 \u0437\u0430 \u043A\u043E\u043D\u0432\u0435\u0440\u0441\u0438\u044F" },
      meaning: { en: "The setting in Google Ads that counts results. If it is switched off, results still happen on the website but Google Ads no longer sees them.", bg: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0442\u0430 \u0432 Google Ads, \u043A\u043E\u044F\u0442\u043E \u0431\u0440\u043E\u0438 \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438\u0442\u0435. \u0410\u043A\u043E \u0435 \u0438\u0437\u043A\u043B\u044E\u0447\u0435\u043D\u0430, \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438\u0442\u0435 \u043D\u0430 \u0441\u0430\u0439\u0442\u0430 \u043F\u0440\u043E\u0434\u044A\u043B\u0436\u0430\u0432\u0430\u0442, \u043D\u043E Google Ads \u0432\u0435\u0447\u0435 \u043D\u0435 \u0433\u0438 \u0432\u0438\u0436\u0434\u0430." }
    },
    cpa: {
      term: { en: "cost per conversion", bg: "\u0446\u0435\u043D\u0430 \u043D\u0430 \u043A\u043E\u043D\u0432\u0435\u0440\u0441\u0438\u044F" },
      meaning: { en: "Money spent divided by results. Example: \u20AC200 spent and 10 enquiries = \u20AC20 per enquiry.", bg: "\u041F\u043E\u0445\u0430\u0440\u0447\u0435\u043D\u0438\u0442\u0435 \u043F\u0430\u0440\u0438, \u0440\u0430\u0437\u0434\u0435\u043B\u0435\u043D\u0438 \u043D\u0430 \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438\u0442\u0435. \u041F\u0440\u0438\u043C\u0435\u0440: 200 \u20AC \u0440\u0430\u0437\u0445\u043E\u0434 \u0438 10 \u0437\u0430\u043F\u0438\u0442\u0432\u0430\u043D\u0438\u044F = 20 \u20AC \u043D\u0430 \u0437\u0430\u043F\u0438\u0442\u0432\u0430\u043D\u0435." },
      good: { en: "Lower is better. Normal for a client is at or below the goal.", bg: "\u041F\u043E-\u043D\u0438\u0441\u043A\u043E \u0435 \u043F\u043E-\u0434\u043E\u0431\u0440\u0435. \u041D\u043E\u0440\u043C\u0430\u043B\u043D\u043E \u0437\u0430 \u043A\u043B\u0438\u0435\u043D\u0442\u0430 \u0435 \u043D\u0430 \u0438\u043B\u0438 \u043F\u043E\u0434 \u0446\u0435\u043B\u0442\u0430." }
    },
    roas: {
      term: { en: "sales per \u20AC1 of ads", bg: "\u043F\u0440\u043E\u0434\u0430\u0436\u0431\u0438 \u043D\u0430 1 \u20AC \u0440\u0435\u043A\u043B\u0430\u043C\u0430" },
      meaning: { en: "Sales value divided by ad spend. Example: \u20AC1,000 of orders from \u20AC250 of ads = \u20AC4 of sales per \u20AC1.", bg: "\u0421\u0442\u043E\u0439\u043D\u043E\u0441\u0442\u0442\u0430 \u043D\u0430 \u043F\u0440\u043E\u0434\u0430\u0436\u0431\u0438\u0442\u0435, \u0440\u0430\u0437\u0434\u0435\u043B\u0435\u043D\u0430 \u043D\u0430 \u0440\u0430\u0437\u0445\u043E\u0434\u0430 \u0437\u0430 \u0440\u0435\u043A\u043B\u0430\u043C\u0430. \u041F\u0440\u0438\u043C\u0435\u0440: 1000 \u20AC \u043F\u043E\u0440\u044A\u0447\u043A\u0438 \u043E\u0442 250 \u20AC \u0440\u0435\u043A\u043B\u0430\u043C\u0430 = 4 \u20AC \u043F\u0440\u043E\u0434\u0430\u0436\u0431\u0438 \u043D\u0430 1 \u20AC." },
      good: { en: "Higher is better. Normal for a client is at or above the goal.", bg: "\u041F\u043E-\u0432\u0438\u0441\u043E\u043A\u043E \u0435 \u043F\u043E-\u0434\u043E\u0431\u0440\u0435. \u041D\u043E\u0440\u043C\u0430\u043B\u043D\u043E \u0437\u0430 \u043A\u043B\u0438\u0435\u043D\u0442\u0430 \u0435 \u043D\u0430 \u0438\u043B\u0438 \u043D\u0430\u0434 \u0446\u0435\u043B\u0442\u0430." }
    },
    daily_budget: {
      term: { en: "daily budget", bg: "\u0434\u043D\u0435\u0432\u0435\u043D \u0431\u044E\u0434\u0436\u0435\u0442" },
      meaning: { en: "The average amount a campaign may spend per day. Google may spend up to twice that on a single day, but not more than about 30 times the daily amount in a month.", bg: "\u0421\u0440\u0435\u0434\u043D\u0430\u0442\u0430 \u0441\u0443\u043C\u0430, \u043A\u043E\u044F\u0442\u043E \u0435\u0434\u043D\u0430 \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F \u043C\u043E\u0436\u0435 \u0434\u0430 \u0445\u0430\u0440\u0447\u0438 \u043D\u0430 \u0434\u0435\u043D. Google \u043C\u043E\u0436\u0435 \u0434\u0430 \u043F\u043E\u0445\u0430\u0440\u0447\u0438 \u0434\u043E \u0434\u0432\u043E\u0439\u043D\u043E \u0432 \u043E\u0442\u0434\u0435\u043B\u0435\u043D \u0434\u0435\u043D, \u043D\u043E \u043D\u0435 \u043F\u043E\u0432\u0435\u0447\u0435 \u043E\u0442 \u043E\u043A\u043E\u043B\u043E 30 \u043F\u044A\u0442\u0438 \u0434\u043D\u0435\u0432\u043D\u0430\u0442\u0430 \u0441\u0443\u043C\u0430 \u0437\u0430 \u043C\u0435\u0441\u0435\u0446." }
    },
    search_term: {
      term: { en: "search term", bg: "\u0442\u044A\u0440\u0441\u0435\u043D\u0430 \u0444\u0440\u0430\u0437\u0430" },
      meaning: { en: "The exact words a person typed into Google before clicking the ad.", bg: "\u0422\u043E\u0447\u043D\u0438\u0442\u0435 \u0434\u0443\u043C\u0438, \u043A\u043E\u0438\u0442\u043E \u0447\u043E\u0432\u0435\u043A \u0435 \u043D\u0430\u043F\u0438\u0441\u0430\u043B \u0432 Google, \u043F\u0440\u0435\u0434\u0438 \u0434\u0430 \u043A\u043B\u0438\u043A\u043D\u0435 \u043D\u0430 \u0440\u0435\u043A\u043B\u0430\u043C\u0430\u0442\u0430." }
    },
    negative_keyword: {
      term: { en: "negative keyword", bg: "\u043E\u0442\u0440\u0438\u0446\u0430\u0442\u0435\u043B\u043D\u0430 \u043A\u043B\u044E\u0447\u043E\u0432\u0430 \u0434\u0443\u043C\u0430" },
      meaning: { en: "A word or phrase you tell Google NOT to show the ads for. In square brackets, like [free sofa], it blocks only that exact search.", bg: "\u0414\u0443\u043C\u0430 \u0438\u043B\u0438 \u0444\u0440\u0430\u0437\u0430, \u0437\u0430 \u043A\u043E\u044F\u0442\u043E \u043A\u0430\u0437\u0432\u0430\u0448 \u043D\u0430 Google \u0434\u0430 \u041D\u0415 \u043F\u043E\u043A\u0430\u0437\u0432\u0430 \u0440\u0435\u043A\u043B\u0430\u043C\u0438\u0442\u0435. \u0412 \u043A\u0432\u0430\u0434\u0440\u0430\u0442\u043D\u0438 \u0441\u043A\u043E\u0431\u0438, \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440 [\u0431\u0435\u0437\u043F\u043B\u0430\u0442\u0435\u043D \u0434\u0438\u0432\u0430\u043D], \u0441\u043F\u0438\u0440\u0430 \u0441\u0430\u043C\u043E \u0442\u043E\u0447\u043D\u043E \u0442\u043E\u0432\u0430 \u0442\u044A\u0440\u0441\u0435\u043D\u0435." }
    },
    disapproved: {
      term: { en: "disapproved ad", bg: "\u043D\u0435\u043E\u0434\u043E\u0431\u0440\u0435\u043D\u0430 \u0440\u0435\u043A\u043B\u0430\u043C\u0430" },
      meaning: { en: "Google checked the ad and refuses to show it, for example because the page it leads to does not open.", bg: "Google \u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u0438\u043B \u0440\u0435\u043A\u043B\u0430\u043C\u0430\u0442\u0430 \u0438 \u043E\u0442\u043A\u0430\u0437\u0432\u0430 \u0434\u0430 \u044F \u043F\u043E\u043A\u0430\u0437\u0432\u0430, \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440 \u0437\u0430\u0449\u043E\u0442\u043E \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430\u0442\u0430, \u043A\u044A\u043C \u043A\u043E\u044F\u0442\u043E \u0432\u043E\u0434\u0438, \u043D\u0435 \u0441\u0435 \u043E\u0442\u0432\u0430\u0440\u044F." }
    },
    range: {
      term: { en: "range", bg: "\u0434\u0438\u0430\u043F\u0430\u0437\u043E\u043D" },
      meaning: { en: "Small numbers jump around by chance. Instead of one figure we show the limits the true value lies between 9 times out of 10.", bg: "\u041C\u0430\u043B\u043A\u0438\u0442\u0435 \u0447\u0438\u0441\u043B\u0430 \u0441\u043A\u0430\u0447\u0430\u0442 \u0441\u043B\u0443\u0447\u0430\u0439\u043D\u043E. \u0412\u043C\u0435\u0441\u0442\u043E \u0435\u0434\u043D\u0430 \u0446\u0438\u0444\u0440\u0430 \u043F\u043E\u043A\u0430\u0437\u0432\u0430\u043C\u0435 \u0433\u0440\u0430\u043D\u0438\u0446\u0438\u0442\u0435, \u043C\u0435\u0436\u0434\u0443 \u043A\u043E\u0438\u0442\u043E \u0438\u0441\u0442\u0438\u043D\u0441\u043A\u0430\u0442\u0430 \u0441\u0442\u043E\u0439\u043D\u043E\u0441\u0442 \u043F\u043E\u043F\u0430\u0434\u0430 \u0432 9 \u043E\u0442 10 \u0441\u043B\u0443\u0447\u0430\u044F." }
    },
    lost_to_budget: {
      term: { en: "searches missed for lack of budget", bg: "\u0442\u044A\u0440\u0441\u0435\u043D\u0438\u044F, \u0438\u0437\u043F\u0443\u0441\u043D\u0430\u0442\u0438 \u0437\u0430\u0440\u0430\u0434\u0438 \u0431\u044E\u0434\u0436\u0435\u0442\u0430" },
      meaning: { en: "The share of times the ad could have been shown but was not, because the day's budget was already used up. Example: 30% means roughly 3 of every 10 suitable searches were missed.", bg: "\u0414\u0435\u043B\u044A\u0442 \u043D\u0430 \u0441\u043B\u0443\u0447\u0430\u0438\u0442\u0435, \u0432 \u043A\u043E\u0438\u0442\u043E \u0440\u0435\u043A\u043B\u0430\u043C\u0430\u0442\u0430 \u0435 \u043C\u043E\u0436\u0435\u043B\u0430 \u0434\u0430 \u0441\u0435 \u043F\u043E\u043A\u0430\u0436\u0435, \u043D\u043E \u043D\u0435 \u0435, \u0437\u0430\u0449\u043E\u0442\u043E \u0431\u044E\u0434\u0436\u0435\u0442\u044A\u0442 \u0437\u0430 \u0434\u0435\u043D\u044F \u0432\u0435\u0447\u0435 \u0435 \u0431\u0438\u043B \u0438\u0437\u0447\u0435\u0440\u043F\u0430\u043D. \u041F\u0440\u0438\u043C\u0435\u0440: 30% \u0437\u043D\u0430\u0447\u0438, \u0447\u0435 \u0441\u0430 \u0438\u0437\u043F\u0443\u0441\u043D\u0430\u0442\u0438 \u043E\u043A\u043E\u043B\u043E 3 \u043E\u0442 \u0432\u0441\u0435\u043A\u0438 10 \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0438 \u0442\u044A\u0440\u0441\u0435\u043D\u0438\u044F." },
      good: { en: "Lower is better.", bg: "\u041F\u043E-\u043D\u0438\u0441\u043A\u043E \u0435 \u043F\u043E-\u0434\u043E\u0431\u0440\u0435." }
    },
    media_plan: {
      term: { en: "agreed budget", bg: "\u0434\u043E\u0433\u043E\u0432\u043E\u0440\u0435\u043D \u0431\u044E\u0434\u0436\u0435\u0442" },
      meaning: { en: "The monthly amount the client approved, taken from the client's media plan.", bg: "\u041C\u0435\u0441\u0435\u0447\u043D\u0430\u0442\u0430 \u0441\u0443\u043C\u0430, \u043A\u043E\u044F\u0442\u043E \u043A\u043B\u0438\u0435\u043D\u0442\u044A\u0442 \u0435 \u043E\u0434\u043E\u0431\u0440\u0438\u043B, \u0432\u0437\u0435\u0442\u0430 \u043E\u0442 \u043C\u0435\u0434\u0438\u044F \u043F\u043B\u0430\u043D\u0430 \u043D\u0430 \u043A\u043B\u0438\u0435\u043D\u0442\u0430." }
    },
    learning: {
      term: { en: "learning period", bg: "\u043F\u0435\u0440\u0438\u043E\u0434 \u043D\u0430 \u0443\u0447\u0435\u043D\u0435" },
      meaning: { en: "After some changes Google's automatic bidding needs up to about a week to settle. Results in that week are not a fair picture.", bg: "\u0421\u043B\u0435\u0434 \u043D\u044F\u043A\u043E\u0438 \u043F\u0440\u043E\u043C\u0435\u043D\u0438 \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u043D\u043E\u0442\u043E \u043D\u0430\u0434\u0434\u0430\u0432\u0430\u043D\u0435 \u043D\u0430 Google \u0438\u043C\u0430 \u043D\u0443\u0436\u0434\u0430 \u043E\u0442 \u043E\u043A\u043E\u043B\u043E \u0441\u0435\u0434\u043C\u0438\u0446\u0430, \u0437\u0430 \u0434\u0430 \u0441\u0435 \u0443\u0441\u043F\u043E\u043A\u043E\u0438. \u0420\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438\u0442\u0435 \u043F\u0440\u0435\u0437 \u0442\u0430\u0437\u0438 \u0441\u0435\u0434\u043C\u0438\u0446\u0430 \u043D\u0435 \u0441\u0430 \u0447\u0435\u0441\u0442\u043D\u0430 \u043A\u0430\u0440\u0442\u0438\u043D\u0430." }
    },
    late_conversions: {
      term: { en: "late conversions", bg: "\u0437\u0430\u043A\u044A\u0441\u043D\u0435\u043B\u0438 \u043A\u043E\u043D\u0432\u0435\u0440\u0441\u0438\u0438" },
      meaning: { en: "People often click today and enquire or buy days later. Google adds that result to the day of the click, so the most recent days always look worse than they will end up.", bg: "\u0425\u043E\u0440\u0430\u0442\u0430 \u0447\u0435\u0441\u0442\u043E \u043A\u043B\u0438\u043A\u0430\u0442 \u0434\u043D\u0435\u0441, \u0430 \u0437\u0430\u043F\u0438\u0442\u0432\u0430\u0442 \u0438\u043B\u0438 \u043A\u0443\u043F\u0443\u0432\u0430\u0442 \u0434\u043D\u0438 \u043F\u043E-\u043A\u044A\u0441\u043D\u043E. Google \u0434\u043E\u0431\u0430\u0432\u044F \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0430 \u043A\u044A\u043C \u0434\u0435\u043D\u044F \u043D\u0430 \u043A\u043B\u0438\u043A\u0430, \u0437\u0430\u0442\u043E\u0432\u0430 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0442\u0435 \u0434\u043D\u0438 \u0432\u0438\u043D\u0430\u0433\u0438 \u0438\u0437\u0433\u043B\u0435\u0436\u0434\u0430\u0442 \u043F\u043E-\u0437\u043B\u0435, \u043E\u0442\u043A\u043E\u043B\u043A\u043E\u0442\u043E \u0449\u0435 \u0441\u0435 \u043E\u043A\u0430\u0436\u0430\u0442." }
    },
    impression: {
      term: { en: "times shown", bg: "\u043F\u043E\u043A\u0430\u0437\u0432\u0430\u043D\u0438\u044F" },
      meaning: { en: "How many times the ad appeared on someone's screen.", bg: "\u041A\u043E\u043B\u043A\u043E \u043F\u044A\u0442\u0438 \u0440\u0435\u043A\u043B\u0430\u043C\u0430\u0442\u0430 \u0441\u0435 \u0435 \u043F\u043E\u044F\u0432\u0438\u043B\u0430 \u043D\u0430 \u043D\u0435\u0447\u0438\u0439 \u0435\u043A\u0440\u0430\u043D." }
    }
  };
  function fill(s, v) {
    return s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
  }
  function ui(key, lang, v = {}) {
    return fill(pick(UI[key], lang), v);
  }
  var RESULT = {
    leadgen: {
      one: { en: "enquiry", bg: "\u0437\u0430\u043F\u0438\u0442\u0432\u0430\u043D\u0435" },
      many: { en: "enquiries", bg: "\u0437\u0430\u043F\u0438\u0442\u0432\u0430\u043D\u0438\u044F" },
      none: { en: "no enquiries have", bg: "\u043D\u0438\u0442\u043E \u0435\u0434\u043D\u043E \u0437\u0430\u043F\u0438\u0442\u0432\u0430\u043D\u0435" },
      a: { en: "an enquiry", bg: "\u0435\u0434\u043D\u043E \u0437\u0430\u043F\u0438\u0442\u0432\u0430\u043D\u0435" },
      did: { en: "sent an enquiry", bg: "\u0435 \u0438\u0437\u043F\u0440\u0430\u0442\u0438\u043B \u0437\u0430\u043F\u0438\u0442\u0432\u0430\u043D\u0435" },
      each: { en: "enquiry", bg: "\u0412\u0441\u044F\u043A\u043E \u0437\u0430\u043F\u0438\u0442\u0432\u0430\u043D\u0435" }
    },
    ecommerce: {
      one: { en: "order", bg: "\u043F\u043E\u0440\u044A\u0447\u043A\u0430" },
      many: { en: "orders", bg: "\u043F\u043E\u0440\u044A\u0447\u043A\u0438" },
      none: { en: "no orders have", bg: "\u043D\u0438\u0442\u043E \u0435\u0434\u043D\u0430 \u043F\u043E\u0440\u044A\u0447\u043A\u0430" },
      a: { en: "an order", bg: "\u0435\u0434\u043D\u0430 \u043F\u043E\u0440\u044A\u0447\u043A\u0430" },
      did: { en: "placed an order", bg: "\u0435 \u043D\u0430\u043F\u0440\u0430\u0432\u0438\u043B \u043F\u043E\u0440\u044A\u0447\u043A\u0430" },
      each: { en: "order", bg: "\u0412\u0441\u044F\u043A\u0430 \u043F\u043E\u0440\u044A\u0447\u043A\u0430" }
    }
  };
  function resultWords(vertical, lang) {
    const R = RESULT[vertical] ?? RESULT.leadgen;
    return { one: R.one[lang], many: R.many[lang], none: R.none[lang], a: R.a[lang], did: R.did[lang], each: R.each[lang] };
  }
  function cardText(item, names, vertical, lang) {
    const p2 = item.proposal, f = p2.facts, F2 = formatters(lang), en = lang === "en";
    const client = names[p2.clientId] ?? p2.clientId, camp = p2.campaignId ? names[p2.campaignId] ?? p2.campaignId : "";
    const W = resultWords(vertical, lang), one = W.one, many = W.many;
    const n = (k) => Number(f[k] ?? 0), s = (k) => String(f[k] ?? "");
    const open1 = en ? `Open Google Ads and choose the account "${client}" (the account name is at the top left).` : `\u041E\u0442\u0432\u043E\u0440\u0438 Google Ads \u0438 \u0438\u0437\u0431\u0435\u0440\u0438 \u0430\u043A\u0430\u0443\u043D\u0442\u0430 \u201E${client}" (\u0438\u043C\u0435\u0442\u043E \u043D\u0430 \u0430\u043A\u0430\u0443\u043D\u0442\u0430 \u0435 \u0433\u043E\u0440\u0435 \u0432\u043B\u044F\u0432\u043E).`;
    const budgetSteps = (to) => en ? [
      open1,
      'In the left menu click "Campaigns", then "Campaigns" again to see the list.',
      `Find the row "${camp}".`,
      'In the "Budget" column move the mouse over the amount and click the small pencil.',
      `Type ${F2.money(to)} (this is the amount per day) and click "Save".`
    ] : [
      open1,
      '\u0412 \u043B\u044F\u0432\u043E\u0442\u043E \u043C\u0435\u043D\u044E \u043A\u043B\u0438\u043A\u043D\u0438 \u201ECampaigns", \u043F\u043E\u0441\u043B\u0435 \u043F\u0430\u043A \u201ECampaigns", \u0437\u0430 \u0434\u0430 \u0432\u0438\u0434\u0438\u0448 \u0441\u043F\u0438\u0441\u044A\u043A\u0430.',
      `\u041D\u0430\u043C\u0435\u0440\u0438 \u0440\u0435\u0434\u0430 \u201E${camp}".`,
      '\u0412 \u043A\u043E\u043B\u043E\u043D\u0430\u0442\u0430 \u201EBudget" \u043F\u043E\u0441\u043E\u0447\u0438 \u0441\u0443\u043C\u0430\u0442\u0430 \u0441 \u043C\u0438\u0448\u043A\u0430\u0442\u0430 \u0438 \u043A\u043B\u0438\u043A\u043D\u0438 \u043C\u0430\u043B\u043A\u0438\u044F \u043C\u043E\u043B\u0438\u0432.',
      `\u041D\u0430\u043F\u0438\u0448\u0438 ${F2.money(to)} (\u0442\u043E\u0432\u0430 \u0435 \u0441\u0443\u043C\u0430\u0442\u0430 \u043D\u0430 \u0434\u0435\u043D) \u0438 \u043A\u043B\u0438\u043A\u043D\u0438 \u201ESave".`
    ];
    const budgetWrong = en ? ['If the "Budget" column shows a name with a small "shared" label instead of an amount, this budget is shared by several campaigns. Stop and ask the team lead.', "On a single day Google may spend up to twice the daily budget. That is normal and evens out over the month."] : ['\u0410\u043A\u043E \u0432 \u043A\u043E\u043B\u043E\u043D\u0430\u0442\u0430 \u201EBudget" \u0432\u043C\u0435\u0441\u0442\u043E \u0441\u0443\u043C\u0430 \u0438\u043C\u0430 \u0438\u043C\u0435 \u0441 \u043C\u0430\u043B\u044A\u043A \u0435\u0442\u0438\u043A\u0435\u0442 \u201Eshared", \u0442\u043E\u0437\u0438 \u0431\u044E\u0434\u0436\u0435\u0442 \u0435 \u043E\u0431\u0449 \u0437\u0430 \u043D\u044F\u043A\u043E\u043B\u043A\u043E \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u0438. \u0421\u043F\u0440\u0438 \u0438 \u043F\u043E\u043F\u0438\u0442\u0430\u0439 \u0440\u044A\u043A\u043E\u0432\u043E\u0434\u0438\u0442\u0435\u043B\u044F \u043D\u0430 \u0435\u043A\u0438\u043F\u0430.', "\u0412 \u043E\u0442\u0434\u0435\u043B\u0435\u043D \u0434\u0435\u043D Google \u043C\u043E\u0436\u0435 \u0434\u0430 \u043F\u043E\u0445\u0430\u0440\u0447\u0438 \u0434\u043E \u0434\u0432\u043E\u0439\u043D\u043E \u043D\u0430\u0434 \u0434\u043D\u0435\u0432\u043D\u0438\u044F \u0431\u044E\u0434\u0436\u0435\u0442. \u0422\u043E\u0432\u0430 \u0435 \u043D\u043E\u0440\u043C\u0430\u043B\u043D\u043E \u0438 \u0441\u0435 \u0438\u0437\u0440\u0430\u0432\u043D\u044F\u0432\u0430 \u0432 \u0440\u0430\u043C\u043A\u0438\u0442\u0435 \u043D\u0430 \u043C\u0435\u0441\u0435\u0446\u0430."];
    const budgetUndo = (back) => en ? `Repeat the same steps and type the old amount, ${F2.money(back)}.` : `\u041F\u043E\u0432\u0442\u043E\u0440\u0438 \u0441\u044A\u0449\u0438\u0442\u0435 \u0441\u0442\u044A\u043F\u043A\u0438 \u0438 \u043D\u0430\u043F\u0438\u0448\u0438 \u0441\u0442\u0430\u0440\u0430\u0442\u0430 \u0441\u0443\u043C\u0430, ${F2.money(back)}.`;
    const prePost = (d) => en ? `On ${F2.date(d)} we compare the two weeks after your change with the four weeks before it, using this client's other campaigns to rule out a busy or quiet season. We wait until then so that late conversions have arrived.` : `\u041D\u0430 ${F2.date(d)} \u0441\u0440\u0430\u0432\u043D\u044F\u0432\u0430\u043C\u0435 \u0434\u0432\u0435\u0442\u0435 \u0441\u0435\u0434\u043C\u0438\u0446\u0438 \u0441\u043B\u0435\u0434 \u0442\u0432\u043E\u044F\u0442\u0430 \u043F\u0440\u043E\u043C\u044F\u043D\u0430 \u0441 \u0447\u0435\u0442\u0438\u0440\u0438\u0442\u0435 \u0441\u0435\u0434\u043C\u0438\u0446\u0438 \u043F\u0440\u0435\u0434\u0438 \u043D\u0435\u044F, \u043A\u0430\u0442\u043E \u0438\u0437\u043F\u043E\u043B\u0437\u0432\u0430\u043C\u0435 \u0434\u0440\u0443\u0433\u0438\u0442\u0435 \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u0438 \u043D\u0430 \u043A\u043B\u0438\u0435\u043D\u0442\u0430, \u0437\u0430 \u0434\u0430 \u0438\u0437\u043A\u043B\u044E\u0447\u0438\u043C \u0441\u0438\u043B\u0435\u043D \u0438\u043B\u0438 \u0441\u043B\u0430\u0431 \u0441\u0435\u0437\u043E\u043D. \u0427\u0430\u043A\u0430\u043C\u0435 \u0434\u043E\u0442\u043E\u0433\u0430\u0432\u0430, \u0437\u0430 \u0434\u0430 \u043F\u0440\u0438\u0441\u0442\u0438\u0433\u043D\u0430\u0442 \u0437\u0430\u043A\u044A\u0441\u043D\u0435\u043B\u0438\u0442\u0435 \u043A\u043E\u043D\u0432\u0435\u0440\u0441\u0438\u0438.`;
    const base = {
      cls: ui(p2.cls, lang),
      client,
      where: camp,
      worth: p2.value ? ui("worth", lang, { mid: F2.money(p2.value.mid) }) : "",
      worthRange: p2.value ? ui("worthRange", lang, { low: F2.money(p2.value.low), high: F2.money(p2.value.high) }) : "",
      strength: ui(p2.strength === "fact" ? "stFact" : p2.strength === "strong" ? "stStrong" : "stModerate", lang),
      strengthHelp: ui(p2.strength === "fact" ? "stFactHelp" : p2.strength === "strong" ? "stStrongHelp" : "stModerateHelp", lang),
      effort: ui("effort", lang, { n: p2.effortMin })
    };
    const reasons = (...keys) => [...keys, "client_asked_not_to", "already_done", "evidence_not_convincing", "wrong_timing"];
    switch (p2.kind) {
      case "tracking_stopped": {
        const known = n("statusKnown") === 1, site = n("siteEvents");
        const why = en ? [
          known ? "In Google Ads the setting that counts results is switched off or removed. This is read directly from the account." : `In these ${n("zeroDays")} days the ads were clicked ${F2.int(n("clicks"))} times. That many clicks normally bring about ${F2.num(n("expected"))} ${many} even on a slow week. Getting none by chance is very unlikely.`,
          site > 0 ? `The website's own counter (Google Analytics) still recorded ${F2.int(site)} ${many} in the same days. So visitors are still converting \u2014 it is the counting in Google Ads that broke.` : "The website's own counter (Google Analytics) recorded none either. The form or checkout itself may be broken \u2014 test it first."
        ] : [
          known ? "\u0412 Google Ads \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0442\u0430, \u043A\u043E\u044F\u0442\u043E \u0431\u0440\u043E\u0438 \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438\u0442\u0435, \u0435 \u0438\u0437\u043A\u043B\u044E\u0447\u0435\u043D\u0430 \u0438\u043B\u0438 \u043F\u0440\u0435\u043C\u0430\u0445\u043D\u0430\u0442\u0430. \u0422\u043E\u0432\u0430 \u0435 \u043F\u0440\u043E\u0447\u0435\u0442\u0435\u043D\u043E \u0434\u0438\u0440\u0435\u043A\u0442\u043D\u043E \u043E\u0442 \u0430\u043A\u0430\u0443\u043D\u0442\u0430." : `\u041F\u0440\u0435\u0437 \u0442\u0435\u0437\u0438 ${n("zeroDays")} \u0434\u043D\u0438 \u0440\u0435\u043A\u043B\u0430\u043C\u0438\u0442\u0435 \u0441\u0430 \u043A\u043B\u0438\u043A\u043D\u0430\u0442\u0438 ${F2.int(n("clicks"))} \u043F\u044A\u0442\u0438. \u0422\u043E\u043B\u043A\u043E\u0432\u0430 \u043A\u043B\u0438\u043A\u043E\u0432\u0435 \u043E\u0431\u0438\u043A\u043D\u043E\u0432\u0435\u043D\u043E \u043D\u043E\u0441\u044F\u0442 \u043E\u043A\u043E\u043B\u043E ${F2.num(n("expected"))} ${many} \u0434\u043E\u0440\u0438 \u0432 \u0441\u043B\u0430\u0431\u0430 \u0441\u0435\u0434\u043C\u0438\u0446\u0430. \u0414\u0430 \u043D\u044F\u043C\u0430 \u043D\u0438\u0442\u043E \u0435\u0434\u043D\u043E \u043F\u043E \u0441\u043B\u0443\u0447\u0430\u0439\u043D\u043E\u0441\u0442 \u0435 \u043C\u043D\u043E\u0433\u043E \u043C\u0430\u043B\u043A\u043E \u0432\u0435\u0440\u043E\u044F\u0442\u043D\u043E.`,
          site > 0 ? `\u0421\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u0438\u044F\u0442 \u0431\u0440\u043E\u044F\u0447 \u043D\u0430 \u0441\u0430\u0439\u0442\u0430 (Google Analytics) \u0435 \u0437\u0430\u043F\u0438\u0441\u0430\u043B ${F2.int(site)} ${many} \u043F\u0440\u0435\u0437 \u0441\u044A\u0449\u0438\u0442\u0435 \u0434\u043D\u0438. \u0417\u043D\u0430\u0447\u0438 \u043F\u043E\u0441\u0435\u0442\u0438\u0442\u0435\u043B\u0438\u0442\u0435 \u043F\u0440\u043E\u0434\u044A\u043B\u0436\u0430\u0432\u0430\u0442 \u0434\u0430 \u043E\u0441\u0442\u0430\u0432\u044F\u0442 ${many} \u2014 \u0441\u0447\u0443\u043F\u0435\u043D\u043E \u0435 \u0431\u0440\u043E\u0435\u043D\u0435\u0442\u043E \u0432 Google Ads.` : "\u0421\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u0438\u044F\u0442 \u0431\u0440\u043E\u044F\u0447 \u043D\u0430 \u0441\u0430\u0439\u0442\u0430 (Google Analytics) \u0441\u044A\u0449\u043E \u043D\u0435 \u0435 \u0437\u0430\u043F\u0438\u0441\u0430\u043B \u043D\u0438\u0449\u043E. \u0412\u044A\u0437\u043C\u043E\u0436\u043D\u043E \u0435 \u0441\u0430\u043C\u0430\u0442\u0430 \u0444\u043E\u0440\u043C\u0430 \u0438\u043B\u0438 \u043A\u043E\u043B\u0438\u0447\u043A\u0430 \u0434\u0430 \u0435 \u0441\u0447\u0443\u043F\u0435\u043D\u0430 \u2014 \u043F\u044A\u0440\u0432\u043E \u044F \u0438\u0437\u043F\u0440\u043E\u0431\u0432\u0430\u0439."
        ];
        return {
          ...base,
          headline: en ? `${client}: the ads still get clicks, but ${W.none} been counted for ${n("zeroDays")} days (since ${F2.date(s("zeroFrom"))}).` : `${client}: \u0440\u0435\u043A\u043B\u0430\u043C\u0438\u0442\u0435 \u043F\u043E\u043B\u0443\u0447\u0430\u0432\u0430\u0442 \u043A\u043B\u0438\u043A\u043E\u0432\u0435, \u043D\u043E \u043E\u0442 ${n("zeroDays")} \u0434\u043D\u0438 (\u043E\u0442 ${F2.date(s("zeroFrom"))}) \u043D\u0435 \u0435 \u043F\u0440\u0435\u0431\u0440\u043E\u0435\u043D\u043E ${W.none}.`,
          worth: en ? "Cannot be put in money \u2014 everything else we measure depends on this" : "\u041D\u0435 \u043C\u043E\u0436\u0435 \u0434\u0430 \u0441\u0435 \u0438\u0437\u0440\u0430\u0437\u0438 \u0432 \u043F\u0430\u0440\u0438 \u2014 \u0432\u0441\u0438\u0447\u043A\u043E \u043E\u0441\u0442\u0430\u043D\u0430\u043B\u043E, \u043A\u043E\u0435\u0442\u043E \u043C\u0435\u0440\u0438\u043C, \u0437\u0430\u0432\u0438\u0441\u0438 \u043E\u0442 \u0442\u043E\u0432\u0430",
          worthRange: "",
          why,
          say: en ? `Google Ads has stopped counting your ${many}. The ads are still running, but until this is fixed we cannot see what works, and Google's automatic bidding is working blind.` : `Google Ads \u0435 \u0441\u043F\u0440\u044F\u043B \u0434\u0430 \u0431\u0440\u043E\u0438 \u0432\u0430\u0448\u0438\u0442\u0435 ${many}. \u0420\u0435\u043A\u043B\u0430\u043C\u0438\u0442\u0435 \u043F\u0440\u043E\u0434\u044A\u043B\u0436\u0430\u0432\u0430\u0442 \u0434\u0430 \u0432\u044A\u0440\u0432\u044F\u0442, \u043D\u043E \u0434\u043E\u043A\u0430\u0442\u043E \u0442\u043E\u0432\u0430 \u043D\u0435 \u0441\u0435 \u043E\u043F\u0440\u0430\u0432\u0438, \u043D\u0435 \u0432\u0438\u0436\u0434\u0430\u043C\u0435 \u043A\u043E\u0435 \u0440\u0430\u0431\u043E\u0442\u0438, \u0430 \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u043D\u043E\u0442\u043E \u043D\u0430\u0434\u0434\u0430\u0432\u0430\u043D\u0435 \u043D\u0430 Google \u0440\u0430\u0431\u043E\u0442\u0438 \u043D\u0430 \u0441\u043B\u044F\u043F\u043E.`,
          steps: en ? [
            open1,
            'In the left menu click "Goals", then "Conversions", then "Summary".',
            'Find the main result in the list (its name is in the numbers below) and read the "Status" column.',
            'If the row is missing: above the table set the status filter to "All". If the row then shows "Removed", tick its box, click "Edit" and choose "Enable".',
            'If the status says "No recent conversions" or "Inactive": the code on the website has stopped reporting. Send a test enquiry or test order on the website yourself, then tell whoever maintains the website that the Google tag does not fire on the thank-you page.',
            "Do not change budgets, bids or ads while the counting is broken."
          ] : [
            open1,
            '\u0412 \u043B\u044F\u0432\u043E\u0442\u043E \u043C\u0435\u043D\u044E \u043A\u043B\u0438\u043A\u043D\u0438 \u201EGoals", \u043F\u043E\u0441\u043B\u0435 \u201EConversions", \u043F\u043E\u0441\u043B\u0435 \u201ESummary".',
            '\u041D\u0430\u043C\u0435\u0440\u0438 \u043E\u0441\u043D\u043E\u0432\u043D\u0438\u044F \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442 \u0432 \u0441\u043F\u0438\u0441\u044A\u043A\u0430 (\u0438\u043C\u0435\u0442\u043E \u043C\u0443 \u0435 \u0432 \u0447\u0438\u0441\u043B\u0430\u0442\u0430 \u043F\u043E-\u0434\u043E\u043B\u0443) \u0438 \u043F\u0440\u043E\u0447\u0435\u0442\u0438 \u043A\u043E\u043B\u043E\u043D\u0430\u0442\u0430 \u201EStatus".',
            '\u0410\u043A\u043E \u0440\u0435\u0434\u044A\u0442 \u043B\u0438\u043F\u0441\u0432\u0430: \u043D\u0430\u0434 \u0442\u0430\u0431\u043B\u0438\u0446\u0430\u0442\u0430 \u0441\u043B\u043E\u0436\u0438 \u0444\u0438\u043B\u0442\u044A\u0440\u0430 \u0437\u0430 \u0441\u0442\u0430\u0442\u0443\u0441 \u043D\u0430 \u201EAll". \u0410\u043A\u043E \u0442\u043E\u0433\u0430\u0432\u0430 \u0440\u0435\u0434\u044A\u0442 \u043F\u043E\u043A\u0430\u0437\u0432\u0430 \u201ERemoved", \u0441\u043B\u043E\u0436\u0438 \u043E\u0442\u043C\u0435\u0442\u043A\u0430, \u043A\u043B\u0438\u043A\u043D\u0438 \u201EEdit" \u0438 \u0438\u0437\u0431\u0435\u0440\u0438 \u201EEnable".',
            '\u0410\u043A\u043E \u0441\u0442\u0430\u0442\u0443\u0441\u044A\u0442 \u0435 \u201ENo recent conversions" \u0438\u043B\u0438 \u201EInactive": \u043A\u043E\u0434\u044A\u0442 \u043D\u0430 \u0441\u0430\u0439\u0442\u0430 \u0435 \u0441\u043F\u0440\u044F\u043B \u0434\u0430 \u0438\u0437\u043F\u0440\u0430\u0449\u0430 \u0434\u0430\u043D\u043D\u0438. \u0418\u0437\u043F\u0440\u0430\u0442\u0438 \u0441\u0430\u043C \u0442\u0435\u0441\u0442\u043E\u0432\u043E \u0437\u0430\u043F\u0438\u0442\u0432\u0430\u043D\u0435 \u0438\u043B\u0438 \u0442\u0435\u0441\u0442\u043E\u0432\u0430 \u043F\u043E\u0440\u044A\u0447\u043A\u0430 \u043F\u0440\u0435\u0437 \u0441\u0430\u0439\u0442\u0430, \u043F\u043E\u0441\u043B\u0435 \u043A\u0430\u0436\u0438 \u043D\u0430 \u0447\u043E\u0432\u0435\u043A\u0430, \u043A\u043E\u0439\u0442\u043E \u043F\u043E\u0434\u0434\u044A\u0440\u0436\u0430 \u0441\u0430\u0439\u0442\u0430, \u0447\u0435 Google \u0442\u0430\u0433\u044A\u0442 \u043D\u0435 \u0441\u0435 \u0437\u0430\u0434\u0435\u0439\u0441\u0442\u0432\u0430 \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430\u0442\u0430 \u201E\u0411\u043B\u0430\u0433\u043E\u0434\u0430\u0440\u0438\u043C".',
            "\u041D\u0435 \u043F\u0440\u043E\u043C\u0435\u043D\u044F\u0439 \u0431\u044E\u0434\u0436\u0435\u0442\u0438, \u043E\u0444\u0435\u0440\u0442\u0438 \u0438 \u0440\u0435\u043A\u043B\u0430\u043C\u0438, \u0434\u043E\u043A\u0430\u0442\u043E \u0431\u0440\u043E\u0435\u043D\u0435\u0442\u043E \u0435 \u0441\u0447\u0443\u043F\u0435\u043D\u043E."
          ],
          after: en ? `Within a day the "Status" column says "Recording conversions" and today's "Conversions" figure is above zero.` : '\u0414\u043E \u0435\u0434\u0438\u043D \u0434\u0435\u043D \u043A\u043E\u043B\u043E\u043D\u0430\u0442\u0430 \u201EStatus" \u043F\u043E\u043A\u0430\u0437\u0432\u0430 \u201ERecording conversions", \u0430 \u0447\u0438\u0441\u043B\u043E\u0442\u043E \u201EConversions" \u0437\u0430 \u0434\u043D\u0435\u0441 \u0435 \u043D\u0430\u0434 \u043D\u0443\u043B\u0430.',
          wrong: en ? ['If after 24 hours the status has not changed, the cause is on the website, not in Google Ads. Pass it to whoever maintains the site and mark this item "No \u2014 already handled another way" only when they confirm.'] : ['\u0410\u043A\u043E \u0441\u043B\u0435\u0434 24 \u0447\u0430\u0441\u0430 \u0441\u0442\u0430\u0442\u0443\u0441\u044A\u0442 \u043D\u0435 \u0441\u0435 \u0435 \u043F\u0440\u043E\u043C\u0435\u043D\u0438\u043B, \u043F\u0440\u0438\u0447\u0438\u043D\u0430\u0442\u0430 \u0435 \u0432 \u0441\u0430\u0439\u0442\u0430, \u0430 \u043D\u0435 \u0432 Google Ads. \u041F\u0440\u0435\u0434\u0430\u0439 \u0433\u043E \u043D\u0430 \u0447\u043E\u0432\u0435\u043A\u0430, \u043A\u043E\u0439\u0442\u043E \u043F\u043E\u0434\u0434\u044A\u0440\u0436\u0430 \u0441\u0430\u0439\u0442\u0430, \u0438 \u043E\u0442\u0431\u0435\u043B\u0435\u0436\u0438 \u201E\u041D\u0435 \u2014 \u0432\u0435\u0447\u0435 \u0435 \u0440\u0435\u0448\u0435\u043D\u043E \u043F\u043E \u0434\u0440\u0443\u0433 \u043D\u0430\u0447\u0438\u043D" \u0435\u0434\u0432\u0430 \u043A\u043E\u0433\u0430\u0442\u043E \u043F\u043E\u0442\u0432\u044A\u0440\u0434\u044F\u0442.'],
          undo: en ? "Nothing to undo: you only switch the counting back on." : "\u041D\u044F\u043C\u0430 \u043A\u0430\u043A\u0432\u043E \u0434\u0430 \u0441\u0435 \u0432\u0440\u044A\u0449\u0430: \u0441\u0430\u043C\u043E \u0432\u043A\u043B\u044E\u0447\u0432\u0430\u0448 \u0431\u0440\u043E\u0435\u043D\u0435\u0442\u043E \u043E\u0431\u0440\u0430\u0442\u043D\u043E.",
          changes: en ? `New ${many} are counted again from the moment it is fixed.` : `\u041D\u043E\u0432\u0438\u0442\u0435 ${many} \u0441\u0435 \u0431\u0440\u043E\u044F\u0442 \u043E\u0442\u043D\u043E\u0432\u043E \u043E\u0442 \u043C\u043E\u043C\u0435\u043D\u0442\u0430 \u043D\u0430 \u043F\u043E\u043F\u0440\u0430\u0432\u043A\u0430\u0442\u0430.`,
          stays: en ? "Budgets, bids and ads are not touched. The days already missed cannot be recovered." : "\u0411\u044E\u0434\u0436\u0435\u0442\u0438\u0442\u0435, \u043E\u0444\u0435\u0440\u0442\u0438\u0442\u0435 \u0438 \u0440\u0435\u043A\u043B\u0430\u043C\u0438\u0442\u0435 \u043D\u0435 \u0441\u0435 \u043F\u0438\u043F\u0430\u0442. \u0412\u0435\u0447\u0435 \u043F\u0440\u043E\u043F\u0443\u0441\u043D\u0430\u0442\u0438\u0442\u0435 \u0434\u043D\u0438 \u043D\u0435 \u043C\u043E\u0433\u0430\u0442 \u0434\u0430 \u0441\u0435 \u0432\u044A\u0437\u0441\u0442\u0430\u043D\u043E\u0432\u044F\u0442.",
          ifNothing: en ? "Each further day, automatic bidding has less to learn from and this month's report shows fewer results than really happened." : "\u0421 \u0432\u0441\u0435\u043A\u0438 \u0441\u043B\u0435\u0434\u0432\u0430\u0449 \u0434\u0435\u043D \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u043D\u043E\u0442\u043E \u043D\u0430\u0434\u0434\u0430\u0432\u0430\u043D\u0435 \u0438\u043C\u0430 \u0432\u0441\u0435 \u043F\u043E-\u043C\u0430\u043B\u043A\u043E, \u043E\u0442 \u043A\u043E\u0435\u0442\u043E \u0434\u0430 \u0441\u0435 \u0443\u0447\u0438, \u0430 \u043E\u0442\u0447\u0435\u0442\u044A\u0442 \u0437\u0430 \u043C\u0435\u0441\u0435\u0446\u0430 \u043F\u043E\u043A\u0430\u0437\u0432\u0430 \u043F\u043E-\u043C\u0430\u043B\u043A\u043E \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438 \u043E\u0442 \u0440\u0435\u0430\u043B\u043D\u0438\u0442\u0435.",
          check: en ? `We look again on ${F2.date(p2.readOn)}: "fixed" means new ${many} are being counted.` : `\u041F\u043E\u0433\u043B\u0435\u0436\u0434\u0430\u043C\u0435 \u043F\u0430\u043A \u043D\u0430 ${F2.date(p2.readOn)}: \u201E\u043E\u043F\u0440\u0430\u0432\u0435\u043D\u043E" \u0437\u043D\u0430\u0447\u0438, \u0447\u0435 \u043D\u043E\u0432\u0438\u0442\u0435 ${many} \u0441\u0435 \u0431\u0440\u043E\u044F\u0442.`,
          terms: ["conversion", "conversion_action"],
          refuseReasons: reasons()
        };
      }
      case "ads_disapproved": {
        return {
          ...base,
          headline: en ? `${client}: the campaign "${camp}" has almost stopped being shown \u2014 Google rejected its ad.` : `${client}: \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F\u0442\u0430 \u201E${camp}" \u043F\u043E\u0447\u0442\u0438 \u0441\u043F\u0440\u044F \u0434\u0430 \u0441\u0435 \u043F\u043E\u043A\u0430\u0437\u0432\u0430 \u2014 Google \u043E\u0442\u0445\u0432\u044A\u0440\u043B\u0438 \u0440\u0435\u043A\u043B\u0430\u043C\u0430\u0442\u0430 \u045D.`,
          worth: p2.value ? base.worth : en ? "Value not shown: before it stopped, this campaign cost about as much as its results were worth" : "\u0421\u0442\u043E\u0439\u043D\u043E\u0441\u0442 \u043D\u0435 \u0441\u0435 \u043F\u043E\u043A\u0430\u0437\u0432\u0430: \u043F\u0440\u0435\u0434\u0438 \u0434\u0430 \u0441\u043F\u0440\u0435, \u0442\u0430\u0437\u0438 \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F \u0441\u0442\u0440\u0443\u0432\u0430\u0448\u0435 \u043F\u0440\u0438\u0431\u043B\u0438\u0437\u0438\u0442\u0435\u043B\u043D\u043E \u043A\u043E\u043B\u043A\u043E\u0442\u043E \u043D\u043E\u0441\u0435\u0445\u0430 \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438\u0442\u0435 \u045D",
          why: en ? [`Google marks the ad as "Disapproved". The reason it gives: "${s("topic")}".`, `The campaign used to be shown about ${F2.int(n("impressionsUsual"))} times a day. In the last two days it was shown ${F2.int(n("impressionsRecent"))} times in total.`] : [`Google \u043E\u0442\u0431\u0435\u043B\u044F\u0437\u0432\u0430 \u0440\u0435\u043A\u043B\u0430\u043C\u0430\u0442\u0430 \u043A\u0430\u0442\u043E \u201EDisapproved" (\u043D\u0435\u043E\u0434\u043E\u0431\u0440\u0435\u043D\u0430). \u041F\u0440\u0438\u0447\u0438\u043D\u0430\u0442\u0430, \u043A\u043E\u044F\u0442\u043E \u0434\u0430\u0432\u0430: \u201E${s("topic")}".`, `\u041A\u0430\u043C\u043F\u0430\u043D\u0438\u044F\u0442\u0430 \u0441\u0435 \u043F\u043E\u043A\u0430\u0437\u0432\u0430\u0448\u0435 \u043E\u043A\u043E\u043B\u043E ${F2.int(n("impressionsUsual"))} \u043F\u044A\u0442\u0438 \u043D\u0430 \u0434\u0435\u043D. \u041F\u0440\u0435\u0437 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0442\u0435 \u0434\u0432\u0430 \u0434\u043D\u0438 \u0435 \u043F\u043E\u043A\u0430\u0437\u0430\u043D\u0430 \u043E\u0431\u0449\u043E ${F2.int(n("impressionsRecent"))} \u043F\u044A\u0442\u0438.`],
          say: en ? `Google rejected one of your ads, so that campaign is not being shown. We are fixing the cause and asking Google to check it again; that usually takes one working day.` : `Google \u043E\u0442\u0445\u0432\u044A\u0440\u043B\u0438 \u0435\u0434\u043D\u0430 \u043E\u0442 \u0432\u0430\u0448\u0438\u0442\u0435 \u0440\u0435\u043A\u043B\u0430\u043C\u0438 \u0438 \u0437\u0430\u0442\u043E\u0432\u0430 \u0442\u0430\u0437\u0438 \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F \u043D\u0435 \u0441\u0435 \u043F\u043E\u043A\u0430\u0437\u0432\u0430. \u041E\u043F\u0440\u0430\u0432\u044F\u043C\u0435 \u043F\u0440\u0438\u0447\u0438\u043D\u0430\u0442\u0430 \u0438 \u0438\u0441\u043A\u0430\u043C\u0435 \u043E\u0442 Google \u043D\u043E\u0432\u0430 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0430; \u043E\u0431\u0438\u043A\u043D\u043E\u0432\u0435\u043D\u043E \u043E\u0442\u043D\u0435\u043C\u0430 \u0435\u0434\u0438\u043D \u0440\u0430\u0431\u043E\u0442\u0435\u043D \u0434\u0435\u043D.`,
          steps: en ? [
            open1,
            'In the left menu click "Campaigns", then "Ads".',
            `In the table find the ad of the campaign "${camp}" whose "Status" column says "Disapproved" in red.`,
            'Move the mouse over the word "Disapproved". A box opens with the exact reason. Read it.',
            'Fix the cause. If the reason is about the page the ad leads to: open that page in your browser and check that it loads. If the reason is about the wording: click the pencil next to the ad, correct the text and click "Save".',
            'If you changed the ad, Google re-checks it automatically. If you only fixed the website, open the same box again, click "Appeal" and choose "Made changes to comply with policy".'
          ] : [
            open1,
            '\u0412 \u043B\u044F\u0432\u043E\u0442\u043E \u043C\u0435\u043D\u044E \u043A\u043B\u0438\u043A\u043D\u0438 \u201ECampaigns", \u043F\u043E\u0441\u043B\u0435 \u201EAds".',
            `\u0412 \u0442\u0430\u0431\u043B\u0438\u0446\u0430\u0442\u0430 \u043D\u0430\u043C\u0435\u0440\u0438 \u0440\u0435\u043A\u043B\u0430\u043C\u0430\u0442\u0430 \u043D\u0430 \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F\u0442\u0430 \u201E${camp}", \u043F\u0440\u0438 \u043A\u043E\u044F\u0442\u043E \u043A\u043E\u043B\u043E\u043D\u0430\u0442\u0430 \u201EStatus" \u043F\u043E\u043A\u0430\u0437\u0432\u0430 \u201EDisapproved" \u0432 \u0447\u0435\u0440\u0432\u0435\u043D\u043E.`,
            '\u041F\u043E\u0441\u043E\u0447\u0438 \u0441 \u043C\u0438\u0448\u043A\u0430\u0442\u0430 \u0434\u0443\u043C\u0430\u0442\u0430 \u201EDisapproved". \u041E\u0442\u0432\u0430\u0440\u044F \u0441\u0435 \u043F\u0440\u043E\u0437\u043E\u0440\u0447\u0435 \u0441 \u0442\u043E\u0447\u043D\u0430\u0442\u0430 \u043F\u0440\u0438\u0447\u0438\u043D\u0430. \u041F\u0440\u043E\u0447\u0435\u0442\u0438 \u044F.',
            '\u041E\u043F\u0440\u0430\u0432\u0438 \u043F\u0440\u0438\u0447\u0438\u043D\u0430\u0442\u0430. \u0410\u043A\u043E \u0435 \u0441\u0432\u044A\u0440\u0437\u0430\u043D\u0430 \u0441\u044A\u0441 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430\u0442\u0430, \u043A\u044A\u043C \u043A\u043E\u044F\u0442\u043E \u0432\u043E\u0434\u0438 \u0440\u0435\u043A\u043B\u0430\u043C\u0430\u0442\u0430: \u043E\u0442\u0432\u043E\u0440\u0438 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430\u0442\u0430 \u0432 \u0431\u0440\u0430\u0443\u0437\u044A\u0440\u0430 \u0438 \u043F\u0440\u043E\u0432\u0435\u0440\u0438 \u0434\u0430\u043B\u0438 \u0441\u0435 \u0437\u0430\u0440\u0435\u0436\u0434\u0430. \u0410\u043A\u043E \u0435 \u0441\u0432\u044A\u0440\u0437\u0430\u043D\u0430 \u0441 \u0442\u0435\u043A\u0441\u0442\u0430: \u043A\u043B\u0438\u043A\u043D\u0438 \u043C\u043E\u043B\u0438\u0432\u0430 \u0434\u043E \u0440\u0435\u043A\u043B\u0430\u043C\u0430\u0442\u0430, \u043F\u043E\u043F\u0440\u0430\u0432\u0438 \u0442\u0435\u043A\u0441\u0442\u0430 \u0438 \u043A\u043B\u0438\u043A\u043D\u0438 \u201ESave".',
            '\u0410\u043A\u043E \u0441\u0438 \u043F\u0440\u043E\u043C\u0435\u043D\u0438\u043B \u0440\u0435\u043A\u043B\u0430\u043C\u0430\u0442\u0430, Google \u044F \u043F\u0440\u043E\u0432\u0435\u0440\u044F\u0432\u0430 \u043E\u0442\u043D\u043E\u0432\u043E \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u043D\u043E. \u0410\u043A\u043E \u0441\u0438 \u043E\u043F\u0440\u0430\u0432\u0438\u043B \u0441\u0430\u043C\u043E \u0441\u0430\u0439\u0442\u0430, \u043E\u0442\u0432\u043E\u0440\u0438 \u043F\u0430\u043A \u0441\u044A\u0449\u043E\u0442\u043E \u043F\u0440\u043E\u0437\u043E\u0440\u0447\u0435, \u043A\u043B\u0438\u043A\u043D\u0438 \u201EAppeal" \u0438 \u0438\u0437\u0431\u0435\u0440\u0438 \u201EMade changes to comply with policy".'
          ],
          after: en ? 'The status changes to "Under review" and then, usually within one working day, to "Eligible".' : '\u0421\u0442\u0430\u0442\u0443\u0441\u044A\u0442 \u0441\u0442\u0430\u0432\u0430 \u201EUnder review", \u0430 \u043F\u043E\u0441\u043B\u0435, \u043E\u0431\u0438\u043A\u043D\u043E\u0432\u0435\u043D\u043E \u0434\u043E \u0435\u0434\u0438\u043D \u0440\u0430\u0431\u043E\u0442\u0435\u043D \u0434\u0435\u043D, \u201EEligible".',
          wrong: en ? ['If it turns "Disapproved" again, the cause is not fixed yet \u2014 read the reason again. Do not create a copy of the ad to get around the check; Google treats that as a violation.'] : ['\u0410\u043A\u043E \u043E\u0442\u043D\u043E\u0432\u043E \u0441\u0442\u0430\u043D\u0435 \u201EDisapproved", \u043F\u0440\u0438\u0447\u0438\u043D\u0430\u0442\u0430 \u043E\u0449\u0435 \u043D\u0435 \u0435 \u043E\u043F\u0440\u0430\u0432\u0435\u043D\u0430 \u2014 \u043F\u0440\u043E\u0447\u0435\u0442\u0438 \u044F \u043F\u0430\u043A. \u041D\u0435 \u0441\u044A\u0437\u0434\u0430\u0432\u0430\u0439 \u043A\u043E\u043F\u0438\u0435 \u043D\u0430 \u0440\u0435\u043A\u043B\u0430\u043C\u0430\u0442\u0430, \u0437\u0430 \u0434\u0430 \u0437\u0430\u043E\u0431\u0438\u043A\u043E\u043B\u0438\u0448 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0430\u0442\u0430; Google \u0433\u043E \u0441\u043C\u044F\u0442\u0430 \u0437\u0430 \u043D\u0430\u0440\u0443\u0448\u0435\u043D\u0438\u0435.'],
          undo: en ? "Nothing to undo: you are restoring the ad, not changing the plan." : "\u041D\u044F\u043C\u0430 \u043A\u0430\u043A\u0432\u043E \u0434\u0430 \u0441\u0435 \u0432\u0440\u044A\u0449\u0430: \u0432\u044A\u0437\u0441\u0442\u0430\u043D\u043E\u0432\u044F\u0432\u0430\u0448 \u0440\u0435\u043A\u043B\u0430\u043C\u0430\u0442\u0430, \u043D\u0435 \u043F\u0440\u043E\u043C\u0435\u043D\u044F\u0448 \u043F\u043B\u0430\u043D\u0430.",
          changes: en ? `The campaign is shown again. Before it stopped, it brought about ${F2.num(n("conversionsUsual"))} ${many} a month.` : `\u041A\u0430\u043C\u043F\u0430\u043D\u0438\u044F\u0442\u0430 \u043E\u0442\u043D\u043E\u0432\u043E \u0441\u0435 \u043F\u043E\u043A\u0430\u0437\u0432\u0430. \u041F\u0440\u0435\u0434\u0438 \u0434\u0430 \u0441\u043F\u0440\u0435, \u043D\u043E\u0441\u0435\u0448\u0435 \u043E\u043A\u043E\u043B\u043E ${F2.num(n("conversionsUsual"))} ${many} \u043D\u0430 \u043C\u0435\u0441\u0435\u0446.`,
          stays: en ? "Budgets and the other campaigns are not touched." : "\u0411\u044E\u0434\u0436\u0435\u0442\u0438\u0442\u0435 \u0438 \u043E\u0441\u0442\u0430\u043D\u0430\u043B\u0438\u0442\u0435 \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u0438 \u043D\u0435 \u0441\u0435 \u043F\u0438\u043F\u0430\u0442.",
          ifNothing: en ? "The campaign stays switched off by Google and its results are lost every day." : "\u041A\u0430\u043C\u043F\u0430\u043D\u0438\u044F\u0442\u0430 \u043E\u0441\u0442\u0430\u0432\u0430 \u0441\u043F\u0440\u044F\u043D\u0430 \u043E\u0442 Google \u0438 \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438\u0442\u0435 \u045D \u0441\u0435 \u0433\u0443\u0431\u044F\u0442 \u0432\u0441\u0435\u043A\u0438 \u0434\u0435\u043D.",
          check: en ? `We look again on ${F2.date(p2.readOn)}: "fixed" means the ad is approved and the campaign is being shown.` : `\u041F\u043E\u0433\u043B\u0435\u0436\u0434\u0430\u043C\u0435 \u043F\u0430\u043A \u043D\u0430 ${F2.date(p2.readOn)}: \u201E\u043E\u043F\u0440\u0430\u0432\u0435\u043D\u043E" \u0437\u043D\u0430\u0447\u0438, \u0447\u0435 \u0440\u0435\u043A\u043B\u0430\u043C\u0430\u0442\u0430 \u0435 \u043E\u0434\u043E\u0431\u0440\u0435\u043D\u0430 \u0438 \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F\u0442\u0430 \u0441\u0435 \u043F\u043E\u043A\u0430\u0437\u0432\u0430.`,
          terms: ["disapproved", "impression", "conversion"],
          refuseReasons: reasons()
        };
      }
      case "budget_overpace": {
        const changed = s("changedOn") !== "" && n("budgetOld") > 0;
        const why = en ? [`"${camp}" now spends about ${F2.money(n("spendNow"))} a day. Before, it spent about ${F2.money(n("spendBefore"))} a day.`] : [`\u201E${camp}" \u0432\u0435\u0447\u0435 \u0445\u0430\u0440\u0447\u0438 \u043E\u043A\u043E\u043B\u043E ${F2.money(n("spendNow"))} \u043D\u0430 \u0434\u0435\u043D. \u041F\u0440\u0435\u0434\u0438 \u0445\u0430\u0440\u0447\u0435\u0448\u0435 \u043E\u043A\u043E\u043B\u043E ${F2.money(n("spendBefore"))} \u043D\u0430 \u0434\u0435\u043D.`];
        if (changed) why.push(en ? `On ${F2.date(s("changedOn"))} its daily budget was changed from ${F2.money(n("budgetOld"))} to ${F2.money(n("budgetNow"))}.` : `\u041D\u0430 ${F2.date(s("changedOn"))} \u0434\u043D\u0435\u0432\u043D\u0438\u044F\u0442 \u045D \u0431\u044E\u0434\u0436\u0435\u0442 \u0435 \u043F\u0440\u043E\u043C\u0435\u043D\u0435\u043D \u043E\u0442 ${F2.money(n("budgetOld"))} \u043D\u0430 ${F2.money(n("budgetNow"))}.`);
        if (n("mayBeEarning") === 1) why.push(en ? "We cannot yet tell whether the extra money brings enough results \u2014 there are too few to judge. Going over the agreed budget is certain either way." : "\u041E\u0449\u0435 \u043D\u0435 \u043C\u043E\u0436\u0435\u043C \u0434\u0430 \u043A\u0430\u0436\u0435\u043C \u0434\u0430\u043B\u0438 \u0434\u043E\u043F\u044A\u043B\u043D\u0438\u0442\u0435\u043B\u043D\u0438\u0442\u0435 \u043F\u0430\u0440\u0438 \u043D\u043E\u0441\u044F\u0442 \u0434\u043E\u0441\u0442\u0430\u0442\u044A\u0447\u043D\u043E \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438 \u2014 \u0442\u0435 \u0441\u0430 \u0442\u0432\u044A\u0440\u0434\u0435 \u043C\u0430\u043B\u043A\u043E \u0437\u0430 \u043F\u0440\u0435\u0446\u0435\u043D\u043A\u0430. \u041F\u0440\u0435\u0432\u0438\u0448\u0430\u0432\u0430\u043D\u0435\u0442\u043E \u043D\u0430 \u0434\u043E\u0433\u043E\u0432\u043E\u0440\u0435\u043D\u0438\u044F \u0431\u044E\u0434\u0436\u0435\u0442 \u0435 \u0441\u0438\u0433\u0443\u0440\u043D\u043E \u0438 \u0432 \u0434\u0432\u0430\u0442\u0430 \u0441\u043B\u0443\u0447\u0430\u044F.");
        return {
          ...base,
          headline: en ? `${client}: this month is heading for ${F2.money(n("projected"))} of spend. The agreed budget is ${F2.money(n("plan"))}.` : `${client}: \u0442\u043E\u0437\u0438 \u043C\u0435\u0441\u0435\u0446 \u0432\u044A\u0440\u0432\u0438 \u043A\u044A\u043C ${F2.money(n("projected"))} \u0440\u0430\u0437\u0445\u043E\u0434. \u0414\u043E\u0433\u043E\u0432\u043E\u0440\u0435\u043D\u0438\u044F\u0442 \u0431\u044E\u0434\u0436\u0435\u0442 \u0435 ${F2.money(n("plan"))}.`,
          worth: p2.value ? base.worth : en ? `About ${F2.money(n("overBy"))} over the agreed budget this month if nothing changes` : `\u041E\u043A\u043E\u043B\u043E ${F2.money(n("overBy"))} \u043D\u0430\u0434 \u0434\u043E\u0433\u043E\u0432\u043E\u0440\u0435\u043D\u0438\u044F \u0431\u044E\u0434\u0436\u0435\u0442 \u0442\u043E\u0437\u0438 \u043C\u0435\u0441\u0435\u0446, \u0430\u043A\u043E \u043D\u0438\u0449\u043E \u043D\u0435 \u0441\u0435 \u043F\u0440\u043E\u043C\u0435\u043D\u0438`,
          why,
          say: en ? `At the current pace we would spend about ${F2.money(n("overBy"))} more than you approved this month, so I am bringing one campaign's daily budget back down. If you would rather keep the higher spend, tell me and we will update the plan.` : `\u0421 \u0442\u0435\u043A\u0443\u0449\u043E\u0442\u043E \u0442\u0435\u043C\u043F\u043E \u0449\u0435 \u043F\u043E\u0445\u0430\u0440\u0447\u0438\u043C \u043E\u043A\u043E\u043B\u043E ${F2.money(n("overBy"))} \u043F\u043E\u0432\u0435\u0447\u0435 \u043E\u0442 \u043E\u0434\u043E\u0431\u0440\u0435\u043D\u043E\u0442\u043E \u0437\u0430 \u043C\u0435\u0441\u0435\u0446\u0430, \u0437\u0430\u0442\u043E\u0432\u0430 \u0432\u0440\u044A\u0449\u0430\u043C \u0434\u043D\u0435\u0432\u043D\u0438\u044F \u0431\u044E\u0434\u0436\u0435\u0442 \u043D\u0430 \u0435\u0434\u043D\u0430 \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F \u043D\u0430\u0434\u043E\u043B\u0443. \u0410\u043A\u043E \u043F\u0440\u0435\u0434\u043F\u043E\u0447\u0438\u0442\u0430\u0442\u0435 \u043F\u043E-\u0432\u0438\u0441\u043E\u043A\u0438\u044F \u0440\u0430\u0437\u0445\u043E\u0434, \u043A\u0430\u0436\u0435\u0442\u0435 \u043C\u0438 \u0438 \u0449\u0435 \u043E\u0431\u043D\u043E\u0432\u0438\u043C \u043F\u043B\u0430\u043D\u0430.`,
          steps: budgetSteps(n("budgetNew")),
          after: en ? `The "Budget" column of "${camp}" shows ${F2.money(n("budgetNew"))}/day. From tomorrow its daily spend falls.` : `\u041A\u043E\u043B\u043E\u043D\u0430\u0442\u0430 \u201EBudget" \u043D\u0430 \u201E${camp}" \u043F\u043E\u043A\u0430\u0437\u0432\u0430 ${F2.money(n("budgetNew"))}/\u0434\u0435\u043D. \u041E\u0442 \u0443\u0442\u0440\u0435 \u0434\u043D\u0435\u0432\u043D\u0438\u044F\u0442 \u045D \u0440\u0430\u0437\u0445\u043E\u0434 \u043D\u0430\u043C\u0430\u043B\u044F\u0432\u0430.`,
          wrong: [...budgetWrong, en ? 'If the client has already agreed to spend more, do not change anything: choose "No \u2014 the client approved the higher budget".' : '\u0410\u043A\u043E \u043A\u043B\u0438\u0435\u043D\u0442\u044A\u0442 \u0432\u0435\u0447\u0435 \u0441\u0435 \u0435 \u0441\u044A\u0433\u043B\u0430\u0441\u0438\u043B \u0434\u0430 \u0445\u0430\u0440\u0447\u0438 \u043F\u043E\u0432\u0435\u0447\u0435, \u043D\u0435 \u043F\u0440\u043E\u043C\u0435\u043D\u044F\u0439 \u043D\u0438\u0449\u043E: \u0438\u0437\u0431\u0435\u0440\u0438 \u201E\u041D\u0435 \u2014 \u043A\u043B\u0438\u0435\u043D\u0442\u044A\u0442 \u043E\u0434\u043E\u0431\u0440\u0438 \u043F\u043E-\u0432\u0438\u0441\u043E\u043A\u0438\u044F \u0431\u044E\u0434\u0436\u0435\u0442".'],
          undo: budgetUndo(n("budgetNow")),
          changes: en ? `"${camp}" may spend at most about ${F2.money(n("budgetNew"))} a day instead of ${F2.money(n("budgetNow"))}.` : `\u201E${camp}" \u0449\u0435 \u043C\u043E\u0436\u0435 \u0434\u0430 \u0445\u0430\u0440\u0447\u0438 \u043D\u0430\u0439-\u043C\u043D\u043E\u0433\u043E \u043E\u043A\u043E\u043B\u043E ${F2.money(n("budgetNew"))} \u043D\u0430 \u0434\u0435\u043D \u0432\u043C\u0435\u0441\u0442\u043E ${F2.money(n("budgetNow"))}.`,
          stays: en ? "The other campaigns, the ads and the bidding are not touched." : "\u041E\u0441\u0442\u0430\u043D\u0430\u043B\u0438\u0442\u0435 \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u0438, \u0440\u0435\u043A\u043B\u0430\u043C\u0438\u0442\u0435 \u0438 \u043D\u0430\u0434\u0434\u0430\u0432\u0430\u043D\u0435\u0442\u043E \u043D\u0435 \u0441\u0435 \u043F\u0438\u043F\u0430\u0442.",
          ifNothing: en ? `The month ends about ${F2.money(n("overBy"))} above what the client approved.` : `\u041C\u0435\u0441\u0435\u0446\u044A\u0442 \u043F\u0440\u0438\u043A\u043B\u044E\u0447\u0432\u0430 \u0441 \u043E\u043A\u043E\u043B\u043E ${F2.money(n("overBy"))} \u043D\u0430\u0434 \u043E\u0434\u043E\u0431\u0440\u0435\u043D\u043E\u0442\u043E \u043E\u0442 \u043A\u043B\u0438\u0435\u043D\u0442\u0430.`,
          check: prePost(p2.readOn),
          terms: ["daily_budget", "media_plan", "late_conversions"],
          refuseReasons: reasons("client_approved_budget")
        };
      }
      case "budget_limited_winner": {
        const cpa = s("goalKind") === "cpa";
        return {
          ...base,
          headline: en ? `${client}: "${camp}" brings ${many} cheaper than the goal, but its daily money runs out and it misses about ${F2.pct(n("lost"))} of suitable searches.` : `${client}: \u201E${camp}" \u043D\u043E\u0441\u0438 ${many} \u043F\u043E-\u0435\u0432\u0442\u0438\u043D\u043E \u043E\u0442 \u0446\u0435\u043B\u0442\u0430, \u043D\u043E \u0434\u043D\u0435\u0432\u043D\u0438\u0442\u0435 \u045D \u043F\u0430\u0440\u0438 \u0441\u0432\u044A\u0440\u0448\u0432\u0430\u0442 \u0438 \u0438\u0437\u043F\u0443\u0441\u043A\u0430 \u043E\u043A\u043E\u043B\u043E ${F2.pct(n("lost"))} \u043E\u0442 \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0438\u0442\u0435 \u0442\u044A\u0440\u0441\u0435\u043D\u0438\u044F.`,
          why: en ? [
            cpa ? `Recently it brought ${F2.int(n("conversions"))} ${many} for ${F2.money(n("cost"))}. That is ${F2.money(n("goalNow"))} each; the goal allows ${F2.money(n("target"))}.` : `Recently it spent ${F2.money(n("cost"))} and brought ${F2.int(n("conversions"))} ${many}: ${F2.money(n("goalNow"))} of sales for every \u20AC1; the goal is ${F2.money(n("target"))}.`,
            cpa ? `Small numbers jump around, so the honest statement is: each ${one} costs between ${F2.money(n("cpaLow"))} and ${F2.money(n("cpaHigh"))}. That whole range is at or under the goal.` : "Even allowing for luck, the return stays above the goal.",
            `On an average day the budget ran out early enough to miss about ${F2.pct(n("lost"))} of the searches the ad could have appeared for.`
          ] : [
            cpa ? `\u041D\u0430\u043F\u043E\u0441\u043B\u0435\u0434\u044A\u043A \u0434\u043E\u043D\u0435\u0441\u0435 ${F2.int(n("conversions"))} ${many} \u0437\u0430 ${F2.money(n("cost"))}. \u0422\u043E\u0432\u0430 \u0435 \u043F\u043E ${F2.money(n("goalNow"))} \u043D\u0430 ${one}; \u0446\u0435\u043B\u0442\u0430 \u043F\u043E\u0437\u0432\u043E\u043B\u044F\u0432\u0430 ${F2.money(n("target"))}.` : `\u041D\u0430\u043F\u043E\u0441\u043B\u0435\u0434\u044A\u043A \u043F\u043E\u0445\u0430\u0440\u0447\u0438 ${F2.money(n("cost"))} \u0438 \u0434\u043E\u043D\u0435\u0441\u0435 ${F2.int(n("conversions"))} ${many}: ${F2.money(n("goalNow"))} \u043F\u0440\u043E\u0434\u0430\u0436\u0431\u0438 \u043D\u0430 \u0432\u0441\u044F\u043A\u043E 1 \u20AC; \u0446\u0435\u043B\u0442\u0430 \u0435 ${F2.money(n("target"))}.`,
            cpa ? `\u041C\u0430\u043B\u043A\u0438\u0442\u0435 \u0447\u0438\u0441\u043B\u0430 \u0441\u043A\u0430\u0447\u0430\u0442, \u0437\u0430\u0442\u043E\u0432\u0430 \u0447\u0435\u0441\u0442\u043D\u043E\u0442\u043E \u0442\u0432\u044A\u0440\u0434\u0435\u043D\u0438\u0435 \u0435: ${W.a} \u0441\u0442\u0440\u0443\u0432\u0430 \u043C\u0435\u0436\u0434\u0443 ${F2.money(n("cpaLow"))} \u0438 ${F2.money(n("cpaHigh"))}. \u0426\u0435\u043B\u0438\u044F\u0442 \u0442\u043E\u0437\u0438 \u0434\u0438\u0430\u043F\u0430\u0437\u043E\u043D \u0435 \u043D\u0430 \u0438\u043B\u0438 \u043F\u043E\u0434 \u0446\u0435\u043B\u0442\u0430.` : "\u0414\u043E\u0440\u0438 \u0441 \u043E\u0442\u0447\u0438\u0442\u0430\u043D\u0435 \u043D\u0430 \u0441\u043B\u0443\u0447\u0430\u0439\u043D\u043E\u0441\u0442\u0442\u0430 \u0432\u044A\u0437\u0432\u0440\u044A\u0449\u0430\u0435\u043C\u043E\u0441\u0442\u0442\u0430 \u043E\u0441\u0442\u0430\u0432\u0430 \u043D\u0430\u0434 \u0446\u0435\u043B\u0442\u0430.",
            `\u0412 \u043E\u0431\u0438\u0447\u0430\u0435\u043D \u0434\u0435\u043D \u0431\u044E\u0434\u0436\u0435\u0442\u044A\u0442 \u0441\u0432\u044A\u0440\u0448\u0432\u0430 \u0434\u043E\u0441\u0442\u0430\u0442\u044A\u0447\u043D\u043E \u0440\u0430\u043D\u043E, \u0437\u0430 \u0434\u0430 \u0441\u0435 \u0438\u0437\u043F\u0443\u0441\u043D\u0430\u0442 \u043E\u043A\u043E\u043B\u043E ${F2.pct(n("lost"))} \u043E\u0442 \u0442\u044A\u0440\u0441\u0435\u043D\u0438\u044F\u0442\u0430, \u043F\u0440\u0438 \u043A\u043E\u0438\u0442\u043E \u0440\u0435\u043A\u043B\u0430\u043C\u0430\u0442\u0430 \u043C\u043E\u0436\u0435\u0448\u0435 \u0434\u0430 \u0441\u0435 \u043F\u043E\u043A\u0430\u0436\u0435.`
          ],
          say: en ? "This campaign gives us the best value in the account and its budget runs out during the day, so we are giving it a little more. The account as a whole stays within the agreed monthly budget." : "\u0422\u0430\u0437\u0438 \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F \u043D\u0438 \u0434\u0430\u0432\u0430 \u043D\u0430\u0439-\u0434\u043E\u0431\u0440\u0430\u0442\u0430 \u0441\u0442\u043E\u0439\u043D\u043E\u0441\u0442 \u0432 \u0430\u043A\u0430\u0443\u043D\u0442\u0430, \u0430 \u0431\u044E\u0434\u0436\u0435\u0442\u044A\u0442 \u045D \u0441\u0432\u044A\u0440\u0448\u0432\u0430 \u043F\u0440\u0435\u0437 \u0434\u0435\u043D\u044F, \u0437\u0430\u0442\u043E\u0432\u0430 \u045D \u0434\u0430\u0432\u0430\u043C\u0435 \u043C\u0430\u043B\u043A\u043E \u043F\u043E\u0432\u0435\u0447\u0435. \u0410\u043A\u0430\u0443\u043D\u0442\u044A\u0442 \u043A\u0430\u0442\u043E \u0446\u044F\u043B\u043E \u043E\u0441\u0442\u0430\u0432\u0430 \u0432 \u0434\u043E\u0433\u043E\u0432\u043E\u0440\u0435\u043D\u0438\u044F \u043C\u0435\u0441\u0435\u0447\u0435\u043D \u0431\u044E\u0434\u0436\u0435\u0442.",
          steps: budgetSteps(n("budgetNew")),
          after: en ? `The "Budget" column of "${camp}" shows ${F2.money(n("budgetNew"))}/day.` : `\u041A\u043E\u043B\u043E\u043D\u0430\u0442\u0430 \u201EBudget" \u043D\u0430 \u201E${camp}" \u043F\u043E\u043A\u0430\u0437\u0432\u0430 ${F2.money(n("budgetNew"))}/\u0434\u0435\u043D.`,
          wrong: budgetWrong,
          undo: budgetUndo(n("budgetNow")),
          changes: en ? `About ${F2.money(n("extraCost"))} more spend a month on this campaign (from ${F2.money(n("budgetNow"))} to ${F2.money(n("budgetNew"))} a day).` : `\u041E\u043A\u043E\u043B\u043E ${F2.money(n("extraCost"))} \u043F\u043E\u0432\u0435\u0447\u0435 \u0440\u0430\u0437\u0445\u043E\u0434 \u043D\u0430 \u043C\u0435\u0441\u0435\u0446 \u0437\u0430 \u0442\u0430\u0437\u0438 \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F (\u043E\u0442 ${F2.money(n("budgetNow"))} \u043D\u0430 ${F2.money(n("budgetNew"))} \u043D\u0430 \u0434\u0435\u043D).`,
          stays: en ? "The other campaigns are not touched and the account stays within the agreed monthly budget." : "\u041E\u0441\u0442\u0430\u043D\u0430\u043B\u0438\u0442\u0435 \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u0438 \u043D\u0435 \u0441\u0435 \u043F\u0438\u043F\u0430\u0442 \u0438 \u0430\u043A\u0430\u0443\u043D\u0442\u044A\u0442 \u043E\u0441\u0442\u0430\u0432\u0430 \u0432 \u0434\u043E\u0433\u043E\u0432\u043E\u0440\u0435\u043D\u0438\u044F \u043C\u0435\u0441\u0435\u0447\u0435\u043D \u0431\u044E\u0434\u0436\u0435\u0442.",
          ifNothing: en ? "The best-value campaign keeps missing searches every afternoon." : "\u041A\u0430\u043C\u043F\u0430\u043D\u0438\u044F\u0442\u0430 \u0441 \u043D\u0430\u0439-\u0434\u043E\u0431\u0440\u0430 \u0441\u0442\u043E\u0439\u043D\u043E\u0441\u0442 \u043F\u0440\u043E\u0434\u044A\u043B\u0436\u0430\u0432\u0430 \u0434\u0430 \u0438\u0437\u043F\u0443\u0441\u043A\u0430 \u0442\u044A\u0440\u0441\u0435\u043D\u0438\u044F \u0432\u0441\u0435\u043A\u0438 \u0441\u043B\u0435\u0434\u043E\u0431\u0435\u0434.",
          check: prePost(p2.readOn),
          terms: ["lost_to_budget", "daily_budget", cpa ? "cpa" : "roas", "range", "late_conversions"],
          refuseReasons: reasons()
        };
      }
      case "wasted_search_term": {
        const term = s("term");
        return {
          ...base,
          headline: en ? `${client}: people who searched "${term}" clicked ${F2.int(n("clicks"))} times and cost ${F2.money(n("cost"))} in ${n("days")} days. None of them ${W.did}.` : `${client}: \u0445\u043E\u0440\u0430, \u0442\u044A\u0440\u0441\u0438\u043B\u0438 \u201E${term}", \u0441\u0430 \u043A\u043B\u0438\u043A\u043D\u0430\u043B\u0438 ${F2.int(n("clicks"))} \u043F\u044A\u0442\u0438 \u0438 \u0441\u0430 \u0441\u0442\u0440\u0443\u0432\u0430\u043B\u0438 ${F2.money(n("cost"))} \u0437\u0430 ${n("days")} \u0434\u043D\u0438. \u041D\u0438\u0442\u043E \u0435\u0434\u0438\u043D \u043D\u0435 ${W.did}.`,
          why: en ? [`Other searches in this campaign turn into ${many} about ${F2.num(n("usualRate"))} times in every 100 clicks. So ${F2.int(n("clicks"))} clicks would normally bring about ${F2.num(n("expected"))}.`, `Even a search that turns into ${many} ${n("weakerPct")}% less often than usual would bring about ${F2.num(n("expectedAtHalf"))}. Getting zero is too unlikely to be bad luck.`] : [`\u0414\u0440\u0443\u0433\u0438\u0442\u0435 \u0442\u044A\u0440\u0441\u0435\u043D\u0438\u044F \u0432 \u0442\u0430\u0437\u0438 \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F \u0441\u0442\u0430\u0432\u0430\u0442 ${many} \u0432 \u043E\u043A\u043E\u043B\u043E ${F2.num(n("usualRate"))} \u043E\u0442 \u0432\u0441\u0435\u043A\u0438 100 \u043A\u043B\u0438\u043A\u0430. \u0417\u043D\u0430\u0447\u0438 ${F2.int(n("clicks"))} \u043A\u043B\u0438\u043A\u0430 \u043E\u0431\u0438\u043A\u043D\u043E\u0432\u0435\u043D\u043E \u0431\u0438\u0445\u0430 \u0434\u043E\u043D\u0435\u0441\u043B\u0438 \u043E\u043A\u043E\u043B\u043E ${F2.num(n("expected"))}.`, `\u0414\u043E\u0440\u0438 \u0442\u044A\u0440\u0441\u0435\u043D\u0435, \u043A\u043E\u0435\u0442\u043E \u0441\u0442\u0430\u0432\u0430 ${many} \u0441 ${n("weakerPct")}% \u043F\u043E-\u0440\u044F\u0434\u043A\u043E \u043E\u0442 \u043E\u0431\u0438\u0447\u0430\u0439\u043D\u043E\u0442\u043E, \u0431\u0438 \u0434\u043E\u043D\u0435\u0441\u043B\u043E \u043E\u043A\u043E\u043B\u043E ${F2.num(n("expectedAtHalf"))}. \u041D\u0443\u043B\u0430 \u0435 \u0442\u0432\u044A\u0440\u0434\u0435 \u043C\u0430\u043B\u043A\u043E \u0432\u0435\u0440\u043E\u044F\u0442\u043D\u043E, \u0437\u0430 \u0434\u0430 \u0435 \u043B\u043E\u0448 \u043A\u044A\u0441\u043C\u0435\u0442.`],
          say: en ? `People who search for "${term}" are not looking for what you sell, so we will stop paying for those clicks.` : `\u0425\u043E\u0440\u0430\u0442\u0430, \u043A\u043E\u0438\u0442\u043E \u0442\u044A\u0440\u0441\u044F\u0442 \u201E${term}", \u043D\u0435 \u0442\u044A\u0440\u0441\u044F\u0442 \u0442\u043E\u0432\u0430, \u043A\u043E\u0435\u0442\u043E \u043F\u0440\u043E\u0434\u0430\u0432\u0430\u0442\u0435, \u0437\u0430\u0442\u043E\u0432\u0430 \u0441\u043F\u0438\u0440\u0430\u043C\u0435 \u0434\u0430 \u043F\u043B\u0430\u0449\u0430\u043C\u0435 \u0437\u0430 \u0442\u0435\u0437\u0438 \u043A\u043B\u0438\u043A\u043E\u0432\u0435.`,
          steps: en ? [
            'First read the search itself. If it IS something the client sells, stop and choose "No \u2014 this search is something the client sells".',
            open1,
            'In the left menu click "Campaigns", then "Audiences, keywords and content", then "Search keywords".',
            'At the top of the page click the tab "Negative search keywords".',
            `Click the blue plus button. Choose "Add negative keywords", then under "Add to" choose "Campaign" and pick "${camp}".`,
            `In the text box type the search with square brackets, exactly like this: [${term}]`,
            'Click "Save".'
          ] : [
            '\u041F\u044A\u0440\u0432\u043E \u043F\u0440\u043E\u0447\u0435\u0442\u0438 \u0441\u0430\u043C\u043E\u0442\u043E \u0442\u044A\u0440\u0441\u0435\u043D\u0435. \u0410\u043A\u043E \u0442\u043E\u0432\u0430 \u0415 \u043D\u0435\u0449\u043E, \u043A\u043E\u0435\u0442\u043E \u043A\u043B\u0438\u0435\u043D\u0442\u044A\u0442 \u043F\u0440\u043E\u0434\u0430\u0432\u0430, \u0441\u043F\u0440\u0438 \u0438 \u0438\u0437\u0431\u0435\u0440\u0438 \u201E\u041D\u0435 \u2014 \u0442\u043E\u0432\u0430 \u0442\u044A\u0440\u0441\u0435\u043D\u0435 \u0435 \u043D\u0435\u0449\u043E, \u043A\u043E\u0435\u0442\u043E \u043A\u043B\u0438\u0435\u043D\u0442\u044A\u0442 \u043F\u0440\u043E\u0434\u0430\u0432\u0430".',
            open1,
            '\u0412 \u043B\u044F\u0432\u043E\u0442\u043E \u043C\u0435\u043D\u044E \u043A\u043B\u0438\u043A\u043D\u0438 \u201ECampaigns", \u043F\u043E\u0441\u043B\u0435 \u201EAudiences, keywords and content", \u043F\u043E\u0441\u043B\u0435 \u201ESearch keywords".',
            '\u0412 \u0433\u043E\u0440\u043D\u0430\u0442\u0430 \u0447\u0430\u0441\u0442 \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430\u0442\u0430 \u043A\u043B\u0438\u043A\u043D\u0438 \u0440\u0430\u0437\u0434\u0435\u043B\u0430 \u201ENegative search keywords".',
            `\u041A\u043B\u0438\u043A\u043D\u0438 \u0441\u0438\u043D\u0438\u044F \u0431\u0443\u0442\u043E\u043D \u0441 \u043F\u043B\u044E\u0441. \u0418\u0437\u0431\u0435\u0440\u0438 \u201EAdd negative keywords", \u043F\u043E\u0441\u043B\u0435 \u043F\u043E\u0434 \u201EAdd to" \u0438\u0437\u0431\u0435\u0440\u0438 \u201ECampaign" \u0438 \u043F\u043E\u0441\u043E\u0447\u0438 \u201E${camp}".`,
            `\u0412 \u0442\u0435\u043A\u0441\u0442\u043E\u0432\u043E\u0442\u043E \u043F\u043E\u043B\u0435 \u043D\u0430\u043F\u0438\u0448\u0438 \u0442\u044A\u0440\u0441\u0435\u043D\u0435\u0442\u043E \u0441 \u043A\u0432\u0430\u0434\u0440\u0430\u0442\u043D\u0438 \u0441\u043A\u043E\u0431\u0438, \u0442\u043E\u0447\u043D\u043E \u0442\u0430\u043A\u0430: [${term}]`,
            '\u041A\u043B\u0438\u043A\u043D\u0438 \u201ESave".'
          ],
          after: en ? `The list shows [${term}] with "Exact match" in the "Match type" column and "${camp}" in the "Added to" column.` : `\u0421\u043F\u0438\u0441\u044A\u043A\u044A\u0442 \u043F\u043E\u043A\u0430\u0437\u0432\u0430 [${term}] \u0441 \u201EExact match" \u0432 \u043A\u043E\u043B\u043E\u043D\u0430\u0442\u0430 \u201EMatch type" \u0438 \u201E${camp}" \u0432 \u043A\u043E\u043B\u043E\u043D\u0430\u0442\u0430 \u201EAdded to".`,
          wrong: en ? ['If the "Match type" column says "Broad match" or "Phrase match", the square brackets were left out and Google will block more searches than intended. Remove the row and add it again with the brackets.'] : ['\u0410\u043A\u043E \u043A\u043E\u043B\u043E\u043D\u0430\u0442\u0430 \u201EMatch type" \u043F\u043E\u043A\u0430\u0437\u0432\u0430 \u201EBroad match" \u0438\u043B\u0438 \u201EPhrase match", \u043A\u0432\u0430\u0434\u0440\u0430\u0442\u043D\u0438\u0442\u0435 \u0441\u043A\u043E\u0431\u0438 \u0441\u0430 \u043F\u0440\u043E\u043F\u0443\u0441\u043D\u0430\u0442\u0438 \u0438 Google \u0449\u0435 \u0441\u043F\u0440\u0435 \u043F\u043E\u0432\u0435\u0447\u0435 \u0442\u044A\u0440\u0441\u0435\u043D\u0438\u044F \u043E\u0442 \u0437\u0430\u043C\u0438\u0441\u043B\u0435\u043D\u043E\u0442\u043E. \u0418\u0437\u0442\u0440\u0438\u0439 \u0440\u0435\u0434\u0430 \u0438 \u0433\u043E \u0434\u043E\u0431\u0430\u0432\u0438 \u043F\u0430\u043A \u0441\u044A\u0441 \u0441\u043A\u043E\u0431\u0438\u0442\u0435.'],
          undo: en ? 'Open the same list, tick the box next to the row and click "Remove".' : '\u041E\u0442\u0432\u043E\u0440\u0438 \u0441\u044A\u0449\u0438\u044F \u0441\u043F\u0438\u0441\u044A\u043A, \u0441\u043B\u043E\u0436\u0438 \u043E\u0442\u043C\u0435\u0442\u043A\u0430 \u0434\u043E \u0440\u0435\u0434\u0430 \u0438 \u043A\u043B\u0438\u043A\u043D\u0438 \u201ERemove".',
          changes: en ? `The ads are no longer shown to people who type exactly "${term}". That saves about ${F2.money(n("costMonth"))} a month.` : `\u0420\u0435\u043A\u043B\u0430\u043C\u0438\u0442\u0435 \u0432\u0435\u0447\u0435 \u043D\u0435 \u0441\u0435 \u043F\u043E\u043A\u0430\u0437\u0432\u0430\u0442 \u043D\u0430 \u0445\u043E\u0440\u0430, \u043A\u043E\u0438\u0442\u043E \u043F\u0438\u0448\u0430\u0442 \u0442\u043E\u0447\u043D\u043E \u201E${term}". \u0422\u043E\u0432\u0430 \u0441\u043F\u0435\u0441\u0442\u044F\u0432\u0430 \u043E\u043A\u043E\u043B\u043E ${F2.money(n("costMonth"))} \u043D\u0430 \u043C\u0435\u0441\u0435\u0446.`,
          stays: en ? "Every other search still shows the ads. Budgets are not touched." : "\u041F\u0440\u0438 \u0432\u0441\u0438\u0447\u043A\u0438 \u043E\u0441\u0442\u0430\u043D\u0430\u043B\u0438 \u0442\u044A\u0440\u0441\u0435\u043D\u0438\u044F \u0440\u0435\u043A\u043B\u0430\u043C\u0438\u0442\u0435 \u0441\u0435 \u043F\u043E\u043A\u0430\u0437\u0432\u0430\u0442 \u043A\u0430\u043A\u0442\u043E \u0434\u043E\u0441\u0435\u0433\u0430. \u0411\u044E\u0434\u0436\u0435\u0442\u0438\u0442\u0435 \u043D\u0435 \u0441\u0435 \u043F\u0438\u043F\u0430\u0442.",
          ifNothing: en ? `We keep paying about ${F2.money(n("costMonth"))} a month for clicks that have never brought a result.` : `\u041F\u0440\u043E\u0434\u044A\u043B\u0436\u0430\u0432\u0430\u043C\u0435 \u0434\u0430 \u043F\u043B\u0430\u0449\u0430\u043C\u0435 \u043E\u043A\u043E\u043B\u043E ${F2.money(n("costMonth"))} \u043D\u0430 \u043C\u0435\u0441\u0435\u0446 \u0437\u0430 \u043A\u043B\u0438\u043A\u043E\u0432\u0435, \u043A\u043E\u0438\u0442\u043E \u043D\u0438\u043A\u043E\u0433\u0430 \u043D\u0435 \u0441\u0430 \u0434\u043E\u043D\u0435\u0441\u043B\u0438 \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442.`,
          check: prePost(p2.readOn),
          terms: ["search_term", "negative_keyword", "conversion", "late_conversions"],
          refuseReasons: reasons("term_is_relevant")
        };
      }
      case "campaign_over_target": {
        const cpa = s("goalKind") === "cpa";
        return {
          ...base,
          headline: en ? `${client}: "${camp}" costs clearly more per ${one} than the goal allows, and has done so for weeks.` : `${client}: \u201E${camp}" \u0441\u0442\u0440\u0443\u0432\u0430 \u044F\u0432\u043D\u043E \u043F\u043E\u0432\u0435\u0447\u0435 \u043D\u0430 ${one}, \u043E\u0442\u043A\u043E\u043B\u043A\u043E\u0442\u043E \u0446\u0435\u043B\u0442\u0430 \u043F\u043E\u0437\u0432\u043E\u043B\u044F\u0432\u0430, \u0438 \u0442\u043E\u0432\u0430 \u043F\u0440\u043E\u0434\u044A\u043B\u0436\u0430\u0432\u0430 \u043E\u0442 \u0441\u0435\u0434\u043C\u0438\u0446\u0438.`,
          why: en ? [
            cpa ? `Over the period it spent ${F2.money(n("cost"))} and brought ${F2.int(n("conversions"))} ${many}: ${F2.money(n("cpa"))} each. The goal allows ${F2.money(n("target"))}.` : `Over the period it spent ${F2.money(n("cost"))} and brought ${F2.int(n("conversions"))} ${many}: ${F2.money(n("roas"))} of sales for every \u20AC1. The goal is ${F2.money(n("target"))}.`,
            `To meet the goal, that much money should have brought about ${F2.num(n("shouldHave"))} ${many}. A gap this large over this long is too unlikely to be bad luck.`
          ] : [
            cpa ? `\u0417\u0430 \u043F\u0435\u0440\u0438\u043E\u0434\u0430 \u043F\u043E\u0445\u0430\u0440\u0447\u0438 ${F2.money(n("cost"))} \u0438 \u0434\u043E\u043D\u0435\u0441\u0435 ${F2.int(n("conversions"))} ${many}: \u043F\u043E ${F2.money(n("cpa"))} \u043D\u0430 ${one}. \u0426\u0435\u043B\u0442\u0430 \u043F\u043E\u0437\u0432\u043E\u043B\u044F\u0432\u0430 ${F2.money(n("target"))}.` : `\u0417\u0430 \u043F\u0435\u0440\u0438\u043E\u0434\u0430 \u043F\u043E\u0445\u0430\u0440\u0447\u0438 ${F2.money(n("cost"))} \u0438 \u0434\u043E\u043D\u0435\u0441\u0435 ${F2.int(n("conversions"))} ${many}: ${F2.money(n("roas"))} \u043F\u0440\u043E\u0434\u0430\u0436\u0431\u0438 \u043D\u0430 \u0432\u0441\u044F\u043A\u043E 1 \u20AC. \u0426\u0435\u043B\u0442\u0430 \u0435 ${F2.money(n("target"))}.`,
            `\u0417\u0430 \u0434\u0430 \u043F\u043E\u043A\u0440\u0438\u0435 \u0446\u0435\u043B\u0442\u0430, \u0441 \u0442\u043E\u043B\u043A\u043E\u0432\u0430 \u043F\u0430\u0440\u0438 \u0442\u0440\u044F\u0431\u0432\u0430\u0448\u0435 \u0434\u0430 \u0434\u043E\u043D\u0435\u0441\u0435 \u043E\u043A\u043E\u043B\u043E ${F2.num(n("shouldHave"))} ${many}. \u0422\u043E\u043B\u043A\u043E\u0432\u0430 \u0433\u043E\u043B\u044F\u043C\u0430 \u0440\u0430\u0437\u043B\u0438\u043A\u0430 \u0437\u0430 \u0442\u043E\u043B\u043A\u043E\u0432\u0430 \u0434\u044A\u043B\u0433\u043E \u0432\u0440\u0435\u043C\u0435 \u0435 \u0442\u0432\u044A\u0440\u0434\u0435 \u043C\u0430\u043B\u043A\u043E \u0432\u0435\u0440\u043E\u044F\u0442\u043D\u043E \u0434\u0430 \u0435 \u043B\u043E\u0448 \u043A\u044A\u0441\u043C\u0435\u0442.`
          ],
          say: en ? "This campaign has been too expensive for long enough that it is not bad luck. We are giving it less money while we work out why." : "\u0422\u0430\u0437\u0438 \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F \u0435 \u0442\u0432\u044A\u0440\u0434\u0435 \u0441\u043A\u044A\u043F\u0430 \u043E\u0442 \u0434\u043E\u0441\u0442\u0430\u0442\u044A\u0447\u043D\u043E \u0434\u044A\u043B\u0433\u043E \u0432\u0440\u0435\u043C\u0435, \u0437\u0430 \u0434\u0430 \u043D\u0435 \u0435 \u043B\u043E\u0448 \u043A\u044A\u0441\u043C\u0435\u0442. \u0414\u0430\u0432\u0430\u043C\u0435 \u045D \u043F\u043E-\u043C\u0430\u043B\u043A\u043E \u043F\u0430\u0440\u0438, \u0434\u043E\u043A\u0430\u0442\u043E \u0440\u0430\u0437\u0431\u0435\u0440\u0435\u043C \u0437\u0430\u0449\u043E.",
          steps: budgetSteps(n("budgetNew")),
          after: en ? `The "Budget" column of "${camp}" shows ${F2.money(n("budgetNew"))}/day. It was spending about ${F2.money(n("spendDay"))} a day, so from tomorrow it spends less.` : `\u041A\u043E\u043B\u043E\u043D\u0430\u0442\u0430 \u201EBudget" \u043D\u0430 \u201E${camp}" \u043F\u043E\u043A\u0430\u0437\u0432\u0430 ${F2.money(n("budgetNew"))}/\u0434\u0435\u043D. \u0414\u043E\u0441\u0435\u0433\u0430 \u0445\u0430\u0440\u0447\u0435\u0448\u0435 \u043E\u043A\u043E\u043B\u043E ${F2.money(n("spendDay"))} \u043D\u0430 \u0434\u0435\u043D, \u0442\u0430\u043A\u0430 \u0447\u0435 \u043E\u0442 \u0443\u0442\u0440\u0435 \u0445\u0430\u0440\u0447\u0438 \u043F\u043E-\u043C\u0430\u043B\u043A\u043E.`,
          wrong: [...budgetWrong, en ? "After a budget change Google's automatic bidding may need about a week to settle. Do not judge this campaign during that week." : "\u0421\u043B\u0435\u0434 \u043F\u0440\u043E\u043C\u044F\u043D\u0430 \u043D\u0430 \u0431\u044E\u0434\u0436\u0435\u0442\u0430 \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u043D\u043E\u0442\u043E \u043D\u0430\u0434\u0434\u0430\u0432\u0430\u043D\u0435 \u043D\u0430 Google \u043C\u043E\u0436\u0435 \u0434\u0430 \u0438\u043C\u0430 \u043D\u0443\u0436\u0434\u0430 \u043E\u0442 \u043E\u043A\u043E\u043B\u043E \u0441\u0435\u0434\u043C\u0438\u0446\u0430, \u0437\u0430 \u0434\u0430 \u0441\u0435 \u0443\u0441\u043F\u043E\u043A\u043E\u0438. \u041D\u0435 \u043E\u0446\u0435\u043D\u044F\u0432\u0430\u0439 \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F\u0442\u0430 \u043F\u0440\u0435\u0437 \u0442\u0430\u0437\u0438 \u0441\u0435\u0434\u043C\u0438\u0446\u0430."],
          undo: budgetUndo(n("budgetNow")),
          changes: en ? `"${camp}" spends about a third less: at most ${F2.money(n("budgetNew"))} a day instead of about ${F2.money(n("spendDay"))}.` : `\u201E${camp}" \u0445\u0430\u0440\u0447\u0438 \u0441 \u043E\u043A\u043E\u043B\u043E \u0435\u0434\u043D\u0430 \u0442\u0440\u0435\u0442\u0430 \u043F\u043E-\u043C\u0430\u043B\u043A\u043E: \u043D\u0430\u0439-\u043C\u043D\u043E\u0433\u043E ${F2.money(n("budgetNew"))} \u043D\u0430 \u0434\u0435\u043D \u0432\u043C\u0435\u0441\u0442\u043E \u043E\u043A\u043E\u043B\u043E ${F2.money(n("spendDay"))}.`,
          stays: en ? "The campaign keeps running. Ads, keywords and the other campaigns are not touched." : "\u041A\u0430\u043C\u043F\u0430\u043D\u0438\u044F\u0442\u0430 \u043F\u0440\u043E\u0434\u044A\u043B\u0436\u0430\u0432\u0430 \u0434\u0430 \u0440\u0430\u0431\u043E\u0442\u0438. \u0420\u0435\u043A\u043B\u0430\u043C\u0438\u0442\u0435, \u043A\u043B\u044E\u0447\u043E\u0432\u0438\u0442\u0435 \u0434\u0443\u043C\u0438 \u0438 \u043E\u0441\u0442\u0430\u043D\u0430\u043B\u0438\u0442\u0435 \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u0438 \u043D\u0435 \u0441\u0435 \u043F\u0438\u043F\u0430\u0442.",
          ifNothing: en ? "It keeps spending at a cost the goal does not allow." : "\u041F\u0440\u043E\u0434\u044A\u043B\u0436\u0430\u0432\u0430 \u0434\u0430 \u0445\u0430\u0440\u0447\u0438 \u043D\u0430 \u0446\u0435\u043D\u0430, \u043A\u043E\u044F\u0442\u043E \u0446\u0435\u043B\u0442\u0430 \u043D\u0435 \u043F\u043E\u0437\u0432\u043E\u043B\u044F\u0432\u0430.",
          check: prePost(p2.readOn),
          terms: [cpa ? "cpa" : "roas", "daily_budget", "learning", "late_conversions"],
          refuseReasons: reasons()
        };
      }
    }
  }
  var METRIC = {
    conversions: { en: "Results counted", bg: "\u041F\u0440\u0435\u0431\u0440\u043E\u0435\u043D\u0438 \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438" },
    clicks: { en: "Clicks", bg: "\u041A\u043B\u0438\u043A\u043E\u0432\u0435" },
    cost: { en: "Money spent", bg: "\u041F\u043E\u0445\u0430\u0440\u0447\u0435\u043D\u0438 \u043F\u0430\u0440\u0438" },
    expected_conversions: { en: "Results we would expect, cautiously", bg: "\u0420\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438, \u043A\u043E\u0438\u0442\u043E \u0431\u0438\u0445\u043C\u0435 \u043E\u0447\u0430\u043A\u0432\u0430\u043B\u0438, \u043F\u0440\u0435\u0434\u043F\u0430\u0437\u043B\u0438\u0432\u043E" },
    site_key_events: { en: "Results counted by the website (Google Analytics)", bg: "\u0420\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438, \u043F\u0440\u0435\u0431\u0440\u043E\u0435\u043D\u0438 \u043E\u0442 \u0441\u0430\u0439\u0442\u0430 (Google Analytics)" },
    conversion_action_status: { en: "Status of the result counter", bg: "\u0421\u0442\u0430\u0442\u0443\u0441 \u043D\u0430 \u0431\u0440\u043E\u044F\u0447\u0430 \u043D\u0430 \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438" },
    ad_approval: { en: "Google's decision on the ad", bg: "\u0420\u0435\u0448\u0435\u043D\u0438\u0435 \u043D\u0430 Google \u0437\u0430 \u0440\u0435\u043A\u043B\u0430\u043C\u0430\u0442\u0430" },
    impressions_per_day: { en: "Times shown per day, now", bg: "\u041F\u043E\u043A\u0430\u0437\u0432\u0430\u043D\u0438\u044F \u043D\u0430 \u0434\u0435\u043D, \u0441\u0435\u0433\u0430" },
    impressions_per_day_usual: { en: "Times shown per day, usually", bg: "\u041F\u043E\u043A\u0430\u0437\u0432\u0430\u043D\u0438\u044F \u043D\u0430 \u0434\u0435\u043D, \u043E\u0431\u0438\u043A\u043D\u043E\u0432\u0435\u043D\u043E" },
    month_projected_spend: { en: "Where this month's spend is heading", bg: "\u041D\u0430\u043A\u044A\u0434\u0435 \u0432\u044A\u0440\u0432\u0438 \u0440\u0430\u0437\u0445\u043E\u0434\u044A\u0442 \u0437\u0430 \u043C\u0435\u0441\u0435\u0446\u0430" },
    month_plan: { en: "Agreed monthly budget", bg: "\u0414\u043E\u0433\u043E\u0432\u043E\u0440\u0435\u043D \u043C\u0435\u0441\u0435\u0447\u0435\u043D \u0431\u044E\u0434\u0436\u0435\u0442" },
    spend_per_day_now: { en: "Spend per day, now", bg: "\u0420\u0430\u0437\u0445\u043E\u0434 \u043D\u0430 \u0434\u0435\u043D, \u0441\u0435\u0433\u0430" },
    spend_per_day_before: { en: "Spend per day, before", bg: "\u0420\u0430\u0437\u0445\u043E\u0434 \u043D\u0430 \u0434\u0435\u043D, \u043F\u0440\u0435\u0434\u0438" },
    lost_to_budget: { en: "Searches missed for lack of budget", bg: "\u0422\u044A\u0440\u0441\u0435\u043D\u0438\u044F, \u0438\u0437\u043F\u0443\u0441\u043D\u0430\u0442\u0438 \u0437\u0430\u0440\u0430\u0434\u0438 \u0431\u044E\u0434\u0436\u0435\u0442\u0430" },
    cost_per_conversion: { en: "Cost per result", bg: "\u0426\u0435\u043D\u0430 \u043D\u0430 \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442" },
    revenue_per_cost: { en: "Sales per \u20AC1 of ads", bg: "\u041F\u0440\u043E\u0434\u0430\u0436\u0431\u0438 \u043D\u0430 1 \u20AC \u0440\u0435\u043A\u043B\u0430\u043C\u0430" },
    term_clicks: { en: "Clicks from this search", bg: "\u041A\u043B\u0438\u043A\u043E\u0432\u0435 \u043E\u0442 \u0442\u043E\u0432\u0430 \u0442\u044A\u0440\u0441\u0435\u043D\u0435" },
    term_cost: { en: "Money spent on this search", bg: "\u041F\u0430\u0440\u0438, \u043F\u043E\u0445\u0430\u0440\u0447\u0435\u043D\u0438 \u0437\u0430 \u0442\u043E\u0432\u0430 \u0442\u044A\u0440\u0441\u0435\u043D\u0435" },
    term_conversions: { en: "Results from this search", bg: "\u0420\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438 \u043E\u0442 \u0442\u043E\u0432\u0430 \u0442\u044A\u0440\u0441\u0435\u043D\u0435" },
    usual_conversion_rate: { en: "Usual share of clicks that become results", bg: "\u041E\u0431\u0438\u0447\u0430\u0435\u043D \u0434\u044F\u043B \u043A\u043B\u0438\u043A\u043E\u0432\u0435, \u043A\u043E\u0438\u0442\u043E \u0441\u0442\u0430\u0432\u0430\u0442 \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438" },
    conversions_needed_at_goal: { en: "Results needed to meet the goal", bg: "\u0420\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438, \u043D\u0443\u0436\u043D\u0438 \u0437\u0430 \u043F\u043E\u043A\u0440\u0438\u0432\u0430\u043D\u0435 \u043D\u0430 \u0446\u0435\u043B\u0442\u0430" }
  };
  function evidenceRow(t2, lang) {
    const F2 = formatters(lang);
    const value = typeof t2.value === "string" ? t2.value : t2.unit === "eur" ? F2.money(t2.value) : t2.unit === "share" ? `${F2.num(t2.value * 100)}%` : F2.num(t2.value);
    return { metric: METRIC[t2.metric] ? pick(METRIC[t2.metric], lang) : t2.metric, value, period: t2.from === t2.to ? F2.date(t2.from) : `${F2.dateShort(t2.from)} \u2013 ${F2.dateShort(t2.to)}`, how: t2.formula, from: t2.query };
  }
  var KIND = {
    tracking_stopped: { en: "Results stopped being counted", bg: "\u0420\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438\u0442\u0435 \u0441\u043F\u0440\u044F\u0445\u0430 \u0434\u0430 \u0441\u0435 \u0431\u0440\u043E\u044F\u0442" },
    ads_disapproved: { en: "Ad rejected by Google", bg: "\u0420\u0435\u043A\u043B\u0430\u043C\u0430, \u043E\u0442\u0445\u0432\u044A\u0440\u043B\u0435\u043D\u0430 \u043E\u0442 Google" },
    budget_overpace: { en: "Spending above the agreed budget", bg: "\u0420\u0430\u0437\u0445\u043E\u0434 \u043D\u0430\u0434 \u0434\u043E\u0433\u043E\u0432\u043E\u0440\u0435\u043D\u0438\u044F \u0431\u044E\u0434\u0436\u0435\u0442" },
    budget_limited_winner: { en: "Good campaign short of budget", bg: "\u0414\u043E\u0431\u0440\u0430 \u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F \u0441 \u043D\u0435\u0434\u043E\u0441\u0442\u0430\u0442\u044A\u0447\u0435\u043D \u0431\u044E\u0434\u0436\u0435\u0442" },
    wasted_search_term: { en: "Search that costs money and brings nothing", bg: "\u0422\u044A\u0440\u0441\u0435\u043D\u0435, \u043A\u043E\u0435\u0442\u043E \u0441\u0442\u0440\u0443\u0432\u0430 \u043F\u0430\u0440\u0438 \u0438 \u043D\u0435 \u043D\u043E\u0441\u0438 \u043D\u0438\u0449\u043E" },
    campaign_over_target: { en: "Campaign more expensive than the goal", bg: "\u041A\u0430\u043C\u043F\u0430\u043D\u0438\u044F, \u043F\u043E-\u0441\u043A\u044A\u043F\u0430 \u043E\u0442 \u0446\u0435\u043B\u0442\u0430" },
    goal: { en: "Goal", bg: "\u0426\u0435\u043B" },
    source: { en: "Data", bg: "\u0414\u0430\u043D\u043D\u0438" }
  };
  function kindName(kind, lang) {
    return KIND[kind] ? pick(KIND[kind], lang) : kind;
  }
  function refusalText(r, names, lang) {
    const en = lang === "en", F2 = formatters(lang), camp = r.campaignId ? `"${names[r.campaignId] ?? r.campaignId}"` : "", f = r.facts;
    const what = kindName(r.check, lang);
    switch (r.reasonKey) {
      case "within_noise":
        return en ? `${what}${camp ? " \u2014 " + camp : ""}: the numbers point that way, but the difference could still be chance. More days of data will settle it; nothing to do now.` : `${what}${camp ? " \u2014 " + camp : ""}: \u0447\u0438\u0441\u043B\u0430\u0442\u0430 \u0441\u043E\u0447\u0430\u0442 \u043D\u0430\u0442\u0430\u043C, \u043D\u043E \u0440\u0430\u0437\u043B\u0438\u043A\u0430\u0442\u0430 \u043E\u0449\u0435 \u043C\u043E\u0436\u0435 \u0434\u0430 \u0435 \u0441\u043B\u0443\u0447\u0430\u0439\u043D\u0430. \u041E\u0449\u0435 \u0434\u043D\u0438 \u0434\u0430\u043D\u043D\u0438 \u0449\u0435 \u0433\u043E \u0440\u0435\u0448\u0430\u0442; \u0441\u0435\u0433\u0430 \u043D\u044F\u043C\u0430 \u043A\u0430\u043A\u0432\u043E \u0434\u0430 \u0441\u0435 \u043F\u0440\u0430\u0432\u0438.`;
      case "too_few_conversions":
        return en ? `${what} \u2014 ${camp}: only ${F2.int(Number(f.conversions))} results so far; at least ${F2.int(Number(f.need))} are needed before a fair comparison with the goal.` : `${what} \u2014 ${camp}: \u0437\u0430\u0441\u0435\u0433\u0430 \u0441\u0430\u043C\u043E ${F2.int(Number(f.conversions))} \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0430; \u043D\u0443\u0436\u043D\u0438 \u0441\u0430 \u043F\u043E\u043D\u0435 ${F2.int(Number(f.need))} \u0437\u0430 \u0447\u0435\u0441\u0442\u043D\u043E \u0441\u0440\u0430\u0432\u043D\u0435\u043D\u0438\u0435 \u0441 \u0446\u0435\u043B\u0442\u0430.`;
      case "learning":
        return en ? `${what} \u2014 ${camp}: Google's automatic bidding is still settling after a change. Results in this period are not a fair picture, so we wait.` : `${what} \u2014 ${camp}: \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u043D\u043E\u0442\u043E \u043D\u0430\u0434\u0434\u0430\u0432\u0430\u043D\u0435 \u043D\u0430 Google \u043E\u0449\u0435 \u0441\u0435 \u0443\u0441\u043F\u043E\u043A\u043E\u044F\u0432\u0430 \u0441\u043B\u0435\u0434 \u043F\u0440\u043E\u043C\u044F\u043D\u0430. \u0420\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438\u0442\u0435 \u0432 \u0442\u043E\u0437\u0438 \u043F\u0435\u0440\u0438\u043E\u0434 \u043D\u0435 \u0441\u0430 \u0447\u0435\u0441\u0442\u043D\u0430 \u043A\u0430\u0440\u0442\u0438\u043D\u0430, \u0437\u0430\u0442\u043E\u0432\u0430 \u0447\u0430\u043A\u0430\u043C\u0435.`;
      case "would_exceed_plan":
        return en ? `${what} \u2014 ${camp}: more budget would help, but it would take the month above the agreed ${F2.money(Number(f.plan))}. Ask the client for budget first.` : `${what} \u2014 ${camp}: \u043F\u043E\u0432\u0435\u0447\u0435 \u0431\u044E\u0434\u0436\u0435\u0442 \u0431\u0438 \u043F\u043E\u043C\u043E\u0433\u043D\u0430\u043B, \u043D\u043E \u043C\u0435\u0441\u0435\u0446\u044A\u0442 \u0431\u0438 \u043D\u0430\u0434\u0445\u0432\u044A\u0440\u043B\u0438\u043B \u0434\u043E\u0433\u043E\u0432\u043E\u0440\u0435\u043D\u0438\u0442\u0435 ${F2.money(Number(f.plan))}. \u041F\u044A\u0440\u0432\u043E \u043F\u043E\u0438\u0441\u043A\u0430\u0439 \u0431\u044E\u0434\u0436\u0435\u0442 \u043E\u0442 \u043A\u043B\u0438\u0435\u043D\u0442\u0430.`;
      case "tracking_broken":
        return en ? `${what}${camp ? " \u2014 " + camp : ""}: not judged while results are not being counted. Fix the counting first.` : `${what}${camp ? " \u2014 " + camp : ""}: \u043D\u0435 \u0441\u0435 \u043E\u0446\u0435\u043D\u044F\u0432\u0430, \u0434\u043E\u043A\u0430\u0442\u043E \u0440\u0435\u0437\u0443\u043B\u0442\u0430\u0442\u0438\u0442\u0435 \u043D\u0435 \u0441\u0435 \u0431\u0440\u043E\u044F\u0442. \u041F\u044A\u0440\u0432\u043E \u043E\u043F\u0440\u0430\u0432\u0438 \u0431\u0440\u043E\u0435\u043D\u0435\u0442\u043E.`;
      case "source_failed":
        return en ? `Data could not be read this morning (${String(f.source)}). Nothing is proposed until it can.` : `\u0414\u0430\u043D\u043D\u0438\u0442\u0435 \u043D\u0435 \u043C\u043E\u0436\u0430\u0445\u0430 \u0434\u0430 \u0441\u0435 \u043F\u0440\u043E\u0447\u0435\u0442\u0430\u0442 \u0442\u0430\u0437\u0438 \u0441\u0443\u0442\u0440\u0438\u043D (${String(f.source)}). \u041D\u044F\u043C\u0430 \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u044F, \u0434\u043E\u043A\u0430\u0442\u043E \u0442\u043E\u0432\u0430 \u043D\u0435 \u0441\u0435 \u043E\u043F\u0440\u0430\u0432\u0438.`;
      case "value_too_small":
        return en ? `${what}${camp ? " \u2014 " + camp : ""}: real, but worth only about ${F2.money(Number(f.value))} a month \u2014 below the ${F2.money(Number(f.min))} that earns a place on your desk.` : `${what}${camp ? " \u2014 " + camp : ""}: \u0440\u0435\u0430\u043B\u043D\u043E \u0435, \u043D\u043E \u0441\u0442\u0440\u0443\u0432\u0430 \u0441\u0430\u043C\u043E \u043E\u043A\u043E\u043B\u043E ${F2.money(Number(f.value))} \u043D\u0430 \u043C\u0435\u0441\u0435\u0446 \u2014 \u043F\u043E\u0434 ${F2.money(Number(f.min))}, \u043A\u043E\u0438\u0442\u043E \u0437\u0430\u0441\u043B\u0443\u0436\u0430\u0432\u0430\u0442 \u043C\u044F\u0441\u0442\u043E \u043D\u0430 \u0431\u044E\u0440\u043E\u0442\u043E \u0442\u0438.`;
      case "no_goal":
        return en ? "No goal is set for this client, so nothing can be ranked. Add a goal." : "\u0417\u0430 \u0442\u043E\u0437\u0438 \u043A\u043B\u0438\u0435\u043D\u0442 \u043D\u044F\u043C\u0430 \u0437\u0430\u0434\u0430\u0434\u0435\u043D\u0430 \u0446\u0435\u043B, \u0437\u0430\u0442\u043E\u0432\u0430 \u043D\u0438\u0449\u043E \u043D\u0435 \u043C\u043E\u0436\u0435 \u0434\u0430 \u0441\u0435 \u043F\u043E\u0434\u0440\u0435\u0434\u0438. \u0414\u043E\u0431\u0430\u0432\u0438 \u0446\u0435\u043B.";
      case "over_plan_but_efficient":
        return en ? `Spending is above the plan, but within normal week-to-week variation.` : `\u0420\u0430\u0437\u0445\u043E\u0434\u044A\u0442 \u0435 \u043D\u0430\u0434 \u043F\u043B\u0430\u043D\u0430, \u043D\u043E \u0432 \u0440\u0430\u043C\u043A\u0438\u0442\u0435 \u043D\u0430 \u043E\u0431\u0438\u0447\u0430\u0439\u043D\u0438\u0442\u0435 \u043A\u043E\u043B\u0435\u0431\u0430\u043D\u0438\u044F \u043C\u0435\u0436\u0434\u0443 \u0441\u0435\u0434\u043C\u0438\u0446\u0438\u0442\u0435.`;
    }
  }
  function outcomeText(o, lang, vertical) {
    const en = lang === "en", F2 = formatters(lang), many = resultWords(vertical, lang).many;
    if (o.kind === "restored") return { verdict: en ? "Fixed" : "\u041E\u043F\u0440\u0430\u0432\u0435\u043D\u043E", lines: [en ? "Counting and showing are back to normal." : "\u0411\u0440\u043E\u0435\u043D\u0435\u0442\u043E \u0438 \u043F\u043E\u043A\u0430\u0437\u0432\u0430\u043D\u0435\u0442\u043E \u043E\u0442\u043D\u043E\u0432\u043E \u0441\u0430 \u043D\u043E\u0440\u043C\u0430\u043B\u043D\u0438."] };
    if (o.kind === "not_restored") return { verdict: en ? "Not fixed yet" : "\u041E\u0449\u0435 \u043D\u0435 \u0435 \u043E\u043F\u0440\u0430\u0432\u0435\u043D\u043E", lines: [en ? 'The change was made, but the problem is still there. Open the recipe again and check the "If something looks different" part.' : '\u041F\u0440\u043E\u043C\u044F\u043D\u0430\u0442\u0430 \u0435 \u043D\u0430\u043F\u0440\u0430\u0432\u0435\u043D\u0430, \u043D\u043E \u043F\u0440\u043E\u0431\u043B\u0435\u043C\u044A\u0442 \u043E\u0449\u0435 \u0435 \u043D\u0430\u043B\u0438\u0446\u0435. \u041E\u0442\u0432\u043E\u0440\u0438 \u043F\u0430\u043A \u0440\u0435\u0446\u0435\u043F\u0442\u0430\u0442\u0430 \u0438 \u0432\u0438\u0436 \u0447\u0430\u0441\u0442\u0442\u0430 \u201E\u0410\u043A\u043E \u043D\u0435\u0449\u043E \u0438\u0437\u0433\u043B\u0435\u0436\u0434\u0430 \u0440\u0430\u0437\u043B\u0438\u0447\u043D\u043E".'] };
    const verdict = o.verdict === "confirmed" ? en ? "Worked" : "\u041F\u0440\u043E\u0440\u0430\u0431\u043E\u0442\u0438" : o.verdict === "contradicted" ? en ? "Did not work" : "\u041D\u0435 \u043F\u0440\u043E\u0440\u0430\u0431\u043E\u0442\u0438" : en ? "Cannot tell yet" : "\u041E\u0449\u0435 \u043D\u0435 \u0441\u0435 \u0437\u043D\u0430\u0435";
    const sign = (x) => (x > 0 ? "+" : "") + F2.money(x), signN = (x) => (x > 0 ? "+" : "") + F2.num(x);
    const lines = [
      en ? `Spend per month: ${sign(o.cost[1])} (between ${sign(o.cost[0])} and ${sign(o.cost[2])}).` : `\u0420\u0430\u0437\u0445\u043E\u0434 \u043D\u0430 \u043C\u0435\u0441\u0435\u0446: ${sign(o.cost[1])} (\u043C\u0435\u0436\u0434\u0443 ${sign(o.cost[0])} \u0438 ${sign(o.cost[2])}).`,
      en ? `${many[0].toUpperCase() + many.slice(1)} per month: ${signN(o.conversions[1])} (between ${signN(o.conversions[0])} and ${signN(o.conversions[2])}).` : `${many[0].toUpperCase() + many.slice(1)} \u043D\u0430 \u043C\u0435\u0441\u0435\u0446: ${signN(o.conversions[1])} (\u043C\u0435\u0436\u0434\u0443 ${signN(o.conversions[0])} \u0438 ${signN(o.conversions[2])}).`,
      en ? `Together, in money: ${sign(o.mid)} a month (between ${sign(o.low)} and ${sign(o.high)}).` : `\u041E\u0431\u0449\u043E, \u0432 \u043F\u0430\u0440\u0438: ${sign(o.mid)} \u043D\u0430 \u043C\u0435\u0441\u0435\u0446 (\u043C\u0435\u0436\u0434\u0443 ${sign(o.low)} \u0438 ${sign(o.high)}).`,
      o.verdict === "inconclusive" ? en ? "The range includes zero, so two weeks are not enough to be sure. This is normal for small accounts." : "\u0414\u0438\u0430\u043F\u0430\u0437\u043E\u043D\u044A\u0442 \u0432\u043A\u043B\u044E\u0447\u0432\u0430 \u043D\u0443\u043B\u0430\u0442\u0430, \u0437\u0430\u0442\u043E\u0432\u0430 \u0434\u0432\u0435 \u0441\u0435\u0434\u043C\u0438\u0446\u0438 \u043D\u0435 \u0441\u0442\u0438\u0433\u0430\u0442, \u0437\u0430 \u0434\u0430 \u0441\u043C\u0435 \u0441\u0438\u0433\u0443\u0440\u043D\u0438. \u0422\u043E\u0432\u0430 \u0435 \u043D\u043E\u0440\u043C\u0430\u043B\u043D\u043E \u0437\u0430 \u043C\u0430\u043B\u043A\u0438 \u0430\u043A\u0430\u0443\u043D\u0442\u0438." : "",
      en ? `Compared ${F2.dateShort(o.postFrom)} \u2013 ${F2.dateShort(o.postTo)} with ${F2.dateShort(o.preFrom)} \u2013 ${F2.dateShort(o.preTo)}.` : `\u0421\u0440\u0430\u0432\u043D\u0435\u043D\u0438 \u0441\u0430 ${F2.dateShort(o.postFrom)} \u2013 ${F2.dateShort(o.postTo)} \u0441 ${F2.dateShort(o.preFrom)} \u2013 ${F2.dateShort(o.preTo)}.`
    ].filter(Boolean);
    return { verdict, lines };
  }

  // src/ui/app.ts
  function h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (typeof v === "function") el.addEventListener(k.replace(/^on/, ""), v);
      else if (v === true) el.setAttribute(k, "");
      else if (v !== false) el.setAttribute(k, v);
    }
    for (const k of kids) if (k) el.append(typeof k === "string" ? document.createTextNode(k) : k);
    return el;
  }
  var LS = "desk.v1";
  var saved = (() => {
    try {
      return JSON.parse(localStorage.getItem(LS) ?? "{}");
    } catch {
      return {};
    }
  })();
  var params = new URLSearchParams(location.search);
  var state = {
    lang: params.get("lang") ?? saved.lang ?? "bg",
    theme: params.get("theme") ?? saved.theme ?? "auto",
    decisions: params.has("fresh") ? {} : saved.decisions ?? {},
    evidence: {}
  };
  function persist() {
    try {
      localStorage.setItem(LS, JSON.stringify({ lang: state.lang, theme: state.theme, decisions: state.decisions }));
    } catch {
    }
  }
  var vm = window.DATA[params.get("data") ?? "main"] ?? window.DATA.main;
  var layout = document.body.dataset.ui ?? "a";
  window.deskLog = [];
  var t = (k, v = {}) => ui(k, state.lang, v);
  var F = () => formatters(state.lang);
  var verticalOf = (clientId) => vm.clients.find((c) => c.clientId === clientId)?.vertical ?? "leadgen";
  var statusOf = (it) => {
    const d = state.decisions[it.id];
    return it.status === "open" && d ? d.type === "approve" ? "approved" : d.type === "refuse" ? "refused" : "deferred" : it.status;
  };
  var openItems = () => vm.today.filter((i) => statusOf(i) === "open");
  var initialId = (vm.today.find((i) => statusOf(i) === "open") ?? vm.today[0])?.id ?? "";
  var currentId = (sel) => vm.today.some((i) => i.id === sel) ? sel : initialId;
  function decide(it, type, reason) {
    if (type === "undo") delete state.decisions[it.id];
    else state.decisions[it.id] = { type, reason, at: vm.asOf };
    window.deskLog.push({ t: Date.now(), action: type, id: it.id });
    persist();
    render();
    announce(type === "undo" ? t("undo") : type === "approve" ? t("status_approved") : type === "refuse" ? t("status_refused") : t("status_deferred"));
  }
  function announce(msg) {
    const live = document.getElementById("live");
    if (live) live.textContent = msg;
  }
  function route() {
    const [, view = "today", ...rest] = location.hash.split("/");
    return { view: view || "today", id: decodeURIComponent(rest.join("/")) };
  }
  function go(view, id = "") {
    location.hash = `#/${view}${id ? "/" + encodeURIComponent(id) : ""}`;
  }
  window.addEventListener("hashchange", () => render());
  function termChip(key) {
    const g = GLOSSARY[key];
    const id = `g-${key}-${Math.random().toString(36).slice(2, 7)}`;
    const tip = h("span", { class: "tip", role: "tooltip", id }, g.meaning[state.lang], g.good ? " " + g.good[state.lang] : "");
    return h("span", { class: "term" }, h("button", { class: "termbtn", type: "button", "aria-describedby": id, onclick: (e) => {
      e.currentTarget.parentElement.classList.toggle("open");
    } }, g.term[state.lang]), tip);
  }
  function rich(text) {
    const frag = document.createDocumentFragment();
    const terms = Object.keys(GLOSSARY).map((k) => ({ k, w: GLOSSARY[k].term[state.lang] })).sort((a, b) => b.w.length - a.w.length);
    let rest = text;
    outer: while (rest.length) {
      let best = null;
      const low = rest.toLowerCase();
      for (const { k, w } of terms) {
        const i = low.indexOf(w.toLowerCase());
        if (i >= 0 && (!best || i < best.i)) best = { i, k, w };
      }
      if (!best) break outer;
      frag.append(rest.slice(0, best.i));
      frag.append(termChip(best.k));
      rest = rest.slice(best.i + best.w.length);
    }
    frag.append(rest);
    return frag;
  }
  var p = (text, cls = "") => h("p", cls ? { class: cls } : {}, rich(text));
  function badge(it) {
    const broken = it.proposal.cls === "broken";
    return h("span", { class: `badge ${broken ? "broken" : "opp"}` }, h("span", { "aria-hidden": "true", class: "glyph" }, broken ? "!" : "+"), t(it.proposal.cls));
  }
  function worthLine(it, c) {
    return h("p", { class: "worth" }, h("strong", {}, c.worth), c.worthRange ? h("span", { class: "muted" }, " \u2014 ", c.worthRange, " ", termChip("range")) : null);
  }
  function statusBanner(it) {
    const st = statusOf(it);
    if (st === "open") return null;
    const d = state.decisions[it.id];
    const reason = d?.reason ? ` \u2014 ${REFUSE_REASONS[d.reason]?.[state.lang] ?? ""}` : "";
    const local = !!d;
    return h(
      "div",
      { class: `banner st-${st}`, role: "status" },
      h("strong", {}, t("status_" + st), reason),
      st === "approved" && local ? h("span", {}, " ", t("approveHelp")) : null,
      local ? h("button", { type: "button", class: "btn ghost", "data-act": "undo", onclick: () => decide(it, "undo") }, t("undo")) : null
    );
  }
  function actions(it, c) {
    if (statusOf(it) !== "open") return null;
    const reasons = h(
      "div",
      { class: "reasons", hidden: true },
      h("p", { class: "label" }, t("refuseTitle")),
      ...c.refuseReasons.map((r, i) => h("button", { type: "button", class: "btn reason", "data-reason": r, onclick: () => decide(it, "refuse", r) }, `${i + 1}. ${REFUSE_REASONS[r][state.lang]}`))
    );
    return h(
      "div",
      { class: "actions" },
      h(
        "div",
        { class: "row" },
        h("button", { type: "button", class: "btn primary", "data-act": "approve", title: t("approveHelp"), onclick: () => decide(it, "approve") }, t("approve")),
        h("button", { type: "button", class: "btn", "data-act": "defer", onclick: () => decide(it, "defer") }, t("defer")),
        h("button", { type: "button", class: "btn", "data-act": "refuse", "aria-expanded": "false", onclick: (e) => {
          reasons.hidden = !reasons.hidden;
          e.currentTarget.setAttribute("aria-expanded", String(!reasons.hidden));
          if (!reasons.hidden) reasons.querySelector("button").focus();
        } }, t("refuse"))
      ),
      h("p", { class: "muted small" }, t("approveHelp")),
      reasons
    );
  }
  function evidence(it) {
    const level = state.evidence[it.id] ?? 0;
    const toggle = h("button", { type: "button", class: "btn ghost", "data-act": "evidence", "aria-expanded": String(level > 0), onclick: () => {
      state.evidence[it.id] = level ? 0 : 1;
      render();
    } }, level ? t("hideEvidence") : t("evidence"));
    if (!level) return h("div", { class: "evidence" }, toggle);
    const rows = it.proposal.evidence.map((e) => evidenceRow(e, state.lang));
    const deep = level > 1;
    const table = h(
      "table",
      { class: "data" },
      h("thead", {}, h("tr", {}, h("th", {}, t("evMetric")), h("th", { class: "num" }, t("evValue")), h("th", {}, t("evPeriod")), deep ? h("th", {}, t("evHow")) : null, deep ? h("th", {}, t("evFrom")) : null)),
      h("tbody", {}, ...rows.map((r) => h("tr", {}, h("td", {}, r.metric), h("td", { class: "num" }, r.value), h("td", {}, r.period), deep ? h("td", { class: "mono" }, r.how) : null, deep ? h("td", { class: "mono" }, r.from) : null)))
    );
    return h(
      "div",
      { class: "evidence" },
      toggle,
      table,
      h("button", { type: "button", class: "btn ghost", onclick: () => {
        state.evidence[it.id] = deep ? 1 : 2;
        render();
      } }, deep ? "\u2212" : "+", " ", t("evHow")),
      h("p", { class: "muted small" }, t("valueAssumption"))
    );
  }
  function section(title, ...body) {
    return h("section", { class: "sec" }, h("h3", {}, title), ...body);
  }
  function fullCard(it, opts = {}) {
    const c = cardText(it, vm.names, verticalOf(it.proposal.clientId), state.lang);
    const st = statusOf(it);
    const outcome = it.outcome ? outcomeText(it.outcome, state.lang, verticalOf(it.proposal.clientId)) : null;
    return h(
      "article",
      { class: `card ${it.proposal.cls}`, "data-id": it.id, "aria-labelledby": `h-${it.id}` },
      h("header", {}, badge(it), h("span", { class: "where" }, c.client, c.where ? " \xB7 " + c.where : "")),
      h(opts.headingLevel ?? "h2", { id: `h-${it.id}`, class: "headline", tabindex: "-1" }, c.headline),
      worthLine(it, c),
      statusBanner(it),
      outcome ? section(t("outcomeTitle"), h("p", {}, h("strong", {}, outcome.verdict)), ...outcome.lines.map((l) => p(l))) : null,
      st === "approved" && !state.decisions[it.id] ? p(t("waitingChange", { d: F().date(it.decidedOn ?? "") })) : null,
      st === "change_seen" ? p(t("measuring", { d: F().date(it.changeDate ?? ""), r: F().date(it.proposal.readOn) })) : null,
      section(t("whyTitle"), h("p", { class: "strength" }, h("span", { class: "chip", title: c.strengthHelp }, c.strength), " ", h("span", { class: "muted small" }, c.strengthHelp)), h("ul", {}, ...c.why.map((w) => h("li", {}, rich(w))))),
      section(t("sayTitle"), h("blockquote", {}, c.say)),
      section(
        t("doTitle"),
        h("p", { class: "muted small" }, c.effort, " \xB7 ", t("menuNote")),
        h("ol", { class: "steps" }, ...c.steps.map((s) => h("li", {}, s))),
        h("h4", {}, t("afterTitle")),
        h("p", {}, c.after),
        h("h4", {}, t("wrongTitle")),
        h("ul", {}, ...c.wrong.map((w) => h("li", {}, rich(w)))),
        h("h4", {}, t("undoTitle")),
        h("p", {}, c.undo)
      ),
      h("div", { class: "three" }, section(t("changesTitle"), p(c.changes)), section(t("staysTitle"), p(c.stays)), section(t("nothingTitle"), p(c.ifNothing))),
      section(t("checkTitle"), p(c.check)),
      actions(it, c),
      evidence(it)
    );
  }
  function miniCard(it, onOpen, selected = false) {
    const c = cardText(it, vm.names, verticalOf(it.proposal.clientId), state.lang), st = statusOf(it);
    return h(
      "button",
      { type: "button", class: `mini ${it.proposal.cls}${selected ? " sel" : ""}${st !== "open" ? " done" : ""}`, "data-id": it.id, "aria-current": selected ? "true" : "false", onclick: onOpen },
      h("span", { class: "minihead" }, badge(it), st !== "open" ? h("span", { class: "chip" }, t("status_" + st)) : null),
      h("span", { class: "minititle" }, c.headline),
      h("span", { class: "muted small" }, c.worth)
    );
  }
  function summary() {
    const open = openItems(), broken = open.filter((i) => i.proposal.cls === "broken").length, s = vm.sinceLast;
    const failed = vm.sources.filter((x) => !x.ok);
    return h(
      "div",
      { class: "summary" },
      h("h1", { tabindex: "-1", id: "top" }, open.length === 0 ? vm.today.length ? t("allDone") : t("quiet", { n: vm.clients.length }) : open.length === 1 ? t("needsYou1") : t("needsYou", { n: open.length })),
      broken ? h("p", { class: "lead" }, t("ofWhichBroken", { n: broken })) : null,
      h("p", { class: "muted" }, F().date(vm.asOf), " \xB7 ", t("sinceLast", { a: s.newToday, b: s.changesSeen, c: s.resultsIn })),
      vm.held.length ? h("p", { class: "muted" }, t("held", { n: vm.held.length, b: vm.budget.limit })) : null,
      ...failed.map((x) => h("p", { class: "banner st-refused", role: "alert" }, t("sourceFail", { c: vm.names[x.clientId] ?? x.clientId, s: x.source })))
    );
  }
  function clientsTable(onOpen, expanded = "") {
    const Fm = F();
    const rows = vm.clients.map((c) => {
      const W = resultWords(c.vertical, state.lang);
      const goal = c.goalKind === "cpa" ? t("goalCpa", { x: state.lang === "bg" ? W.each : W.each, t: Fm.moneyExact(c.goalTarget) }) : t("goalRoas", { t: Fm.moneyExact(c.goalTarget) });
      const now = c.actual === null ? "\u2014" : c.goalKind === "cpa" ? t("nowCpa", { a: Fm.moneyExact(c.actual), x: W.one, l: Fm.moneyExact(c.actualLow ?? 0), h: c.actualHigh === null ? "\u221E" : Fm.moneyExact(c.actualHigh) }) : t("nowRoas", { a: Fm.moneyExact(c.actual), l: Fm.moneyExact(c.actualLow ?? 0), h: Fm.moneyExact(c.actualHigh ?? 0) });
      const open = vm.today.filter((i) => i.proposal.clientId === c.clientId && statusOf(i) === "open").length;
      const over = c.monthPlan > 0 && c.monthProjected > c.monthPlan * 1.15;
      const tr = h(
        "tr",
        { class: expanded === c.clientId ? "sel" : "", "data-client": c.clientId },
        h("th", { scope: "row" }, h("button", { type: "button", class: "link", "aria-expanded": String(expanded === c.clientId), onclick: () => onOpen(c.clientId) }, c.name)),
        h("td", {}, goal, c.goalStatus === "provisional" ? h("span", { class: "chip warn" }, t("provisional")) : null),
        h("td", {}, now),
        h("td", { class: `course c-${c.course}` }, h("span", { class: "chip", title: t(`course_${c.course}_help`) }, h("span", { "aria-hidden": "true", class: "glyph" }, c.course === "on" ? "\u2713" : c.course === "off" ? "\u2715" : c.course === "at_risk" ? "~" : "?"), t("course_" + c.course))),
        h("td", { class: over ? "mark" : "" }, t("projected", { p: Fm.money(c.monthProjected), plan: Fm.money(c.monthPlan) })),
        h("td", { class: `num ${open ? "mark" : ""}` }, String(open)),
        h("td", { class: "num" }, String(c.inProgress))
      );
      return tr;
    });
    return h(
      "table",
      { class: "data clients" },
      h("caption", {}, t("navClients"), " (", String(vm.clients.length), ")"),
      h("thead", {}, h("tr", {}, ...["colClient", "colGoal", "colNow", "colCourse", "colMonth", "colOpen", "colProgress"].map((k) => h("th", { scope: "col" }, k === "colNow" ? rich(t(k)) : t(k))))),
      h("tbody", {}, ...rows)
    );
  }
  function clientDetail(clientId, inline = false) {
    const c = vm.clients.find((x) => x.clientId === clientId);
    if (!c) return h("p", {}, "\u2014");
    const items = vm.today.filter((i) => i.proposal.clientId === clientId);
    const followed = vm.followed.filter((i) => i.proposal.clientId === clientId);
    const refs = vm.refusals.filter((r) => r.clientId === clientId);
    return h(
      "div",
      { class: "clientdetail" },
      inline ? null : h("h1", { tabindex: "-1" }, c.name),
      h("p", { class: "muted" }, t(`course_${c.course}`), " \u2014 ", t(`course_${c.course}_help`)),
      ...items.map((i) => fullCard(i)),
      section(t("whyNothing"), refs.length ? h("ul", {}, ...refs.map((r) => h("li", {}, rich(refusalText(r, vm.names, state.lang))))) : h("p", {}, t("noRefusals"))),
      followed.length ? section(t("navFollowed"), followedTable(followed)) : null
    );
  }
  function followedTable(items) {
    return h(
      "table",
      { class: "data" },
      h("thead", {}, h("tr", {}, h("th", {}, t("colClient")), h("th", {}, t("colItem")), h("th", {}, t("colStatus")), h("th", {}, t("colResult")))),
      h("tbody", {}, ...items.map((i) => {
        const o = i.outcome ? outcomeText(i.outcome, state.lang, verticalOf(i.proposal.clientId)) : null;
        return h(
          "tr",
          { "data-id": i.id },
          h("td", {}, vm.names[i.proposal.clientId] ?? ""),
          h("td", {}, h("a", { href: `#/item/${encodeURIComponent(i.id)}` }, kindName(i.proposal.kind, state.lang)), i.proposal.campaignId ? ` \u2014 ${vm.names[i.proposal.campaignId]}` : "", i.proposal.term ? ` \u2014 "${i.proposal.term}"` : ""),
          h("td", {}, t("status_" + i.status)),
          h("td", { class: o ? `v-${i.outcome.verdict ?? i.outcome.kind}` : "" }, o ? h("strong", {}, o.verdict) : "\u2014", o && i.outcome.kind === "effect" ? ` \xB7 ${o.lines[2]}` : "")
        );
      }))
    );
  }
  function followedView() {
    return h(
      "div",
      {},
      h("h1", { tabindex: "-1" }, t("navFollowed")),
      followedTable(vm.followed),
      h("h2", {}, t("trackTitle")),
      h(
        "table",
        { class: "data" },
        h("thead", {}, h("tr", {}, h("th", {}, t("colItem")), ...["trProposed", "trApproved", "trRefused", "trRestored", "trConfirmed", "trInconclusive", "trContradicted"].map((k) => h("th", { class: "num" }, t(k))))),
        h("tbody", {}, ...vm.trackRecord.map((r) => h("tr", {}, h("th", { scope: "row" }, kindName(r.kind, state.lang)), ...[r.proposed, r.approved, r.refused, r.restored, r.confirmed, r.inconclusive, r.contradicted].map((n) => h("td", { class: "num" }, String(n))))))
      )
    );
  }
  function itemView(id) {
    const it = [...vm.today, ...vm.followed, ...vm.decided].find((i) => i.id === id);
    return h("div", {}, h("p", {}, h("a", { href: "#/today" }, "\u2190 ", t("back"))), it ? fullCard(it, { headingLevel: "h1" }) : h("p", {}, "\u2014"));
  }
  function homeA(sel) {
    const cur = vm.today.find((i) => i.id === currentId(sel));
    return h("div", {}, summary(), vm.today.length ? h(
      "div",
      { class: "split" },
      h("nav", { class: "list", "aria-label": t("navToday") }, ...vm.today.map((i) => miniCard(i, () => go("today", i.id), i === cur))),
      h("div", { class: "pane" }, cur ? fullCard(cur) : null)
    ) : null);
  }
  function homeB(sel) {
    const cur = vm.today.find((x) => x.id === currentId(sel));
    const i = cur ? vm.today.indexOf(cur) : 0;
    if (!cur) return summary();
    return h(
      "div",
      { class: "focus" },
      summary(),
      h(
        "div",
        { class: "stepper" },
        h("button", { type: "button", class: "btn", disabled: i === 0, "data-act": "prev", onclick: () => go("today", vm.today[i - 1].id) }, "\u2190 ", t("prev")),
        h("span", { class: "dots", role: "img", "aria-label": `${i + 1} ${t("of")} ${vm.today.length}` }, ...vm.today.map((x, k) => h("span", { class: `dot ${k === i ? "cur" : ""} ${statusOf(x) !== "open" ? "done" : ""}` }))),
        h("span", {}, `${i + 1} ${t("of")} ${vm.today.length}`),
        h("button", { type: "button", class: "btn", disabled: i === vm.today.length - 1, "data-act": "next", onclick: () => go("today", vm.today[i + 1].id) }, t("next"), " \u2192")
      ),
      fullCard(cur)
    );
  }
  function homeC(sel) {
    const table = clientsTable((id) => go("today", sel === id ? "" : id), sel);
    if (sel) {
      const row = table.querySelector(`tr[data-client="${CSS.escape(sel)}"]`);
      row?.after(h("tr", { class: "expand" }, h("td", { colspan: "7" }, clientDetail(sel, true))));
    }
    const body = table.querySelector("tbody");
    const rows = [...body.querySelectorAll("tr[data-client]")];
    rows.sort((a, b) => Number(b.children[5].textContent) - Number(a.children[5].textContent)).forEach((r) => {
      const ex = r.nextElementSibling?.classList.contains("expand") ? r.nextElementSibling : null;
      body.append(r);
      if (ex) body.append(ex);
    });
    return h("div", {}, summary(), table);
  }
  function homeD(sel) {
    const col = (title, items) => h("section", { class: "col" }, h("h2", {}, title, " (", String(items.length), ")"), ...items.slice(0, 8).map((i) => miniCard(i, () => go("today", i.id), i.id === sel)));
    const cur = [...vm.today, ...vm.followed].find((i) => i.id === sel);
    return h(
      "div",
      {},
      summary(),
      h(
        "div",
        { class: "board" },
        col(t("status_open"), vm.today.filter((i) => statusOf(i) === "open")),
        col(t("status_approved"), [...vm.today.filter((i) => statusOf(i) === "approved"), ...vm.followed.filter((i) => i.status === "approved")]),
        col(t("status_change_seen"), vm.followed.filter((i) => i.status === "change_seen")),
        col(t("status_measured"), vm.followed.filter((i) => i.status === "measured"))
      ),
      cur ? h("div", { class: "drawer", role: "dialog", "aria-modal": "false", "aria-label": t("open") }, h("button", { type: "button", class: "btn ghost", "data-act": "close", onclick: () => go("today") }, "\u2715 ", t("close")), fullCard(cur)) : null
    );
  }
  function homeE() {
    return h(
      "div",
      { class: "page" },
      summary(),
      vm.today.length ? h("nav", { class: "toc", "aria-label": t("navToday") }, h("ol", {}, ...vm.today.map((i) => h("li", {}, h("a", { href: `#/today/${encodeURIComponent(i.id)}` }, cardText(i, vm.names, verticalOf(i.proposal.clientId), state.lang).headline), statusOf(i) !== "open" ? h("span", { class: "chip" }, t("status_" + statusOf(i))) : null)))) : null,
      ...vm.today.map((i) => fullCard(i)),
      h("h2", {}, t("navClients")),
      clientsTable((id) => go("clients", id)),
      h("h2", {}, t("navFollowed")),
      followedTable(vm.followed.slice(0, 10))
    );
  }
  function shell(content) {
    const r = route();
    const tab = (view, key, count) => h("a", { href: `#/${view}`, class: "tab", "aria-current": r.view === view || view === "today" && r.view === "item" ? "page" : "false" }, t(key), count !== void 0 ? ` (${count})` : "");
    return h(
      "div",
      { class: "app" },
      h("a", { href: "#top", class: "skip" }, t("navToday")),
      h(
        "header",
        { class: "bar" },
        h("strong", { class: "brand" }, t("appName")),
        h("nav", { "aria-label": t("appName") }, tab("today", "navToday", openItems().length), layout === "e" ? null : tab("clients", "navClients", vm.clients.length), layout === "e" ? null : tab("followed", "navFollowed", vm.followed.length)),
        h("span", { class: "spacer" }),
        h("button", { type: "button", class: "btn ghost", id: "langbtn", lang: state.lang === "bg" ? "en" : "bg", onclick: () => {
          state.lang = state.lang === "bg" ? "en" : "bg";
          persist();
          render();
        } }, t("lang")),
        h("button", { type: "button", class: "btn ghost", id: "themebtn", onclick: () => {
          state.theme = state.theme === "dark" ? "light" : "dark";
          persist();
          render();
        } }, t("theme"))
      ),
      vm.generatedBy.startsWith("simulator") ? h("p", { class: "synthetic" }, t("syntheticBanner")) : null,
      h("main", { id: "main" }, content),
      h("footer", { class: "muted small" }, t("keys")),
      h("div", { id: "live", class: "sr", "aria-live": "polite" })
    );
  }
  function render() {
    const r = route();
    document.documentElement.lang = state.lang;
    if (state.theme === "auto") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = state.theme;
    document.title = `${t("appName")} \u2014 ${t(r.view === "clients" ? "navClients" : r.view === "followed" ? "navFollowed" : "navToday")}`;
    let content;
    if (r.view === "clients") content = r.id ? h("div", {}, h("p", {}, h("a", { href: "#/clients" }, "\u2190 ", t("navClients"))), clientDetail(r.id)) : h("div", {}, h("h1", { tabindex: "-1" }, t("navClients")), clientsTable((id) => go("clients", id)));
    else if (r.view === "followed") content = followedView();
    else if (r.view === "item") content = itemView(r.id);
    else content = layout === "b" ? homeB(r.id) : layout === "c" ? homeC(r.id) : layout === "d" ? homeD(r.id) : layout === "e" ? homeE() : homeA(r.id);
    const y = window.scrollY, focusId = document.activeElement?.dataset?.act, focusItem = document.activeElement?.closest?.("[data-id]")?.getAttribute("data-id");
    document.getElementById("root").replaceChildren(shell(content));
    window.scrollTo(0, y);
    if (layout === "e" && r.view === "today" && r.id && r.id !== lastAnchor) {
      lastAnchor = r.id;
      document.querySelector(`article[data-id="${CSS.escape(r.id)}"]`)?.scrollIntoView();
    }
    if (focusId && focusItem) document.querySelector(`[data-id="${CSS.escape(focusItem)}"] [data-act="${focusId}"]`)?.focus();
  }
  var lastAnchor = "";
  document.addEventListener("keydown", (e) => {
    const tag = e.target.tagName;
    if (e.metaKey || e.ctrlKey || e.altKey || tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.key === "Escape") {
      document.querySelectorAll(".term.open").forEach((x) => x.classList.remove("open"));
      if (layout === "d" && route().id) go("today");
      return;
    }
    const r = route();
    if (r.view !== "today" && r.view !== "item") {
      if (e.key === "1") go("today");
      if (e.key === "2") go("clients");
      if (e.key === "3") go("followed");
      return;
    }
    const list = vm.today, curId = layout === "c" || layout === "d" ? r.id : currentId(r.id);
    const cur = list.find((i) => i.id === curId) ?? (layout === "c" ? list.find((i) => i.proposal.clientId === r.id && statusOf(i) === "open") : void 0);
    const idx = cur ? list.indexOf(cur) : -1;
    const reasonsOpen = document.querySelector(".reasons:not([hidden])");
    if (reasonsOpen && /^[1-9]$/.test(e.key)) {
      reasonsOpen.querySelectorAll("button")[Number(e.key) - 1]?.click();
      return;
    }
    switch (e.key) {
      case "ArrowDown":
      case "j":
        if (layout !== "c" && idx < list.length - 1) {
          go("today", list[idx + 1].id);
          e.preventDefault();
        }
        break;
      case "ArrowUp":
      case "k":
        if (layout !== "c" && idx > 0) {
          go("today", list[idx - 1].id);
          e.preventDefault();
        }
        break;
      case "a":
        if (cur && statusOf(cur) === "open") decide(cur, "approve");
        break;
      case "l":
        if (cur && statusOf(cur) === "open") decide(cur, "defer");
        break;
      case "n":
        if (cur && statusOf(cur) === "open") document.querySelector(`[data-id="${CSS.escape(cur.id)}"] [data-act="refuse"]`)?.click();
        break;
      case "u":
        if (cur && state.decisions[cur.id]) decide(cur, "undo");
        break;
      case "e":
        if (cur) {
          state.evidence[cur.id] = state.evidence[cur.id] ? 0 : 1;
          render();
        }
        break;
      case "1":
        go("today");
        break;
      case "2":
        go("clients");
        break;
      case "3":
        go("followed");
        break;
    }
  });
  render();
})();
