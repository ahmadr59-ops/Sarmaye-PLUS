'use strict';
const test = require('node:test');
const a = require('node:assert/strict');
const B = require('../book');
const S = require('../score');
const W = require('../wealth');
const F = require('../finance');
const P = require('../property');
const {journalStore} = require('../storage');

const baseTime = Date.UTC(2026, 6, 15, 9, 0, 0);
const ev = (i, kind, amount, extra = {}) => ({
 at: baseTime + i * 1000,
 id: 'e' + i,
 kind,
 amount,
 ...extra
});
const scope = r => ['newPlace','placeMeta','lease','renewal','leaseMeta','closeLease','rent','priorRent','rentTarget','deposit','priorDeposit','refund','repair','mark','cheque','chequeState','chequeMeta','tenantRecord','propertyConfig'].includes(r.kind) ? 'property' : ['buy','sell','rate','fxStart'].includes(r.kind) ? 'exchange' : 'finance';

test('رهن کامل (zero-rent lease with positive deposit) works without NaN or errors', () => {
 const start = B.localDay(baseTime);
 const events = [
  ev(1, 'newAccount', 500000000, {id: 'acc1', name: 'حساب اصلی'}),
  ev(2, 'newPlace', 3000000000, {id: 'p1', name: 'آپارتمان رهن کامل', type: 'flat'}),
  ev(3, 'lease', 0, {id: 'l1', property: 'p1', tenant: 'مستأجر رهن کامل', term: 12, deposit: 400000000, start}),
  ev(4, 'deposit', 400000000, {account: 'acc1', property: 'p1'})
 ];
 const book = B.read(events, true);
 const pInfo = B.period(book.state.leases.p1, start);
 a.equal(pInfo.left, 0);
 a.equal(pInfo.total, 0);
 a.equal(pInfo.installment, 0);
 a.equal(book.summary.deposits, 400000000);
 a.equal(book.summary.net, 3500000000);
 a.equal(Number.isNaN(pInfo.left), false);
 const perf = S.performance(book.rows);
 a.equal(perf.other, 0);
});

test('early/mid-lease termination via leaseMeta truncates unaccrued months and allows closeLease', () => {
 const start = B.localDay(baseTime);
 const events = [
  ev(1, 'newAccount', 100000000, {id: 'acc1', name: 'بانک'}),
  ev(2, 'newPlace', 2000000000, {id: 'p1', name: 'واحد یک', type: 'flat'}),
  ev(3, 'lease', 10000000, {id: 'l1', property: 'p1', tenant: 'علی رضایی', term: 12, deposit: 50000000, start}),
  ev(4, 'deposit', 50000000, {account: 'acc1', property: 'p1'}),
  ev(5, 'rent', 10000000, {account: 'acc1', property: 'p1', lease: 'l1', method: 'transfer'}),
  ev(6, 'rent', 10000000, {account: 'acc1', property: 'p1', lease: 'l1', method: 'cash'}),
  ev(7, 'leaseMeta', 0, {property: 'p1', lease: 'l1', endCount: 2, tenant: 'علی رضایی ویرایش‌شده', note: 'تخلیه زودهنگام'}),
  ev(8, 'refund', 50000000, {account: 'acc1', property: 'p1'}),
  ev(9, 'closeLease', 1, {property: 'p1', lease: 'l1'})
 ];
 // Cannot truncate before paid month
 const badEvents = [...events.slice(0, 6), ev(7, 'leaseMeta', 0, {property: 'p1', lease: 'l1', endCount: 1})];
 a.throws(() => B.read(badEvents, true), /پرداخت اجاره/);
 const book = B.read(events, true);
 a.equal(book.state.leases.p1, undefined);
 a.equal(book.state.closed.l1.paid, 20000000);
 a.equal(book.state.closed.l1.schedule.length, 2);
 a.equal(book.state.closed.l1.tenant, 'علی رضایی ویرایش‌شده');
 a.equal(S.performance(book.rows).other, 0);
});

