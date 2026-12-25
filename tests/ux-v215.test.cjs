'use strict';
const test = require('node:test');
const a = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const B = require('../book');
const F = require('../finance');
const { journalStore } = require('../storage');

const now = Date.UTC(2026, 11, 20, 12);
const store = journalStore({}, null, B);

test('expanded standard Iranian categories cover everyday expense & income with valid icons', () => {
  a.equal(F.DEFAULT_CATS.expense.length, 14);
  a.equal(F.DEFAULT_CATS.income.length, 7);
  const expNames = F.DEFAULT_CATS.expense.map(c => c.name);
  const incNames = F.DEFAULT_CATS.income.map(c => c.name);
  for (const name of ['سوپرمارکت و میوه', 'رستوران و کافه', 'مسکن و اجاره', 'قبوض و اینترنت', 'خانواده و فرزندان', 'حمل‌ونقل و خودرو', 'سلامت و درمان']) {
    a.ok(expNames.includes(name), `missing expense category: ${name}`);
  }
  for (const name of ['حقوق و دستمزد', 'کسب‌وکار و خدمات', 'اجاره ملک', 'سود سپرده و سرمایه‌گذاری', 'هدیه، پاداش و یارانه']) {
    a.ok(incNames.includes(name), `missing income category: ${name}`);
  }
  const allCats = [...F.DEFAULT_CATS.expense, ...F.DEFAULT_CATS.income];
  const ids = new Set();
  for (const c of allCats) {
    a.ok(!ids.has(c.id), `duplicate id ${c.id}`);
    ids.add(c.id);
    a.ok(F.CAT_ICONS.includes(c.icon), `invalid icon ${c.icon}`);
    a.match(c.color, /^#[0-9a-f]{6}$/i);
  }
});

test('matchSmsRule checks user rules first, then built-in Iranian merchant hints with rename resolution', () => {
  const events = [
    { id: 'a1', kind: 'newAccount', amount: 5000000, at: now, name: 'بانک' },
    { id: 'r1', kind: 'smsRule', amount: 0, at: now + 1, ruleId: 'custom1', keyword: 'اسنپ', direction: 'expense', category: 'هزینهٔ شرکت', active: true },
    { id: 'c1', kind: 'categoryConfig', amount: 0, at: now + 2, direction: 'expense', catId: 'ren1', name: 'خرید خواربار', previousName: 'سوپرمارکت و میوه', icon: 'expense', color: '#0f766e' }
  ];
  const book = store.validate(events, true);
  // User rule overrides built-in merchant hint.
  a.equal(F.matchSmsRule(book.state, 'برداشت از اسنپ', 'expense').category, 'هزینهٔ شرکت');
  a.equal(F.matchSmsRule(book.state, 'برداشت از اسنپ فود', 'expense').category, 'هزینهٔ شرکت');

  // Empty user rules use built-in merchant hints.
  const emptyBook = store.validate([{ id: 'a1', kind: 'newAccount', amount: 5000000, at: now, name: 'بانک' }], true);
  a.equal(F.matchSmsRule(emptyBook.state, 'خرید از اسنپ فود', 'expense').category, 'رستوران و کافه');
  a.equal(F.matchSmsRule(emptyBook.state, 'برداشت پمپ بنزین', 'expense').category, 'حمل‌ونقل و خودرو');
  a.equal(F.matchSmsRule(emptyBook.state, 'خرید از افق کوروش', 'expense').category, 'سوپرمارکت و میوه');
  a.equal(F.matchSmsRule(emptyBook.state, 'پرداخت داروخانه مرکزی', 'expense').category, 'سلامت و درمان');
  a.equal(F.matchSmsRule(emptyBook.state, 'پرداخت قبض همراه اول', 'expense').category, 'قبوض و اینترنت');
  a.equal(F.matchSmsRule(emptyBook.state, 'واریز سود سپرده کوتاه مدت', 'income').category, 'سود سپرده و سرمایه‌گذاری');
  a.equal(F.matchSmsRule(emptyBook.state, 'واریز یارانه معیشتی', 'income').category, 'هدیه، پاداش و یارانه');
  a.equal(F.matchSmsRule(emptyBook.state, 'برداشت متفرقه بی نام', 'expense'), null);

  // Built-in hint respects category rename.
  a.equal(F.matchSmsRule(book.state, 'خرید از سوپرمارکت بهار', 'expense').category, 'خرید خواربار');
});

test('universal notes persist across expense, income, transfer, and loan payment events', () => {
  const start = B.localDay(now);
  const events = [
    { id: 'a1', kind: 'newAccount', amount: 5000000, at: now, name: 'بانک اول' },
    { id: 'a2', kind: 'newAccount', amount: 1000000, at: now + 1, name: 'بانک دوم' },
    { id: 'l1', kind: 'loan', amount: 200000, at: now + 2, name: 'وام آزمایش', term: 3, start, principal: 500000 },
    { id: 'e1', kind: 'expense', amount: 50000, at: now + 3, account: 'a1', category: 'سوپرمارکت و میوه', note: 'میوه هفتگی #خانه' },
    { id: 'i1', kind: 'income', amount: 800000, at: now + 4, account: 'a1', category: 'کسب‌وکار و خدمات', note: 'پروژه طراحی' },
    { id: 't1', kind: 'transfer', amount: 300000, at: now + 5, account: 'a1', to: 'a2', note: 'پس‌انداز سفر' },
    { id: 'p1', kind: 'payment', amount: 200000, at: now + 6, loan: 'l1', account: 'a1', dueIndex: 0, paidBefore: 0, part: 160000, note: 'قسط مهر' }
  ];
  const book = store.validate(events, true);
  a.equal(book.rows.find(r => r.id === 'e1').note, 'میوه هفتگی #خانه');
  a.equal(book.rows.find(r => r.id === 'i1').note, 'پروژه طراحی');
  a.equal(book.rows.find(r => r.id === 't1').note, 'پس‌انداز سفر');
  a.equal(book.rows.find(r => r.id === 'p1').note, 'قسط مهر');
});
