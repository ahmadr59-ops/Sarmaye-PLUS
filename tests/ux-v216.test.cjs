'use strict';
const test = require('node:test');
const a = require('node:assert/strict');
const B = require('../book');
const F = require('../finance');
const P = require('../property');
const { journalStore } = require('../storage');

const now = Date.UTC(2026, 11, 20, 12);
const store = journalStore({}, null, B);

test('fmtIban normalizes Persian/Arabic digits and auto-prefixes IR', () => {
  a.equal(F.fmtIban('۱۲۳۴-۵۶۷۸-۹۰۱۲-۳۴۵۶-۷۸۹۰-۱۲۳۴'), 'IR123456789012345678901234');
  a.equal(F.fmtIban('ir 06 0170 0000 0020 6528 7350 01'), 'IR060170000000206528735001');
  a.equal(F.fmtIban(''), '');
});

test('bankBadge outputs CSP-safe inline SVG emblems for all catalog banks', () => {
  for (const bank of F.BANKS) {
    const html = F.bankBadge({ bank: bank.id });
    a.match(html, /<svg /);
    a.doesNotMatch(html, /data:image/);
    a.doesNotMatch(html, /onclick=/i);
    a.match(html, /bankBadgeTxt/);
  }
  const lg = F.bankBadge({ bank: 'meli', color: '#0c4a6e' }, true);
  a.match(lg, /bankBadge lg/);
});

test('categoryVisual resolves custom colors/icons and respects renames', () => {
  const events = [
    { id: 'c1', kind: 'categoryConfig', amount: 0, at: now, direction: 'expense', catId: 'x1', name: 'خرید میوه', previousName: 'سوپرمارکت و میوه', icon: 'spark', color: '#15803d' }
  ];
  const book = store.validate(events, true);
  const vis = F.categoryVisual(book.state, 'expense', 'سوپرمارکت و میوه');
  a.equal(vis.name, 'خرید میوه');
  a.equal(vis.icon, 'spark');
  a.equal(vis.color, '#15803d');
  const fallback = F.categoryVisual(book.state, 'income', 'حقوق متفرقه');
  a.equal(fallback.icon, 'income');
});

test('loanStats accounts for paidBeforeCount in numbering, progress, and overdue count', () => {
  const start = { y: 1405, m: 9, d: 1 };
  const events = [
    { id: 'a1', kind: 'newAccount', amount: 5000000, at: now, name: 'بانک' },
    { id: 'l1', kind: 'loan', amount: 1000000, at: now + 1, name: 'وام مسکن', term: 12, start, principal: 10000000, paidBeforeCount: 12, defaultInterest: 200000, lender: 'بانک ملی' },
    { id: 'lm', kind: 'loanMeta', amount: 0, at: now + 2, loan: 'l1', defaultInterest: 150000 }
  ];
  const book = store.validate(events, true);
  const l = book.state.loans.l1;
  const meta = book.state.loanMeta.l1;
  a.equal(meta.defaultInterest, 150000);
  const st = F.loanStats(l, meta, { y: 1405, m: 10, d: 5 });
  a.equal(st.paidBefore, 12);
  a.equal(st.totalCount, 24);
  a.equal(st.doneCount, 12);
  a.equal(st.pct, 50);
  a.equal(st.numOf(0), 13);
  a.equal(st.overdueCount, 2); // 1405/9/1 and 1405/10/1
});

test('categoryAvg3m computes average across previous 3 Jalali months', () => {
  const day = 86400000;
  const dNow = B.localDay(now);
  const curM = dNow.y * 12 + dNow.m - 1;
  const events = [
    { id: 'a1', kind: 'newAccount', amount: 5000000, at: now - 120 * day, name: 'بانک' },
    { id: 'e2', kind: 'expense', amount: 600000, at: now - 65 * day, account: 'a1', category: 'سوپرمارکت و میوه' },
    { id: 'e1', kind: 'expense', amount: 300000, at: now - 35 * day, account: 'a1', category: 'سوپرمارکت و میوه' }
  ];
  const book = store.validate(events, true);
  const avg = F.categoryAvg3m(book.rows, book.state, curM);
  a.equal(avg.get('سوپرمارکت و میوه'), 300000); // (300k + 600k) / 3
});

test('SMS-linked loan payment can be reversed and replaced without losing receipt uniqueness', () => {
  const start = B.localDay(now);
  const rcpt = 'a'.repeat(64);
  const events = [
    { id: 'a1', kind: 'newAccount', amount: 5000000, at: now, name: 'بانک' },
    { id: 'l1', kind: 'loan', amount: 1000000, at: now + 1, name: 'وام', term: 3, start, principal: 2400000 },
    { id: 'p1', kind: 'payment', amount: 1000000, at: now + 2, loan: 'l1', account: 'a1', dueIndex: 0, paidBefore: 0, part: 800000, receipt: rcpt },
    { id: 'r1', kind: 'reverse', target: 'p1', at: now + 3 },
    { id: 'p2', kind: 'payment', amount: 1000000, at: now + 4, effective: now + 2, replaces: 'p1', loan: 'l1', account: 'a1', dueIndex: 0, paidBefore: 0, part: 750000, receipt: rcpt, note: 'اصلاح سهم اصل' }
  ];
  const book = store.validate(events, true);
  a.equal(book.state.loans.l1.principal, 1650000);
  a.equal(book.receipts.get(rcpt), 'p2');
  a.equal(book.state.cash.a1, 4000000);
  a.equal(book.state.expense, 250000);
});

test('Property.stripLegendHtml and current-month highlight work cleanly', () => {
  const lease = { schedule: [{ date: { y: 1405, m: 9, d: 1 }, amount: 1000, paid: 1000 }, { date: { y: 1405, m: 10, d: 1 }, amount: 1000, paid: 0 }] };
  const cells = P.leaseStampCells(lease, { y: 1405, m: 10, d: 5 });
  a.equal(cells[0].isNow, false);
  a.equal(cells[1].isNow, true);
  a.match(P.stripLegendHtml(), /وصول‌شده/);
});