test('placeMeta edit, area/price-per-m², excludeWealth/sold, owner share change preserve Score & Wealth other === 0', () => {
 const d = B.dayNumber(baseTime);
 const events = [
  ev(1, 'newAccount', 500000000, {id: 'acc1', name: 'بانک'}),
  ev(2, 'newPlace', 2000000000, {
   id: 'p1', name: 'آپارتمان نیاوران', type: 'flat', usage: 'res', mode: 'invest',
   area: 100, yearBuilt: 1398, address: 'تهران، نیاوران',
   purchase: {at: S.at(d - 30), value: 1500000000, fees: 50000000, usdRate: 60000, goldRate: 4000000}
  }),
  {...ev(3, 'mark', 2500000000, {property: 'p1', source: 'expert', usdRate: 70000, goldRate: 5000000}), at: S.at(d + 1)},
  {...ev(4, 'placeMeta', 0, {property: 'p1', name: 'آپارتمان نیاوران جدید', area: 105, owner: {share: 50, partner: 'شریک الف', collector: 'me', total: 2500000000}}), at: S.at(d + 2)},
  {...ev(5, 'placeMeta', 0, {property: 'p1', mode: 'sold', excludeWealth: true}), at: S.at(d + 3)}
 ];
 const book = B.read(events, true);
 a.equal(book.state.places.p1, 'آپارتمان نیاوران جدید');
 a.equal(book.state.placeMeta.p1.area, 105);
 a.equal(book.state.placeMeta.p1.excludeWealth, true);
 a.equal(book.state.value.p1, 0);
 a.equal(P.pricePerSqm(2500000000, 100), 25000000);
 a.equal(S.performance(book.rows).other, 0);

 const w = W.build(book, true, scope);
 const sum = W.summarize(w.range(d, d + 3, 'home', 'irt'));
 a.equal(sum.parts.other, 0);

 const roi = P.computePropertyRoi(book, 'p1');
 a.ok(roi && roi.fromBuy);
 a.ok(roi.usdPct !== null && roi.goldPct !== null && roi.tomanPct !== null);
});

test('partner-held deposit does not inflate personal bank cash or personal debt', () => {
 const start = B.localDay(baseTime);
 const events = [
  ev(1, 'newAccount', 100000000, {id: 'acc1', name: 'بانک'}),
  ev(2, 'newPlace', 1000000000, {id: 'p1', name: 'ملک شریکی', type: 'flat', owner: {share: 50, partner: 'مهدی', collector: 'partner', total: 2000000000}}),
  ev(3, 'lease', 10000000, {id: 'l1', property: 'p1', tenant: 'سارا', term: 12, deposit: 200000000, start}),
  ev(4, 'deposit', 200000000, {property: 'p1', holder: 'partner', external: true})
 ];
 const book = B.read(events, true);
 a.equal(book.summary.cash, 100000000);
 a.equal(book.summary.deposits, 0);
 a.equal(book.state.partnerHeld.p1, 200000000);
 // Cannot close lease while partner holds deposit
 a.throws(() => B.read([...events, ev(5, 'closeLease', 1, {property: 'p1', lease: 'l1'})], true));
 // Partner refunds deposit
 const book2 = B.read([...events, ev(5, 'refund', 200000000, {property: 'p1', holder: 'partner', external: true})], true);
 a.equal(book2.state.partnerHeld.p1, 0);
 a.equal(book2.summary.cash, 100000000);
});

test('rentTarget retargets a rent payment to another month cleanly', () => {
 const start = B.localDay(baseTime);
 const events = [
  ev(1, 'newAccount', 100000000, {id: 'acc1', name: 'بانک'}),
  ev(2, 'newPlace', 1000000000, {id: 'p1', name: 'ملک', type: 'flat'}),
  ev(3, 'lease', 10000000, {id: 'l1', property: 'p1', tenant: 'رضا', term: 6, deposit: 50000000, start}),
  ev(4, 'rent', 10000000, {id: 'r1', account: 'acc1', property: 'p1', lease: 'l1', dueIndex: 0, method: 'transfer'}),
  ev(5, 'rentTarget', 0, {property: 'p1', lease: 'l1', targetId: 'r1', dueIndex: 2})
 ];
 const book = B.read(events, true);
 a.equal(book.state.leases.p1.schedule[0].paid, 0);
 a.equal(book.state.leases.p1.schedule[2].paid, 10000000);
 a.equal(book.rows.find(r => r.id === 'r1').diff.rentParts[0].index, 2);
});

