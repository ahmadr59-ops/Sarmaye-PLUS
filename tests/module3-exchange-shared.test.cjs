'use strict';
const test = require('node:test');
const a = require('node:assert/strict');
const B = require('../book');
const S = require('../score');
const W = require('../wealth');
const X = require('../exchange');
const Sh = require('../shared');
const P = require('../protection');
const T = require('../trial');
const M = require('../migration');
const I = require('../intake');
const {journalStore} = require('../storage');

const baseTime = Date.UTC(2026, 6, 15, 9, 0, 0);
const ev = (i, kind, amount, extra = {}) => ({
 at: baseTime + i * 1000,
 id: 'e' + i,
 kind,
 amount,
 ...extra
});
const scope = r => ['locationConfig','orderMeta','buy','sell','rate','fxStart','fxSpend','fxSwap','relocate','fxCount','order','settle','deliver'].includes(r.kind) ? 'exchange' : ['newPlace','placeMeta','lease','renewal','rent','deposit','refund','repair','mark'].includes(r.kind) ? 'property' : 'finance';

test('dynamic custody locations work even after FX balances and open orders exist', () => {
 const events = [
  ev(1, 'newAccount', 50000000, {id: 'acc1', name: 'بانک'}),
  ev(2, 'buy', 100000, {currency: 'USD', quantity: 20000, account: 'acc1'}), // 200 USD unassigned
  ev(3, 'order', 105000, {id: 'ord1', currency: 'USD', side: 'sell', quantity: 5000}), // 50 USD reserved
  ev(4, 'locationConfig', 0, {op: 'add', locId: 'wallet', name: 'کیف پول'}), // migrates 200 USD & ord1
  ev(5, 'locationConfig', 0, {op: 'add', locId: 'safe', name: 'گاوصندوق'}),
  ev(6, 'locationConfig', 0, {op: 'add', locId: 'bank_fx', name: 'بانک ارزی'}),
  ev(7, 'locationConfig', 0, {op: 'rename', locId: 'safe', name: 'صندوق خانه'}),
  ev(8, 'locationConfig', 0, {op: 'pref', currency: 'USD', locId: 'wallet'}),
  ev(9, 'relocate', 5000, {currency: 'USD', from: 'wallet', to: 'safe'})
 ];
 const book = B.read(events, true);
 a.equal(book.state.stock.wallet.USD, 15000);
 a.equal(book.state.stock.safe.USD, 5000);
 a.equal(book.state.orders.ord1.loc, 'wallet');
 a.equal(book.state.locations.safe, 'صندوق خانه');
 a.equal(X.defaultLocFor(book.state, 'USD'), 'wallet');
 a.equal(B.available(book.state, 'USD', 'wallet'), 10000); // 150 - 50 reserved

 // Cannot delete used location
 a.throws(() => B.read([...events, ev(10, 'locationConfig', 0, {op: 'delete', locId: 'safe'})], true));
 // Can delete unused location
 const book2 = B.read([...events, ev(10, 'locationConfig', 0, {op: 'delete', locId: 'bank_fx'})], true);
 a.equal(book2.state.locations.bank_fx, undefined);
 a.equal(S.performance(book2.rows).other, 0);
});

test('staged order with party, mkt, separate fee, overpayment, refundOver, orderMeta & undo delivery', () => {
 const d = B.dayNumber(baseTime);
 const events = [
  ev(1, 'newAccount', 50000000, {id: 'acc1', name: 'بانک'}),
  ev(2, 'locationConfig', 0, {op: 'add', locId: 'me', name: 'کیف پول'}),
  ev(3, 'order', 100000, {id: 'o1', currency: 'USD', side: 'buy', quantity: 10000, loc: 'me', fee: 50000, feeInSettlement: false, party: 'صرافی پارس', mkt: 102000}),
  ev(4, 'orderMeta', 0, {order: 'o1', party: 'صرافی پارس جدید', fee: 60000}),
  // Overpayment by 200,000 above 10,000,000
  ev(5, 'settle', 10200000, {order: 'o1', currency: 'USD', account: 'acc1', paidBefore: 0, allowOver: true, ref: 'REF-1'}),
  // Refund the 200,000 overpayment
  ev(6, 'settle', 200000, {order: 'o1', currency: 'USD', account: 'acc1', paidBefore: 10200000, refundOver: true}),
  // Deliver with separate fee deducted from bank account
  {...ev(7, 'deliver', 10000000, {order: 'o1', currency: 'USD', account: 'acc1'}), at: S.at(d + 1)}
 ];
 const book = B.read(events, true);
 const o = book.state.orders.o1;
 a.equal(o.party, 'صرافی پارس جدید');
 a.equal(o.total, 10000000); // feeInSettlement: false
 a.equal(o.paid, 10000000);
 a.equal(o.delivered, true);
 a.equal(book.state.qty.USD, 10000);
 a.equal(book.state.basis.USD, 10060000); // separate fee included in basis
 a.equal(book.summary.cash, 39940000); // 50M - 10M - 60k fee
 a.equal(book.summary.net, 50000000);
 a.equal(S.performance(book.rows).other, 0);

 const w = W.build(book, true, scope);
 a.equal(W.summarize(w.range(d, d + 1, 'home', 'irt')).parts.other, 0);

 const shareTxt = X.formatDealShareText(book, 'o1');
 a.ok(shareTxt.includes('صرافی پارس جدید') && shareTxt.includes('جداگانه'));

 // Undo delivery via reversal
 const undone = B.read([...events, {...ev(8, 'reverse', 1, {target: 'e7'}), at: S.at(d + 1) + 1}], true);
 a.equal(undone.state.qty.USD, 0);
 a.equal(undone.state.orders.o1.delivered, false);
});

