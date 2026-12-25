'use strict';
const test = require('node:test');
const a = require('node:assert/strict');
const B = require('../book');
const S = require('../score');
const W = require('../wealth');
const M = require('../messages');
const F = require('../finance');
const P = require('../property');
const X = require('../exchange');
const Sh = require('../shared');
const Prot = require('../protection');
const {journalStore} = require('../storage');

const base = Date.UTC(2026, 8, 10, 9, 0, 0);
const ev = (i, kind, amount, extra = {}) => ({
  id: 'qa_' + i,
  kind,
  amount,
  at: base + i * 1000,
  ...extra
});
const scope = r =>
  ['locationConfig','orderMeta','buy','sell','rate','fxStart','fxSpend','fxSwap','relocate','fxCount','order','settle','deliver'].includes(r.kind)
    ? 'exchange'
    : ['newPlace','placeMeta','lease','leaseMeta','renewal','rent','rentTarget','deposit','refund','repair','mark','cheque','chequeMeta','payPartner','closeLease','tenantRecord','propertyConfig'].includes(r.kind)
      ? 'property'
      : 'finance';

test('cold start with completely empty storage yields zeroed clean state', () => {
  const empty = B.read([], true);
  a.equal(empty.rows.length, 0);
  a.equal(empty.summary.net, 0);
  a.equal(empty.summary.cash, 0);
  a.equal(empty.summary.foreign, 0);
  a.equal(empty.summary.property, 0);
  a.equal(empty.summary.deposits, 0);
  a.equal(empty.summary.principal, 0);
  a.equal(S.performance(empty.rows).other, 0);
  const w = W.build(empty, true, scope);
  const d = B.dayNumber(base);
  a.equal(W.summarize(w.range(d, d, 'home', 'irt')), null);
  a.equal(Sh.buildCsv(empty, 'unified').startsWith('\uFEFF'), true);
});

test('multi-trillion Tomans & decimal Rial precision stay exact with zero floating-point drift', () => {
  // 900 billion Toman = 9e12 Rials (well inside Number.MAX_SAFE_INTEGER = 9.007e15)
  const big = 900000000000;
  const events = [
    ev(1, 'newAccount', big, {id: 'acc_big', name: 'خزانه اصلی'}),
    ev(2, 'newAccount', 0.1, {id: 'acc_rial', name: 'حساب ریالی'}),
    ev(3, 'expense', 0.1, {account: 'acc_rial', category: 'تست'}),
    ev(4, 'expense', 0.1, {account: 'acc_big', category: 'تست'}),
    ev(5, 'income', 0.2, {account: 'acc_big', category: 'درآمد'})
  ];
  const book = B.read(events, true);
  a.equal(book.state.cash.acc_rial, 0);
  a.equal(book.state.cash.acc_big, big + 0.1);
  a.equal(book.summary.cash, big + 0.1);
  a.equal(book.summary.net, big + 0.1);
  a.equal(S.performance(book.rows).other, 0);
  // Classic 0.1 + 0.2 === 0.3 in Book.cashAdd
  a.equal(B.cashAdd(0.1, 0.2), 0.3);
  a.equal(B.cashAdd(big, 0.1), big + 0.1);
});

test('adversarial numeric guards reject negative, NaN, Infinity, sub-Rial, and unsafe integers', () => {
  const acc = ev(1, 'newAccount', 1000000, {id: 'a1', name: 'بانک'});
  for (const bad of [-1, -100.5, NaN, Infinity, -Infinity, 0.01, 0.15, 1e16, '100', null, undefined]) {
    a.throws(() => B.read([acc, ev(2, 'expense', bad, {account: 'a1', category: 'بد'})], true),
      `Expected reject for expense amount: ${String(bad)}`);
  }
  // Zero expense rejected on blank ledger
  a.throws(() => B.read([acc, ev(2, 'expense', 0, {account: 'a1', category: 'صفر'})], true));
  // Zero rent is valid ONLY for رهن کامل with positive deposit
  const place = ev(2, 'newPlace', 500000000, {id: 'p1', name: 'واحد رهن', type: 'flat'});
  const now = B.localDay(base);
  a.throws(() => B.read([acc, place, ev(3, 'lease', 0, {property: 'p1', tenant: 'ت', deposit: 0, start: now, term: 12})], true));
  const rahn = B.read([acc, place, ev(3, 'lease', 0, {property: 'p1', tenant: 'ت', deposit: 200000000, start: now, term: 12})], true);
  a.equal(rahn.state.leases.p1.monthly, 0);
  a.equal(rahn.state.leases.p1.deposit, 200000000);
});

