'use strict';
const test = require('node:test');
const a = require('node:assert/strict');
const B = require('../book');
const S = require('../score');
const I = require('../intake');
const M = require('../migration');
const { journalStore } = require('../storage');

const now = Date.UTC(2026, 11, 20, 12);
const store = journalStore({}, null, B);
const start = { y: 1405, m: 10, d: 2 };

test('payLoan excessMode: "end" settles current installment and trims tail installments while keeping next due intact', () => {
  const events = [
    { id: 'a1', kind: 'newAccount', amount: 20000000, at: now, name: 'بانک رفاه ۱' },
    { id: 'l1', kind: 'loan', amount: 1143500, at: now + 1, name: 'وام رفاه', term: 10, start },
    { id: 'p1', kind: 'payment', amount: 6469800, at: now + 2, loan: 'l1', account: 'a1', dueIndex: 0, paidBefore: 0, excessMode: 'end' }
  ];
  const book = store.validate(events, true);
  const l = book.state.loans.l1;
  const p = B.period(l, start);
  // Installment #1 settled, next unpaid must STILL be installment #2 (index 1)!
  a.equal(l.schedule[0].paid, 1143500);
  a.equal(p.index, 1);
  // Excess = 6,469,800 - 1,143,500 = 5,326,300 -> settles last 4 full (4,574,000) + 752,300 of index 5
  a.equal(l.schedule[9].paid, 1143500);
  a.equal(l.schedule[8].paid, 1143500);
  a.equal(l.schedule[7].paid, 1143500);
  a.equal(l.schedule[6].paid, 1143500);
  a.equal(l.schedule[5].paid, 752300);
  a.equal(l.schedule[1].paid, 0);
  a.equal(l.paid, 6469800);
  a.equal(book.state.cash.a1, 20000000 - 6469800);
  // Unknown-principal loan records principal split later; cash outflow appears in other (-amount).
  a.equal(S.performance(book.rows).other, -6469800);
  // With known principal, Score.performance other === 0 holds strictly.
  const knownEvents = [
    { id: 'a1', kind: 'newAccount', amount: 20000000, at: now, name: 'بانک رفاه ۱' },
    { id: 'l1', kind: 'loan', amount: 1143500, at: now + 1, name: 'وام رفاه', term: 10, start, principal: 10000000 },
    { id: 'p1', kind: 'payment', amount: 6469800, at: now + 2, loan: 'l1', account: 'a1', dueIndex: 0, paidBefore: 0, part: 5500000, excessMode: 'end' }
  ];
  const knownBook = store.validate(knownEvents, true);
  a.equal(S.performance(knownBook.rows).other, 0);
});

test('payLoan excessMode: "single" adjusts only the selected installment, even above total remaining schedule', () => {
  const events = [
    { id: 'a1', kind: 'newAccount', amount: 20000000, at: now, name: 'بانک' },
    { id: 'l1', kind: 'loan', amount: 1000000, at: now + 1, name: 'وام', term: 3, start, principal: 2400000 },
    { id: 'p1', kind: 'payment', amount: 3500000, at: now + 2, loan: 'l1', account: 'a1', dueIndex: 0, paidBefore: 0, part: 800000, excessMode: 'single' }
  ];
  const book = store.validate(events, true);
  const l = book.state.loans.l1;
  a.equal(l.schedule[0].amount, 3500000);
  a.equal(l.schedule[0].paid, 3500000);
  a.equal(l.schedule[1].paid, 0);
  a.equal(l.schedule[2].paid, 0);
  a.equal(l.principal, 1600000);
  a.equal(book.state.expense, 2700000);
  a.equal(book.state.cash.a1, 16500000);
  a.equal(S.performance(book.rows).other, 0);
});

test('payLoan excessMode: "next" advances sequentially and rejects unconfirmed excess', () => {
  const base = [
    { id: 'a1', kind: 'newAccount', amount: 20000000, at: now, name: 'بانک' },
    { id: 'l1', kind: 'loan', amount: 1000000, at: now + 1, name: 'وام', term: 4, start }
  ];
  a.throws(() => store.validate([...base, { id: 'bad', kind: 'payment', amount: 2500000, at: now + 2, loan: 'l1', account: 'a1', dueIndex: 0, paidBefore: 0 }], true));
  const ok = store.validate([...base, { id: 'p1', kind: 'payment', amount: 2500000, at: now + 2, loan: 'l1', account: 'a1', dueIndex: 0, paidBefore: 0, excessMode: 'next' }], true);
  const l = ok.state.loans.l1;
  a.equal(l.schedule[0].paid, 1000000);
  a.equal(l.schedule[1].paid, 1000000);
  a.equal(l.schedule[2].paid, 500000);
  a.equal(B.period(l, start).index, 2);
  a.equal(S.performance(ok.rows).other, -2500000);
  const okKnown = store.validate([
    { id: 'a1', kind: 'newAccount', amount: 20000000, at: now, name: 'بانک' },
    { id: 'l1', kind: 'loan', amount: 1000000, at: now + 1, name: 'وام', term: 4, start, principal: 3500000 },
    { id: 'p1', kind: 'payment', amount: 2500000, at: now + 2, loan: 'l1', account: 'a1', dueIndex: 0, paidBefore: 0, part: 2100000, excessMode: 'next' }
  ], true);
  a.equal(S.performance(okKnown.rows).other, 0);
});

test('Migration shifts account opening date back when a legacy Sarmaye-APP backup has earlier transactions', () => {
  const src = {
    schemaVersion: 2,
    cats: { income: [], expense: [{ id: 'f', n: 'خوراک' }] },
    accounts: [{ id: 'b1', name: 'رفاه قدیمی', kind: 'bank', openTxId: 'op1' }],
    tx: [
      { id: 'early', accId: 'b1', y: 1405, m: 8, day: 1, tp: 'expense', a: 100000, cat: 'f' },
      { id: 'op1', accId: 'b1', y: 1405, m: 8, day: 10, tp: 'income', a: 2000000, nature: 'opening', isOpening: true }
    ]
  };
  const decoded = I.normalize(src);
  const res = M.review([decoded], now, new Map());
  a.deepEqual(res.issues, []);
  a.ok(res.plan);
  const book = B.read(res.plan.events, true);
  a.equal(book.summary.cash, 1900000);
});

test('Intake supports up to 32MB JSON backups', () => {
  const bigStr = JSON.stringify({
    schemaVersion: 2,
    cats: { income: [], expense: [] },
    accounts: [],
    tx: [{ id: 'x', accId: 'a', y: 1405, m: 8, day: 1, tp: 'income', a: 1, dsc: 'a'.repeat(9 * 1024 * 1024) }]
  });
  const parsed = I.parse(bigStr);
  a.equal(parsed.schemaVersion, 2);
});