test('external settle and separate-fee external deliver keep Score & Wealth other === 0', () => {
 const d = B.dayNumber(baseTime);
 const events = [
  ev(1, 'locationConfig', 0, {op: 'add', locId: 'me', name: 'کیف پول'}),
  ev(2, 'order', 100000, {id: 'o1', currency: 'USD', side: 'buy', quantity: 10000, loc: 'me', fee: 50000, feeInSettlement: false}),
  ev(3, 'settle', 4000000, {order: 'o1', currency: 'USD', paidBefore: 0, external: true}),
  {...ev(4, 'deliver', 10000000, {order: 'o1', currency: 'USD', external: true}), at: S.at(d + 1)}
 ];
 const book = B.read(events, true);
 a.equal(S.performance(book.rows).other, 0);
 const w = W.build(book, true, scope);
 a.equal(W.summarize(w.range(d, d + 1, 'home', 'irt')).parts.other, 0);
 const exp = X.computeExposures(book);
 a.equal(exp.iOwe.length, 1);
 a.equal(exp.iOwe[0].amount, 6000000);
});

test('FX analytics: 6-month summary, market diff, spend categories & continuous WAC audit', () => {
 const events = [
  ev(1, 'newAccount', 100000000, {id: 'acc1', name: 'بانک'}),
  ev(2, 'locationConfig', 0, {op: 'add', locId: 'me', name: 'کیف پول'}),
  ev(3, 'buy', 100000, {currency: 'USD', quantity: 30000, account: 'acc1', loc: 'me', mkt: 102000}),
  ev(4, 'sell', 110000, {currency: 'USD', quantity: 10000, account: 'acc1', loc: 'me', mkt: 108000}),
  ev(5, 'fxSpend', 5000, {currency: 'USD', quantity: 5000, loc: 'me', category: 'سفر', note: 'هتل'}),
  ev(6, 'fxSpend', 5000, {currency: 'USD', quantity: 5000, loc: 'me', category: 'خرید', note: 'پوشاک'})
 ];
 const book = B.read(events, true);
 const months = X.computeSixMonthSummary(book, 'USD', B.localDay(baseTime));
 a.equal(months.length, 6);
 a.equal(months[0].buyQty, 300);
 a.equal(months[0].sellQty, 100);
 a.equal(months[0].spendQty, 100);
 a.equal(months[0].realizedGain, 1000000);

 const mkt = X.computeMarketDiff(book, 'USD');
 a.equal(mkt.count, 2);
 a.equal(mkt.buyDiff, 600000);
 a.equal(mkt.sellDiff, 200000);
 a.equal(mkt.netDiff, 800000);

 const cats = X.computeSpendByCategory(book, 'USD');
 a.equal(cats.length, 2);
 a.equal(cats[0].pct, 50);

 const wac = X.exactWacReport(book);
 a.equal(wac.currencies.USD.units, 100);
 a.equal(wac.currencies.USD.driftToman, 0);
});

test('UTF-8 BOM CSV exports all 5 modes with formula injection protection', () => {
 const events = [
  ev(1, 'newAccount', 50000000, {id: 'acc1', name: 'بانک'}),
  ev(2, 'expense', 100000, {account: 'acc1', category: 'خوراک', note: '=SUM(A1:A2)'}),
  ev(3, 'buy', 100000, {currency: 'USD', quantity: 10000, account: 'acc1', party: 'صرافی الف'}),
  ev(4, 'newPlace', 1000000000, {id: 'p1', name: 'واحد یک', type: 'flat'})
 ];
 const book = B.read(events, true);
 for(const mode of ['unified', 'finance', 'exchange', 'property', 'balances']){
  const csv = Sh.buildCsv(book, mode);
  a.ok(csv.startsWith('\uFEFF'), mode + ' must start with UTF-8 BOM');
  a.ok(csv.includes('\r\n'));
 }
 const unified = Sh.buildCsv(book, 'unified');
 a.ok(unified.includes('"\u200e=SUM(A1:A2)"'));
 const fxCsv = Sh.buildCsv(book, 'exchange');
 a.ok(fxCsv.includes('صرافی الف') && fxCsv.includes('طرف / دسته'));
});

