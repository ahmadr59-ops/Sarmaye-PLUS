'use strict';
const test = require('node:test');
const a = require('node:assert/strict');
const B = require('../book');
const S = require('../score');
const M = require('../messages');
const F = require('../finance');
const { journalStore } = require('../storage');

const now = Date.UTC(2026, 11, 20, 12);
const store = journalStore({}, null, B);
const ev = (id, kind, amount, extra = {}, offset = 0) => ({ id, kind, amount, at: now + offset, ...extra });

test('account metadata, rename, archive, unit investment and accountFor matching', () => {
  const events = [
    ev('a1', 'newAccount', 5000000, { name: 'ملی شخصی', bank: 'meli', card: '6037991122334455', expiry: '06/09', iban: 'IR123456789012345678901234', color: '#0c4a6e' }, 1),
    ev('a2', 'newAccount', 0, { name: 'طلا', role: 'investment', assetCode: 'GOLD18', assetUnits: 2500, horizon: 1 }, 2),
    ev('m1', 'accountMeta', 0, { account: 'a1', name: 'حساب اصلی ملی', archived: false }, 3)
  ];
  const book = store.validate(events, true);
  a.equal(book.state.accounts.a1, 'حساب اصلی ملی');
  a.equal(book.state.accountMeta.a1.card, '6037991122334455');
  a.equal(book.state.accountMeta.a2.assetCode, 'GOLD18');
  a.equal(book.state.accountMeta.a2.assetUnits, 2500);
  a.equal(M.accountFor({ hint: '4455', label: '*بانک ملی*' }, book.state.accounts, {}, book.state.accountMeta), 'a1');
  a.throws(() => store.validate([ev('bad', 'newAccount', 0, { name: 'بد', card: '1234' })], true));
  a.throws(() => store.validate([ev('bad2', 'newAccount', 0, { name: 'بد۲', role: 'investment', assetCode: 'SEKE', assetUnits: 1500 })], true));
});

test('balanceAdjust opening vs operating reconciles cleanly with Score.performance', () => {
  const base = [ev('a1', 'newAccount', 1000000, { name: 'بانک' }, 1)];
  const openingAdj = store.validate([...base, ev('adj1', 'balanceAdjust', 250000.5, { account: 'a1', direction: 'income', reason: 'opening' }, 2)], true);
  const p1 = S.performance(openingAdj.rows);
  a.equal(openingAdj.state.cash.a1, 1250000.5);
  a.equal(p1.income, 0);
  a.equal(p1.delta, 0);
  a.equal(p1.other, 0);

  const opAdj = store.validate([...base, ev('adj2', 'balanceAdjust', 100000, { account: 'a1', direction: 'expense', reason: 'operating' }, 2)], true);
  const p2 = S.performance(opAdj.rows);
  a.equal(opAdj.state.cash.a1, 900000);
  a.equal(p2.expense, 100000);
  a.equal(p2.delta, -100000);
  a.equal(p2.other, 0);
});

test('mergeAccount transfers exact cash balance with zero net-worth drift', () => {
  const events = [
    ev('a1', 'newAccount', 300000.2, { name: 'قدیمی' }, 1),
    ev('a2', 'newAccount', 700000.3, { name: 'جدید' }, 2),
    ev('mg', 'mergeAccount', 300000.2, { account: 'a1', to: 'a2' }, 3)
  ];
  const book = store.validate(events, true);
  a.equal(book.state.cash.a1, 0);
  a.equal(book.state.cash.a2, 1000000.5);
  a.equal(book.state.archivedAccounts.a1, true);
  a.equal(book.state.mergedAccounts.a1, 'a2');
  a.equal(book.summary.net, 1000000.5);
  a.equal(S.performance(book.rows).other, 0);
});

test('budget supports default month=0 fallback, clearing with amount=0, and pace status', () => {
  const curM = 1405 * 12 + 9;
  const events = [
    ev('b0', 'budget', 2000000, { month: 0, category: 'خوراک' }, 1),
    ev('b1', 'budget', 3000000, { month: curM, category: 'خوراک' }, 2),
    ev('b2', 'budget', 0, { month: curM, category: 'خوراک' }, 3)
  ];
  const book = store.validate(events, true);
  a.equal(book.state.defaultBudgets['خوراک'], 2000000);
  a.equal(F.effectiveBudget(book.state, curM, 'خوراک'), null);
  a.equal(F.effectiveBudget(book.state, curM + 1, 'خوراک'), 2000000);
  a.equal(F.budgetPace(1800000, 2000000, curM, { y: 1405, m: 10, d: 15 }).status, 'warn');
  a.equal(F.budgetPace(2100000, 2000000, curM, { y: 1405, m: 10, d: 15 }).status, 'over');
});

test('categoryConfig transitive rename resolution, hashtag extraction and expenseUse', () => {
  const events = [
    ev('a1', 'newAccount', 500000, { name: 'بانک' }, 1),
    ev('e1', 'expense', 150000, { account: 'a1', category: 'غذا', note: 'شام با #دوستان #تهران', expenseUse: 'current' }, 2),
    ev('e2', 'expense', 300000, { account: 'a1', category: 'وسایل', expenseUse: 'durable' }, 3),
    ev('c1', 'categoryConfig', 0, { direction: 'expense', catId: 'cat1', name: 'رستوران', previousName: 'غذا', icon: 'expense', color: '#b91c1c' }, 4),
    ev('c2', 'categoryConfig', 0, { direction: 'expense', catId: 'cat1', name: 'خوراک بیرون', previousName: 'رستوران', icon: 'expense', color: '#b91c1c' }, 5)
  ];
  const book = store.validate(events, true);
  a.equal(F.resolveCategory(book.state, 'expense', 'غذا'), 'خوراک بیرون');
  a.deepEqual(F.extractTags(book.rows[1].note), ['دوستان', 'تهران']);
  a.equal(book.rows[2].expenseUse, 'durable');
});