test('Persian, Arabic, and Latin digits parse identically in expressions, calculator & SMS', () => {
  const rFa = F.evalExpr('۱۲۳٬۴۵۶٫۵ + ۱۰٬۰۰۰');
  const rAr = F.evalExpr('١٢٣٤٥٦.٥ + ١٠٠٠٠');
  const rEn = F.evalExpr('123456.5 + 10000');
  a.equal(rFa, 133456.5);
  a.equal(rAr, 133456.5);
  a.equal(rEn, 133456.5);

  // SMS amount extraction with Persian/Arabic/Latin digits
  const pFa = M.extract('برداشت ۵۰٬۰۰۰ تومان');
  const pAr = M.extract('برداشت ٥٠,٠٠٠ تومان');
  const pEn = M.extract('برداشت 50,000 تومان');
  a.equal(pFa.value, 50000);
  a.equal(pAr.value, 50000);
  a.equal(pEn.value, 50000);
});

test('long strings, XSS characters, special Unicode & CSV formula injection stay safe', () => {
  const longNote = 'یادداشت بسیار طولانی فارسی '.repeat(8).trim().slice(0, 200);
  const xss = '<script>alert("xss")</script> & "\'';
  const formulas = ['=CMD|"/C calc"!A0', '+SUM(1,2)', '-100+200', '@IMPORT("http://x")'];
  const events = [
    ev(1, 'newAccount', 10000000, {id: 'a1', name: xss.slice(0, 48)}),
    ev(2, 'expense', 1000, {account: 'a1', category: 'خوراک', note: longNote}),
    ...formulas.map((f, i) => ev(3 + i, 'expense', 1000, {account: 'a1', category: 'فرمول', note: f}))
  ];
  const book = B.read(events, true);
  const csv = Sh.buildCsv(book, 'unified');
  a.ok(csv.startsWith('\uFEFF'));
  // Ensure formula-injection strings are prefixed with LRM \u200e (and quotes CSV-escaped)
  for (const f of formulas) {
    a.ok(csv.includes('\u200e' + f.replace(/"/g, '""')), 'Formula injection not neutralized for: ' + f);
  }
  // Ensure raw formula-injection note never starts a CSV cell unprefixed
  a.equal(/(?:^|,)"[=+@]/.test(csv), false);
});

test('double-submit duplicate IDs and out-of-order timestamps are strictly rejected', () => {
  const e1 = ev(1, 'newAccount', 1000000, {id: 'dup1', name: 'بانک'});
  const e1Dup = ev(2, 'income', 50000, {id: 'dup1', account: 'dup1', category: 'د'});
  a.throws(() => B.read([e1, e1Dup], true));

  const e2 = ev(10, 'income', 50000, {id: 'seq1', account: 'dup1', category: 'د'});
  const e3Early = {...ev(11, 'expense', 10000, {id: 'seq2', account: 'dup1', category: 'ه'}), at: base + 5000};
  a.throws(() => B.read([e1, e2, e3Early], true));
});

test('combined 3-module CRUD & reversal stress ledger maintains zero other drift', () => {
  const d = B.dayNumber(base);
  const start = B.localDay(base);
  const events = [
    ev(1, 'newAccount', 200000000, {id: 'bank1', name: 'ملت', bank: 'mellat'}),
    ev(2, 'newAccount', 50000000, {id: 'bank2', name: 'سامان', bank: 'saman'}),
    ev(3, 'categoryConfig', 0, {direction: 'expense', catId: 'cat_food', name: 'خوراک و خرید'}),
    ev(4, 'expense', 2500000.5, {account: 'bank1', category: 'خوراک و خرید', note: '#خانواده'}),
    ev(5, 'income', 10000000, {account: 'bank1', category: 'حقوق'}),
    ev(6, 'transfer', 15000000, {account: 'bank1', to: 'bank2', fee: 1000}),
    ev(7, 'budget', 5000000, {month: start.y * 12 + start.m - 1, category: 'خوراک و خرید'}),
    ev(8, 'locationConfig', 0, {op: 'add', locId: 'safe', name: 'گاوصندوق'}),
    ev(9, 'buy', 100000, {currency: 'USD', quantity: 50000, account: 'bank1', loc: 'safe', fee: 50000, party: 'صرافی الف'}),
    ev(10, 'sell', 110000, {currency: 'USD', quantity: 20000, account: 'bank2', loc: 'safe', mkt: 109000}),
    ev(11, 'order', 105000, {id: 'ord1', currency: 'USD', side: 'buy', quantity: 10000, loc: 'safe', fee: 20000, feeInSettlement: false}),
    ev(12, 'settle', 10500000, {order: 'ord1', currency: 'USD', account: 'bank1', paidBefore: 0}),
    ev(13, 'deliver', 10500000, {order: 'ord1', currency: 'USD', account: 'bank1'}),
    ev(14, 'fxSpend', 5000, {currency: 'USD', quantity: 5000, loc: 'safe', category: 'سفر', note: 'هتل'}),
    ev(15, 'newPlace', 5000000000, {id: 'p1', name: 'آپارتمان سعادت‌آباد', type: 'flat'}),
    ev(16, 'placeMeta', 0, {property: 'p1', area: 120, builtArea: 120, yearBuilt: 1398}),
    ev(17, 'lease', 20000000, {id: 'l1', property: 'p1', tenant: 'علی رضایی', deposit: 500000000, start, term: 12}),
    ev(18, 'rent', 20000000, {property: 'p1', lease: 'l1', account: 'bank1', dueIndex: 0}),
    ev(19, 'repair', 1200000, {property: 'p1', account: 'bank1', note: 'نقاشی'}),
    ev(20, 'deposit', 500000000, {property: 'p1', lease: 'l1', account: 'bank2'}),
    ev(21, 'reverse', 1, {target: 'qa_4'}), // reverse expense qa_4
    ev(22, 'rate', 115000, {currency: 'USD'}),
    ev(23, 'mark', 5500000000, {property: 'p1'})
  ];
  const book = B.read(events, true);
  a.equal(S.performance(book.rows).other, 0);
  const w = W.build(book, true, scope);
  a.equal(W.summarize(w.range(d, d, 'home', 'irt')).parts.other, 0);
  a.equal(book.state.qty.USD, 35000); // 500 - 200 + 100 - 50 = 350 USD
  a.equal(X.exactWacReport(book).currencies.USD.driftToman, 0);
  a.equal(P.computeYields(book).length, 1);
  // All 5 CSV modes generate cleanly with BOM
  for (const mode of ['unified', 'finance', 'exchange', 'property', 'balances']) {
    a.ok(Sh.buildCsv(book, mode).startsWith('\uFEFF'));
  }
});

test('corrupted storage, wrong password, tampered ciphertext & malformed backup bundles fail closed', async () => {
  const store = journalStore({}, Prot, B);
  // Corrupted event schemas rejected
  a.throws(() => store.validate('not-an-array', true));
  a.throws(() => store.validate([null], true));
  a.throws(() => store.validate([{id: 'x', kind: 'unknownKind', amount: 1, at: base}], true));
  a.throws(() => store.checkBundle({'studio.practice.2': '{broken-json'}));
  a.throws(() => store.checkBundle({'studio.practice.2': JSON.stringify({events: [{id: 'x', kind: 'hack', amount: 1, at: base}]})}));

  // Encrypted backup tamper & wrong password rejection
  const validEvents = [ev(1, 'newAccount', 1000000, {id: 'a1', name: 'بانک'})];
  const exported = await Prot.exportFile('StrongPass123!', validEvents, true, null);
  await a.rejects(() => Prot.importFile('WrongPass456!!', exported));
  const parsed = JSON.parse(exported);
  const tamperedData = Array.isArray(parsed.data)
    ? parsed.data.map((b, i) => i === 0 ? (b ^ 0xff) : b)
    : typeof parsed.data === 'string'
      ? parsed.data.slice(0, -4) + 'AAAA'
      : {...parsed.data, ct: String(parsed.data.ct || '').slice(0, -4) + 'AAAA'};
  const tampered = JSON.stringify({...parsed, data: tamperedData});
  await a.rejects(() => Prot.importFile('StrongPass123!', tampered));
  await a.rejects(() => Prot.importFile('StrongPass123!', '{not json'));
});

test('SMS-linked expense supports custom note, #tag extraction, and durable expenseUse', () => {
  const store = journalStore({}, Prot, B);
  const events = [
    ev(1, 'newAccount', 50000000, {id: 'a1', name: 'بانک ملت'}),
    ev(2, 'expense', 25000000, {
      account: 'a1',
      category: 'تجهیزات',
      note: 'خرید لپ‌تاپ #کار',
      expenseUse: 'durable',
      receipt: 'a'.repeat(64)
    })
  ];
  const book = store.validate(events, true);
  a.equal(book.receipts.has('a'.repeat(64)), true);
  const row = book.rows.find(r => r.id === 'qa_2');
  a.equal(row.note, 'خرید لپ‌تاپ #کار');
  a.equal(row.expenseUse, 'durable');
  a.deepEqual(F.extractTags(row.note), ['کار']);
  a.equal(S.performance(book.rows).other, 0);
});