test('tenant CRM, propertyConfig SMS template, chequeMeta, aging, yields, deposit forecast & ICS export', () => {
 const start = B.localDay(baseTime);
 const past = {y: start.y, m: start.m > 2 ? start.m - 2 : 1, d: 1};
 const events = [
  ev(1, 'newAccount', 300000000, {id: 'acc1', name: 'بانک'}),
  ev(2, 'newPlace', 2400000000, {id: 'p1', name: 'واحد بهار', type: 'flat', area: 80}),
  ev(3, 'tenantRecord', 0, {tenantId: 't1', name: 'زهرا کریمی', phone: '09121234567', note: 'خوش‌حساب'}),
  ev(4, 'propertyConfig', 0, {remindDays: 1, smsTemplate: P.DEFAULT_SMS}),
  ev(5, 'lease', 20000000, {id: 'l1', property: 'p1', tenant: 'زهرا کریمی', tenantId: 't1', term: 12, deposit: 400000000, start: past}),
  ev(6, 'deposit', 400000000, {account: 'acc1', property: 'p1'}),
  ev(7, 'cheque', 20000000, {id: 'ch1', property: 'p1', lease: 'l1', purpose: 'rent', status: 'pending', bank: 'ملی', note: '12345', due: baseTime + 5 * 86400000}),
  ev(8, 'chequeMeta', 0, {property: 'p1', cheque: 'ch1', bank: 'ملت', note: '99999'})
 ];
 const book = B.read(events, true);
 a.equal(book.state.tenants.t1.phone, '09121234567');
 a.equal(book.state.cheques.ch1.bank, 'ملت');
 a.equal(book.state.cheques.ch1.note, '99999');

 const cells = P.leaseStampCells(book.state.leases.p1, start);
 a.equal(cells.length, 12);
 a.ok(cells.some(c => c.status === 'late'));

 const aging = P.computeAging(book, start);
 a.ok(aging.total > 0);

 const yields = P.computeYields(book, start.y);
 a.equal(yields.length, 1);
 a.equal(yields[0].grossYield, 10);
 a.equal(yields[0].effectiveYield, 12);

 const sms = P.buildReminderSms(book, 'p1', start);
 a.ok(sms.includes('زهرا کریمی') && sms.includes('واحد بهار'));

 const ics = P.buildPropertyICS(book, start);
 a.ok(ics.count > 0 && ics.text.includes('BEGIN:VCALENDAR') && ics.text.includes('VALARM') && ics.text.includes('TRIGGER:PT9H'));

 const reminders = P.collectReminders(book, start);
 a.ok(reminders.some(r => r.type === 'cheque'));

 const tables = F.buildAiTables(book, 'summary');
 a.ok(Array.isArray(tables.Properties) && tables.Properties.length === 2);
 a.ok(Array.isArray(tables.FX));
});

test('storage.validate accepts all Module 2 event fields cleanly', () => {
 const start = B.localDay(baseTime);
 const mem = new Map();
 const store = journalStore(
  {getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k)},
  {}, B
 );
 const events = [
  ev(1, 'newAccount', 100000000, {id: 'acc1', name: 'بانک'}),
  ev(2, 'newPlace', 1000000000, {id: 'p1', name: 'خانه', type: 'flat', usage: 'res', mode: 'invest', area: 90.5, yearBuilt: 1395, address: 'تهران', excludeWealth: false, purchase: {at: baseTime - 86400000, value: 800000000, fees: 10000000}}),
  ev(3, 'placeMeta', 0, {property: 'p1', mode: 'own', area: 91, excludeWealth: false}),
  ev(4, 'tenantRecord', 0, {tenantId: 't1', name: 'احمد', phone: '09120000000', nationalId: '0012345678', note: 'test'}),
  ev(5, 'propertyConfig', 0, {remindDays: 3, smsTemplate: '{نام} {ملک}'}),
  ev(6, 'lease', 0, {id: 'l1', property: 'p1', tenant: 'احمد', tenantId: 't1', term: 12, deposit: 100000000, start, inArrears: true}),
  ev(7, 'deposit', 100000000, {account: 'acc1', property: 'p1', holder: 'me'})
 ];
 const validated = store.validate(events, true);
 a.equal(validated.rows.length, 7);
});