test('permissive expression calculator and Persian amount-in-words', () => {
  a.equal(F.evalExpr('۱،۲۵۰،۰۰۰ + ۲۵۰٬۰۰۰'), 1500000);
  a.equal(F.evalExpr('1000000.5 - 500000.2'), 500000.3);
  a.equal(F.hasExprOp('۱۰۰ + ۲۰۰'), true);
  a.equal(F.fmtCard('6037991122334455'), '6037-9911-2233-4455');
  a.equal(F.fmtExp('0609'), '06/09');
  a.match(F.amtWords(52300000), /میلیون/);
  a.match(F.amtWords(1000.5), /ریال/);
});

test('recurring bills, skip, satisfaction via linked transaction, and loanMeta schedule editing', () => {
  const curM = 1405 * 12 + 9;
  const start = B.localDay(now);
  const nextMonth = { y: start.m === 12 ? start.y + 1 : start.y, m: start.m === 12 ? 1 : start.m + 1, d: start.d };
  const events = [
    ev('a1', 'newAccount', 5000000, { name: 'بانک' }, 1),
    ev('r1', 'recurring', 500000, { ruleId: 'bill1', name: 'اینترنت', direction: 'expense', day: 5, account: 'a1', category: 'قبوض' }, 2),
    ev('r2', 'recurring', 200000, { ruleId: 'bill2', name: 'آب', direction: 'expense', day: 10, account: 'a1' }, 3),
    ev('sk', 'recurringSkip', 0, { ruleId: 'bill2', month: curM }, 4),
    ev('ex', 'expense', 500000, { account: 'a1', recurringId: 'bill1', recurringMonth: curM }, 5),
    ev('ln', 'loan', 1000000, { name: 'وام مسکن', term: 2, start, principal: 1800000, lender: 'بانک مسکن', contractNo: '1234' }, 6),
    ev('lm', 'loanMeta', 0, { loan: 'ln', name: 'وام مسکن ویرایش‌شده', lender: 'مسکن مرکزی', installments: [{ index: 1, date: nextMonth, amount: 1100000 }] }, 7)
  ];
  const book = store.validate(events, true);
  a.equal(book.state.recurringDone.bill1[curM], 'ex');
  a.equal(book.state.recurringDone.bill2[curM], 'skipped');
  a.equal(book.state.loans.ln.name, 'وام مسکن ویرایش‌شده');
  a.equal(book.state.loanMeta.ln.lender, 'مسکن مرکزی');
  a.equal(book.state.loans.ln.schedule[1].amount, 1100000);
});

test('Messages.extractBalance, smsRule matching, statement JSON parser, liquidity & AI tables', async () => {
  const rawSms = 'بانک ملی\nبرداشت ۱۲٬۳۴۵ ریال\nمانده ۵۰۰٬۰۰۰ ریال';
  const bal = M.extractBalance(rawSms);
  a.deepEqual(bal, { value: 500000, unit: 'ریال', tomans: 50000 });
  const analyzed = await M.analyze({ body: rawSms }, B.localDay);
  a.doesNotMatch(JSON.stringify(analyzed), /مانده/);

  const events = [
    ev('a1', 'newAccount', 10000000, { name: 'بانک' }, 1),
    ev('a2', 'newAccount', 0, { name: 'سکه بهار', role: 'investment', assetCode: 'BAHAR', assetUnits: 1000, horizon: 7 }, 2),
    ev('sr', 'smsRule', 0, { ruleId: 'rule1', keyword: 'اسنپ', direction: 'expense', category: 'رفت‌وآمد' }, 3),
    ev('wp', 'wealthPlan', 0, { monthlyLiving: 3000000, manualQuote: { code: 'BAHAR', price: 250000000, day: '2026-12-20' } }, 4)
  ];
  const book = store.validate(events, true);
  a.equal(F.matchSmsRule(book.state, 'برداشت از اسنپ فود', 'expense').category, 'رفت‌وآمد');

  const d = B.localDay(now);
  const stmt = JSON.stringify({ unit:'toman', rows: [{ date: `${d.y}/${d.m}/${d.d}`, amount: -100000, note: 'تست' }] });
  const parsed = F.parseStatementJSON(stmt, book.rows, 'a1');
  a.equal(parsed.length, 1);
  a.equal(parsed[0].amount, 100000);

  const liq = F.computeLiquidityPlan(book, { BAHAR: 250000000 }, d);
  a.equal(liq.cash, 10000000);
  a.equal(liq.rows[2].convertible, 250000000);
  a.equal(liq.rows[3].livingCost, 3000000);

  const ai = F.buildAiTables(book, 'full', { BAHAR: 250000000 });
  a.ok(ai.Meta && ai.Summary && ai.Monthly && ai.Accounts && ai.Loans && ai.Liquidity && ai.Transactions);
  a.equal(ai.Meta[1][1], 'sarmaye-plus/1');
});