test('GitHub private-repo guard rejects public repos and enforces SHA conflict protection', async () => {
 const pubFetch = async () => ({ok: true, status: 200, json: async () => ({private: false})});
 await a.rejects(Sh.githubCloud.verifyPrivateRepo('u/pub', 'tok', pubFetch), /Private/);

 const conflictFetch = async url => {
  if(url.endsWith('/contents/b.json')) return {ok: true, status: 200, json: async () => ({sha: 'new-sha'})};
  return {ok: true, status: 200, json: async () => ({private: true})};
 };
 await a.rejects(Sh.githubCloud.uploadEncrypted({repo: 'u/priv', path: 'b.json', token: 'tok', encryptedText: '{}', expectedSha: 'old-sha'}, conflictFetch), /تعارض/);
});

test('vault.replaceAll atomically replaces all books and rejects invalid bundles', async () => {
 const map = new Map();
 const store = journalStore({getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: k => map.delete(k)}, P, B);
 const pw = crypto.randomUUID();
 await store.enable(pw, 'studio.practice.2', null, {events: [ev(1, 'newAccount', 1000, {id: 'a1', name: 'اول'})]});
 const nextBundle = {
  'studio.sandbox.1': JSON.stringify({events: []}),
  'studio.practice.2': JSON.stringify({events: [ev(1, 'newAccount', 9999, {id: 'a2', name: 'دوم'})]})
 };
 await a.rejects(store.replaceAll(pw, {'studio.sandbox.1': 'bad'}));
 await store.replaceAll(pw, nextBundle);
 a.equal(JSON.parse(store.current('studio.practice.2')).events[0].amount, 9999);
});

test('upgraded 3-app migration supports standalone open FX, separate fees, رهن کامل, partner deposits & sold/old properties', () => {
 const when = T.dateOf({y: 1405, m: 8, d: 29});
 const fxFile = {
  type: 'sarafi-backup', version: 4,
  state: {
   v: 4, settings: {locs: [{id: 'me', name: 'کیف پول'}]},
   openings: [], rates: [{id: 'r1', cur: 'USD', rate: 100000, date: {y: 1405, m: 8, d: 1}}],
   moves: [], spends: [], swaps: [], counts: [], bridge: [], bridgeDone: {}, fxLinks: {},
   deals: [
    {id: 'd_open', kind: 'buy', cur: 'USD', loc: 'me', date: {y: 1405, m: 8, d: 1}, amt: 100, rate: 100000, fee: 50000, feeInSettlement: false, party: 'صراف تست', mkt: 101000, done: false, pays: [{id: 'p1', amount: 4000000, date: {y: 1405, m: 8, d: 2}}]}
   ]
  }
 };
 const fxRes = M.review([I.normalize(fxFile)], when);
 a.deepEqual(fxRes.issues, []);
 const fxBook = B.read(fxRes.plan.events, true);
 a.equal(fxBook.summary.prepaid, 4000000);
 a.equal(fxBook.state.orders.order_d_open.party, 'صراف تست');
 a.equal(fxBook.state.orders.order_d_open.feeInSettlement, false);

 const propFile = {
  type: 'amlak-backup', version: 1,
  state: {
   schemaVersion: 1,
   properties: [
    {id: 'oldp', name: 'ملک قدیمی', type: 'res', myShare: 100, value: 1000000000, valueDate: {y: 1404, m: 1, d: 1}, collector: 'me', area: 90, usage: 'res'},
    {id: 'soldp', name: 'ملک فروخته‌شده', type: 'res', myShare: 100, value: 500000000, valueDate: {y: 1405, m: 8, d: 1}, collector: 'me', mode: 'sold', excludeWealth: true}
   ],
   tenants: [{id: 't1', name: 'مستأجر رهن', phone: '09123456789', note: 'عالی'}],
   contracts: [
    {id: 'c1', propertyId: 'oldp', tenantId: 't1', status: 'active', deposit: 300000000, periods: [{sy: 1405, sm: 7, sd: 1, dur: 12, rent: 0}], moves: [{id: 'm1', dir: 'in', holder: 'partner', amount: 300000000, date: {y: 1405, m: 7, d: 2}}]}
   ],
   payments: [], cheques: [], settlements: []
  }
 };
 const pRes = M.review([I.normalize(propFile)], when);
 a.deepEqual(pRes.issues, []);
 const pBook = B.read(pRes.plan.events, true);
 a.equal(pBook.state.value.p_soldp, 0);
 a.equal(pBook.state.value.p_oldp, 1000000000);
 a.equal(pBook.state.partnerHeld.p_oldp, 300000000);
 a.equal(pBook.state.tenants.t1.phone, '09123456789');
});
