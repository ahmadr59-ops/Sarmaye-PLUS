'use strict';
const test = require('node:test');
const a = require('node:assert/strict');
const B = require('../book');
const F = require('../finance');
const S = require('../score');
const { journalStore } = require('../storage');

const now = Date.UTC(2026, 11, 25, 10);
const store = journalStore({}, null, B);
const start = { y: 1405, m: 10, d: 5 };

test('loanMeta resizes schedule up and down, guards paid installments, and loanStats caps pct at 99% while unpaid', () => {
  const events = [
    { id: 'a1', kind: 'newAccount', amount: 50000000, at: now, name: 'بانک' },
    { id: 'l1', kind: 'loan', amount: 1000000, at: now + 1, name: 'وام ۳۶ ماهه', term: 10, start, principal: 10000000, paidBeforeCount: 14 },
    { id: 'lm_grow', kind: 'loanMeta', amount: 1000000, at: now + 2, loan: 'l1', term: 22 }
  ];
  let b = store.validate(events, true);
  a.equal(b.state.loans.l1.schedule.length, 22);
  a.equal(b.state.loans.l1.term, 22);
  a.equal(F.loanStats(b.state.loans.l1, b.state.loanMeta.l1, start).totalCount, 36);

  // Shrink to 12 open installments
  events.push({ id: 'lm_shrink', kind: 'loanMeta', amount: 1000000, at: now + 3, loan: 'l1', term: 12 });
  b = store.validate(events, true);
  a.equal(b.state.loans.l1.schedule.length, 12);
  a.equal(b.state.loans.l1.term, 12);

  // Cannot truncate past a paid installment
  events.push({ id: 'p_last', kind: 'payment', amount: 1000000, at: now + 4, loan: 'l1', account: 'a1', dueIndex: 11, paidBefore: 0, part: 1000000 });
  a.throws(() => store.validate([...events, { id: 'bad_shrink', kind: 'loanMeta', amount: 1000000, at: now + 5, loan: 'l1', term: 11 }], true));

  // Progress must stay <= 99% while unpaid even if >99.5% paid
  const big = [
    { id: 'a2', kind: 'newAccount', amount: 10000000, at: now, name: 'بانک' },
    { id: 'l2', kind: 'loan', amount: 1000000, at: now + 1, name: 'وام', term: 2, start, installments: [{ date: start, amount: 1000000 }, { date: { y: 1405, m: 11, d: 5 }, amount: 1000 }] },
    { id: 'p1', kind: 'payment', amount: 1000000, at: now + 2, loan: 'l2', account: 'a2', dueIndex: 0, paidBefore: 0 }
  ];
  const bigBook = store.validate(big, true);
  a.equal(F.loanStats(bigBook.state.loans.l2, {}, start).pct, 99);
});

test('balanceCheck can reconcile an already-set principal upward or downward with Score.performance.other === 0', () => {
  const events = [
    { id: 'a1', kind: 'newAccount', amount: 50000000, at: now, name: 'بانک' },
    { id: 'l1', kind: 'loan', amount: 1000000, at: now + 1, name: 'وام', term: 20, start, principal: 15000000 },
    { id: 'bc1', kind: 'balanceCheck', amount: 14200000, at: now + 2, loan: 'l1', paidAtCheck: 0 },
    { id: 'bc2', kind: 'balanceCheck', amount: 16000000, at: now + 3, loan: 'l1', paidAtCheck: 0 }
  ];
  const b = store.validate(events, true);
  a.equal(b.state.loans.l1.principal, 16000000);
  a.equal(S.performance(b.rows).other, 0);
});

test('settleEarly closes loan at actual payoff amount with forgiven bank interest and Score.other === 0', () => {
  const events = [
    { id: 'a1', kind: 'newAccount', amount: 200000000, at: now, name: 'بانک' },
    { id: 'l1', kind: 'loan', amount: 10000000, at: now + 1, name: 'وام بانکی', term: 15, start, principal: 100000000 },
    { id: 'se1', kind: 'payment', amount: 105000000, at: now + 2, loan: 'l1', account: 'a1', paidBefore: 0, settleEarly: true }
  ];
  const b = store.validate(events, true);
  const l = b.state.loans.l1;
  a.equal(l.principal, 0);
  a.equal(B.period(l).left, 0);
  a.equal(l.forgiven, 45000000);
  a.equal(b.state.expense, 5000000);
  a.equal(b.state.cash.a1, 95000000);
  a.equal(S.performance(b.rows).other, 0);

  // Reject payoff lower than known principal
  a.throws(() => store.validate([
    events[0], events[1],
    { id: 'se_bad', kind: 'payment', amount: 90000000, at: now + 2, loan: 'l1', account: 'a1', paidBefore: 0, settleEarly: true }
  ], true));
});

test('new loan disbursement upfront fee posts net cash inflow, full principal debt, fee expense, and Score.other === 0', () => {
  const events = [
    { id: 'a1', kind: 'newAccount', amount: 10000000, at: now, name: 'بانک' },
    { id: 'l1', kind: 'loan', amount: 10000000, at: now + 1, name: 'وام جدید', term: 12, start, principal: 100000000, credit: true, account: 'a1', fee: 2000000 }
  ];
  const b = store.validate(events, true);
  a.equal(b.state.cash.a1, 108000000);
  a.equal(b.state.loans.l1.principal, 100000000);
  a.equal(b.state.expense, 2000000);
  a.equal(S.performance(b.rows).other, 0);
});

test('non-contiguous multi-installment dueIndices settles only chosen installments', () => {
  const events = [
    { id: 'a1', kind: 'newAccount', amount: 20000000, at: now, name: 'بانک' },
    { id: 'l1', kind: 'loan', amount: 1000000, at: now + 1, name: 'وام', term: 5, start, principal: 5000000 },
    { id: 'pm', kind: 'payment', amount: 2000000, at: now + 2, loan: 'l1', account: 'a1', dueIndex: 0, dueIndices: [0, 2], paidBefore: 0 }
  ];
  const b = store.validate(events, true);
  const s = b.state.loans.l1.schedule;
  a.equal(s[0].paid, 1000000);
  a.equal(s[1].paid, 0);
  a.equal(s[2].paid, 1000000);
  a.equal(s[3].paid, 0);
  a.equal(S.performance(b.rows).other, 0);
});

test('Finance.calcLoanAmortization computes 0%, 4%, and 23% declining-balance principal & interest accurately', () => {
  const z = F.calcLoanAmortization(1000000, 12, 0);
  a.equal(z.pv, 12000000);
  a.equal(z.nextInterest, 0);
  a.equal(z.nextPrincipal, 1000000);

  const q = F.calcLoanAmortization(1000000, 24, 400);
  a.ok(q.pv > 22000000 && q.pv < 24000000);
  a.ok(q.nextInterest > 0 && q.nextInterest < 100000);

  const h = F.calcLoanAmortization(10000000, 36, 2300);
  a.ok(h.pv > 250000000 && h.pv < 270000000);
  a.equal(h.nextPrincipal + h.nextInterest, 10000000);
});
