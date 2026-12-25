'use strict';
// Module 3 (Sarafi-APP parity): dynamic custody locations, counterparty & market
// benchmark tracking, fee-in-settlement toggle, overpayment/over-receipt handling,
// deal receipt share, searchable/filterable deals view, 6-month FX analytics,
// market outperformance KPIs, spend-by-category chart, and exact continuous WAC audit.
const Exchange = (()=>{
const B = typeof module === 'undefined' ? Book : require('./book');

const SPEND_CATS = ['سفر', 'خرید', 'خوراک', 'هدیه', 'درمان', 'آموزش', 'سایر'];
const MONTH_NAMES = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];

function defaultLocFor(state, currency){
 const locs = state?.locations || {};
 const saved = state?.fxPrefs?.defaultLoc?.[currency];
 if(saved && Object.hasOwn(locs, saved)) return saved;
 const first = Object.keys(locs)[0];
 return first || '';
}

// ---- 1. Open Exposures (including overpayment / over-receipt) ----
function computeExposures(book){
 const out = {iOwe: [], owedMe: [], fxOwedMe: [], fxIOwe: []};
 for(const o of Object.values(book.state.orders || {})){
  const rem = o.total - o.paid;
  if(o.side === 'buy'){
   if(o.delivered){
    if(rem > 0) out.iOwe.push({order: o, amount: rem, over: false});
    else if(rem < 0) out.owedMe.push({order: o, amount: -rem, over: true});
   }
   if(!o.delivered && o.paid > 0) out.fxOwedMe.push({order: o, units: o.quantity / 100});
  }else{
   if(o.delivered){
    if(rem > 0) out.owedMe.push({order: o, amount: rem, over: false});
    else if(rem < 0) out.iOwe.push({order: o, amount: -rem, over: true});
   }
   if(!o.delivered && o.paid > 0) out.fxIOwe.push({order: o, units: o.quantity / 100});
  }
 }
 return out;
}

// ---- 2. Six-Month Per-Currency Summary ----
function computeSixMonthSummary(book, currency, now = B.localDay()){
 const months = [];
 for(let k = 0; k < 6; k++){
  let m = now.m - k, y = now.y;
  while(m < 1){m += 12; y--}
  months.push({y, m, label: MONTH_NAMES[m - 1] + ' ' + y.toLocaleString('fa-IR', {useGrouping: false}), buyQty: 0, buyToman: 0, sellQty: 0, sellToman: 0, realizedGain: 0, spendQty: 0, spendToman: 0});
 }
 const map = new Map(months.map(x => [x.y * 12 + x.m, x]));
 for(const r of book.rows){
  const d = B.localDay(r.at);
  const bucket = map.get(d.y * 12 + d.m);
  if(!bucket) continue;
  if(r.kind === 'buy' && r.currency === currency){
   bucket.buyQty += r.quantity;
   bucket.buyToman += B.mul(r.quantity, r.amount);
  }else if(r.kind === 'sell' && r.currency === currency){
   bucket.sellQty += r.quantity;
   bucket.sellToman += B.mul(r.quantity, r.amount);
   bucket.realizedGain += r.diff?.gain || 0;
  }else if(r.kind === 'deliver' && r.currency === currency){
   const o = book.state.orders?.[r.order];
   if(!o) continue;
   if(o.side === 'buy'){
    bucket.buyQty += o.quantity;
    bucket.buyToman += B.mul(o.quantity, o.rate);
   }else{
    bucket.sellQty += o.quantity;
    bucket.sellToman += B.mul(o.quantity, o.rate);
    bucket.realizedGain += r.diff?.gain || 0;
   }
  }else if(r.kind === 'fxSpend' && r.currency === currency){
   bucket.spendQty += r.quantity;
   bucket.spendToman += r.diff?.expense || 0;
  }
 }
 return months.map(x => ({...x, buyQty: x.buyQty / 100, sellQty: x.sellQty / 100, spendQty: x.spendQty / 100}));
}

// ---- 3. Market Benchmark Outperformance KPIs ----
function computeMarketDiff(book, currency){
 let buyCount = 0, buyDiff = 0, sellCount = 0, sellDiff = 0;
 for(const r of book.rows){
  if(['buy', 'sell'].includes(r.kind) && r.currency === currency && r.mkt > 0){
   const units = r.quantity / 100;
   if(r.kind === 'buy'){buyCount++; buyDiff += Math.round(units * (r.mkt - r.amount))}
   else{sellCount++; sellDiff += Math.round(units * (r.amount - r.mkt))}
  }
 }
 for(const o of Object.values(book.state.orders || {})){
  if(o.currency === currency && o.mkt > 0){
   const units = o.quantity / 100;
   if(o.side === 'buy'){buyCount++; buyDiff += Math.round(units * (o.mkt - o.rate))}
   else{sellCount++; sellDiff += Math.round(units * (o.rate - o.mkt))}
  }
 }
 return {count: buyCount + sellCount, buyCount, buyDiff, sellCount, sellDiff, netDiff: buyDiff + sellDiff};
}

// ---- 4. FX Spend by Category ----
function computeSpendByCategory(book, currency){
 const map = new Map();
 let totToman = 0, totQty = 0;
 for(const r of book.rows){
  if(r.kind !== 'fxSpend' || r.currency !== currency) continue;
  const cat = r.category || 'سایر';
  if(!map.has(cat)) map.set(cat, {category: cat, qty: 0, toman: 0, count: 0});
  const item = map.get(cat);
  item.qty += r.quantity;
  item.toman += r.diff?.expense || 0;
  item.count += 1;
  totToman += r.diff?.expense || 0;
  totQty += r.quantity;
 }
 return [...map.values()]
  .map(x => ({
   ...x,
   qty: x.qty / 100,
   pct: totToman > 0 ? Math.round(x.toman * 100 / totToman) : (totQty > 0 ? Math.round(x.qty * 100 / totQty) : 0)
  }))
  .sort((a, b) => b.toman - a.toman || b.qty - a.qty);
}

// ---- 5. Continuous Float WAC Comparison Report ----
function exactWacReport(book){
 const ref = Object.fromEntries(Object.keys(B.names).map(c => [c, {units: 0, cost: 0, realized: 0}]));
 const warnings = [];
 for(const r of book.rows){
  const k = r.kind, c = r.currency;
  if(k === 'fxStart'){
   ref[c].units += r.quantity;
   ref[c].cost += r.amount;
  }else if(k === 'buy' || k === 'deliver' && book.state.orders[r.order]?.side === 'buy'){
   const o = k === 'deliver' ? book.state.orders[r.order] : null;
   const q = o ? o.quantity : r.quantity;
   const rate = o ? o.rate : r.amount;
   const fee = o ? o.fee : (r.fee || 0);
   ref[c].units += q;
   ref[c].cost += B.mul(q, rate) + fee;
  }else if(k === 'sell' || k === 'deliver' && book.state.orders[r.order]?.side === 'sell'){
   const o = k === 'deliver' ? book.state.orders[r.order] : null;
   const q = o ? o.quantity : r.quantity;
   const rate = o ? o.rate : r.amount;
   const fee = o ? o.fee : (r.fee || 0);
   if(ref[c].units <= 0 || q > ref[c].units) warnings.push({id: r.id, currency: c, msg: 'موجودی کافی نبود'});
   else{
    const used = ref[c].cost * q / ref[c].units;
    ref[c].realized += (B.mul(q, rate) - fee) - used;
    ref[c].cost = q === ref[c].units ? 0 : ref[c].cost - used;
   }
   ref[c].units -= q;
  }else if(k === 'fxSpend' || k === 'fxSwap'){
   if(ref[c].units <= 0 || r.quantity > ref[c].units) warnings.push({id: r.id, currency: c, msg: 'موجودی کافی نبود'});
   else{
    const used = ref[c].cost * r.quantity / ref[c].units;
    ref[c].cost = r.quantity === ref[c].units ? 0 : ref[c].cost - used;
    if(k === 'fxSwap'){ref[r.dest].units += r.received; ref[r.dest].cost += used}
   }
   ref[c].units -= r.quantity;
  }
 }
 const currencies = {};
 for(const c of Object.keys(B.names)){
  const u = ref[c].units;
  const intBasis = book.state.basis[c] || 0;
  currencies[c] = {
   units: u / 100,
   exactBasis: Math.round(ref[c].cost),
   exactAvg: u > 0 ? Math.round(ref[c].cost * 100 / u) : 0,
   ledgerBasis: intBasis,
   driftToman: Math.round(ref[c].cost) - intBasis
  };
 }
 return {currencies, warnings};
}

// ---- 6. Deal Receipt Share Text ----
function fmtFa(n){return Math.round(n || 0).toLocaleString('fa-IR')}
function fmtDateFa(ts){
 const d = B.localDay(ts);
 return d.d.toLocaleString('fa-IR', {useGrouping: false}) + ' ' + MONTH_NAMES[d.m - 1] + ' ' + d.y.toLocaleString('fa-IR', {useGrouping: false});
}
function formatDealShareText(book, id){
 const s = book.state;
 const o = s.orders?.[id];
 if(o){
  const curName = B.names[o.currency] || o.currency;
  const units = (o.quantity / 100).toLocaleString('fa-IR', {maximumFractionDigits: 2});
  const face = B.mul(o.quantity, o.rate);
  const rem = o.total - o.paid;
  const lines = [
   (o.side === 'buy' ? 'خرید ' : 'فروش ') + curName + ': ' + units + ' ' + o.currency,
   ...(o.party ? ['طرف معامله: ' + o.party] : []),
   'نرخ: ' + fmtFa(o.rate) + ' تومان',
   'مبلغ معامله: ' + fmtFa(face) + ' تومان',
   ...(o.fee > 0 ? ['کارمزد: ' + fmtFa(o.fee) + ' تومان (' + (o.feeInSettlement !== false ? 'در تسویه' : 'جداگانه') + ')'] : []),
   'مبلغ تسویه: ' + fmtFa(o.total) + ' تومان',
   'پرداخت/دریافت: ' + fmtFa(o.paid) + ' — ' + (rem === 0 ? 'تسویه ✓' : rem > 0 ? 'مانده ' + fmtFa(rem) + ' تومان' : (o.side === 'buy' ? 'اضافه‌پرداخت ' : 'اضافه‌دریافت ') + fmtFa(-rem) + ' تومان'),
   'وضعیت ارز: ' + (o.delivered ? 'تحویل‌شده' + (o.doneAt ? ' (' + fmtDateFa(o.doneAt) + ')' : '') : 'در انتظار تحویل'),
   ...(o.loc && s.locations[o.loc] ? ['محل نگهداری: ' + s.locations[o.loc]] : [])
  ];
  return lines.join('\n');
 }
 const r = book.rows.find(x => x.id === id && ['buy', 'sell'].includes(x.kind));
 if(!r) return '';
 const curName = B.names[r.currency] || r.currency;
 const units = (r.quantity / 100).toLocaleString('fa-IR', {maximumFractionDigits: 2});
 const face = B.mul(r.quantity, r.amount);
 return [
  (r.kind === 'buy' ? 'خرید ' : 'فروش ') + curName + ': ' + units + ' ' + r.currency,
  ...(r.party ? ['طرف معامله: ' + r.party] : []),
  'نرخ: ' + fmtFa(r.amount) + ' تومان',
  'مبلغ: ' + fmtFa(face) + ' تومان',
  ...(r.fee > 0 ? ['کارمزد: ' + fmtFa(r.fee) + ' تومان'] : []),
  'تاریخ: ' + fmtDateFa(r.at),
  ...(r.loc && s.locations[r.loc] ? ['محل نگهداری: ' + s.locations[r.loc]] : []),
  ...(r.note ? ['یادداشت: ' + r.note] : [])
 ].join('\n');
}

// ---- 7. Browser UI Modals ----
async function shareDeal(id){
 const txt = formatDealShareText(all, id);
 if(!txt) return toast('اطلاعات معامله پیدا نشد.');
 try{
  if(navigator.share) await navigator.share({text: txt, title: 'رسید معاملهٔ ارز'});
  else{await navigator.clipboard.writeText(txt); toast('رسید معامله کپی شد.')}
 }catch(e){
  if(e?.name === 'AbortError') return;
  show('رسید معامله', '<textarea readonly rows="7">' + esc(txt) + '</textarea>');
 }
}

function openLocations(){
 const s = all.state;
 const locs = Object.entries(s.locations || {});
 const usedInLoc = lid =>
  Object.values(s.stock?.[lid] || {}).some(Boolean) ||
  Object.values(s.orders || {}).some(o => o.loc === lid && !o.delivered);
 const locOpts = Object.fromEntries(locs.map(([k, v]) => [k, esc(v)]));
 show('مدیریت محل‌های نگهداری ارز',
  '<p class="rt">می‌توانید هر زمان محل جدید اضافه کنید، نام‌ها را تغییر دهید یا محل بدون موجودی را حذف نمایید. اولین محل پس از تعریف، موجودی فعلی را در خود جای می‌دهد.</p>' +
  (locs.length ? locs.map(([lid, name]) => {
   const canDel = locs.length > 1 && !usedInLoc(lid);
   return '<div class="preview"><div class="fieldPair"><input data-loc-name="' + esc(lid) + '" maxlength="48" value="' + esc(name) + '"><button type="button" class="secondary" data-loc-save="' + esc(lid) + '">ذخیره</button></div>' +
    (canDel ? '<button type="button" class="plain neg" data-loc-del="' + esc(lid) + '">حذف محل</button>' : '<small class="rt">' + (locs.length === 1 ? 'تنها محل فعال' : 'دارای موجودی یا معاملهٔ باز') + '</small>') +
   '</div>';
  }).join('') : '<p class="rt mt">هنوز محل نگهداری تعریف نشده است. اولین محل را اضافه کنید.</p>') +
  '<form id="addLocForm" class="mt"><h3>افزودن محل جدید</h3><label>نام محل<input required name="name" maxlength="48" placeholder="مثلاً کیف پول، گاوصندوق، بانک، صراف"></label><p id="problem" class="neg" role="alert"></p><button type="submit" class="primary full mt">افزودن محل نگهداری</button></form>' +
  (locs.length > 1 ? '<details class="mt"><summary>محل پیش‌فرض هر ارز</summary><form id="locPrefForm">' +
   Object.entries(B.names).map(([c, n]) => select('def_' + c, n, locOpts, defaultLocFor(s, c))).join('') +
   '<button type="submit" class="secondary full mt">ذخیرهٔ پیش‌فرض‌ها</button></form></details>' : ''));
 modal.querySelectorAll('[data-loc-save]').forEach(b => b.onclick = async () => {
  const lid = b.dataset.locSave;
  const input = modal.querySelector('[data-loc-name="' + lid + '"]');
  try{
   await save([...record.events, {id: crypto.randomUUID(), kind: 'locationConfig', at: atNow(), amount: 0, op: 'rename', locId: lid, name: input.value.trim()}]);
   render(); openLocations(); toast('نام محل تغییر یافت.');
  }catch(err){toast(err.message)}
 });
 modal.querySelectorAll('[data-loc-del]').forEach(b => b.onclick = async () => {
  const lid = b.dataset.locDel;
  try{
   await save([...record.events, {id: crypto.randomUUID(), kind: 'locationConfig', at: atNow(), amount: 0, op: 'delete', locId: lid}]);
   render(); openLocations(); toast('محل حذف شد.');
  }catch(err){toast(err.message)}
 });
 $('#addLocForm').onsubmit = async ev => {
  ev.preventDefault();
  try{
   const name = ev.target.elements.name.value.trim();
   await save([...record.events, {id: crypto.randomUUID(), kind: 'locationConfig', at: atNow(), amount: 0, op: 'add', locId: 'loc_' + crypto.randomUUID().slice(0, 8), name}]);
   render(); openLocations(); toast('محل نگهداری اضافه شد.');
  }catch(err){$('#problem').textContent = err.message}
 };
 if($('#locPrefForm')) $('#locPrefForm').onsubmit = async ev => {
  ev.preventDefault();
  try{
   const batch = [];
   const at = atNow();
   for(const c of Object.keys(B.names)){
    const chosen = ev.target.elements['def_' + c].value;
    if(chosen !== defaultLocFor(s, c)) batch.push({id: crypto.randomUUID(), kind: 'locationConfig', at, amount: 0, op: 'pref', currency: c, locId: chosen});
   }
   if(!batch.length) return toast('تغییری انجام نشده است.');
   await save([...record.events, ...batch]);
   render(); openLocations(); toast('محل‌های پیش‌فرض ذخیره شدند.');
  }catch(err){toast(err.message)}
 };
}

function openOrderEdit(id){
 const s = all.state, o = s.orders?.[id];
 if(!o) return;
 const lockedTerms = o.delivered || o.paid > 0;
 const locs = Object.keys(s.locations).length ? Object.fromEntries(Object.entries(s.locations).map(([k, v]) => [k, esc(v)])) : null;
 show('ویرایش معاملهٔ مرحله‌ای', '<form id="orderEditForm">' +
  (lockedTerms ? '<p class="rt">پس از پرداخت یا تحویل، فقط طرف معامله، نرخ بازار و یادداشت قابل ویرایش است.</p>' : '') +
  '<label>نام طرف معامله<input name="party" maxlength="48" value="' + esc(o.party || '') + '"></label>' +
  number('mkt', 'نرخ بازار مرجع (تومان)', o.mkt ? fa(o.mkt) : '') +
  '<label>یادداشت<input name="note" maxlength="72" value="' + esc(o.note || '') + '"></label>' +
  (locs && !o.delivered ? select('loc', 'محل نگهداری', locs, o.loc) : '') +
  (!lockedTerms ? number('quantity', 'مقدار ارز', fa(o.quantity / 100), true) +
   number('rate', 'نرخ هر واحد (تومان)', fa(o.rate)) +
   number('fee', 'کارمزد (تومان)', o.fee ? fa(o.fee) : '') +
   '<label class="checkLine"><input type="checkbox" name="feeInSettlement" ' + (o.feeInSettlement !== false ? 'checked' : '') + '>کارمزد در مبلغ تسویه منظور شود</label>' : '') +
  '<p id="problem" class="neg" role="alert"></p><button type="submit" class="primary full mt">ذخیرهٔ تغییرات</button></form>');
 const f = $('#orderEditForm');
 f.oninput = ev => formatNumber(ev.target);
 f.onsubmit = async ev => {
  ev.preventDefault();
  try{
   const v = new FormData(f);
   const e = {
    id: crypto.randomUUID(), kind: 'orderMeta', at: atNow(), amount: 0, order: id,
    party: String(v.get('party') || '').trim(),
    mkt: v.get('mkt') ? parse(String(v.get('mkt'))) : 0,
    note: String(v.get('note') || '').trim(),
    ...(locs && !o.delivered ? {loc: String(v.get('loc'))} : {}),
    ...(!lockedTerms ? {
     quantity: parse(String(v.get('quantity')), true),
     rate: parse(String(v.get('rate'))),
     fee: v.get('fee') ? parse(String(v.get('fee'))) : 0,
     feeInSettlement: f.elements.feeInSettlement.checked
    } : {})
   };
   await save([...record.events, e]);
   render(); orderDetail(id); toast('معامله ویرایش شد.');
  }catch(err){$('#problem').textContent = err.message}
 };
}

function openSettleEdit(rowId){
 const r = all.rows.find(e => e.id === rowId && e.kind === 'settle');
 if(!r) return;
 const o = all.state.orders?.[r.order];
 if(!o) return;
 const laterSettles = all.rows.slice(all.rows.findIndex(x => x.id === rowId) + 1).filter(x => x.kind === 'settle' && x.order === r.order);
 if(laterSettles.length) return toast('برای حفظ ترتیب تسویه‌ها، ابتدا تسویهٔ بعدی این معامله را برگشت دهید.');
 show('ویرایش تسویهٔ ارز', '<form id="settleEditForm">' +
  row('معامله', orderName(o)) +
  number('amount', 'مبلغ به تومان', fa(r.amount)) +
  dateInput('when', 'تاریخ تسویه', r.at) +
  '<label>شماره پیگیری / مرجع<input name="ref" maxlength="64" value="' + esc(r.ref || '') + '"></label>' +
  '<label>یادداشت<input name="note" maxlength="72" value="' + esc(r.note || '') + '"></label>' +
  '<label class="checkLine"><input type="checkbox" name="external" ' + (r.external ? 'checked' : '') + '>خارج از حساب‌های بانکی دفتر</label>' +
  (r.external || !Object.keys(accounts).length ? '' : select('account', 'حساب بانکی', accounts, r.account)) +
  '<p id="problem" class="neg" role="alert"></p><button type="submit" class="primary full mt">ذخیرهٔ اصلاح</button></form>');
 const f = $('#settleEditForm');
 f.oninput = ev => formatNumber(ev.target);
 f.onsubmit = async ev => {
  ev.preventDefault();
  try{
   const v = new FormData(f), at = atNow(), ext = f.elements.external.checked;
   const rev = {id: crypto.randomUUID(), kind: 'reverse', target: rowId, at};
   const next = {
    id: crypto.randomUUID(), kind: 'settle', order: r.order, currency: r.currency,
    at, effective: dated(String(v.get('when')), at), replaces: rowId,
    amount: parse(String(v.get('amount'))), paidBefore: r.paidBefore,
    ref: String(v.get('ref') || '').trim(), note: String(v.get('note') || '').trim(),
    ...(r.refundOver ? {refundOver: true} : {}),
    ...(ext ? {external: true} : {account: f.elements.account?.value || r.account})
   };
   await save([...record.events, rev, next]);
   render(); orderDetail(r.order); toast('تسویه اصلاح شد.');
  }catch(err){$('#problem').textContent = err.message}
 };
}

function openDealsView(){
 const s = all.state, locs = Object.keys(s.locations || {});
 const exp = computeExposures(all);
 const curOpts = {'':'همهٔ ارزها', ...B.names};
 const locOpts = {'':'همهٔ محل‌ها', ...Object.fromEntries(locs.map(k => [k, esc(s.locations[k])]))};
 let stateFilter = 'open', sideFilter = 'all';
 show('همهٔ معاملات صرافی',
  '<input id="fxDealQ" type="search" placeholder="جستجوی طرف معامله، یادداشت یا ارز…">' +
  '<div class="smsTabs" id="fxStateTabs">' + [['open', 'معاملات باز'], ['all', 'همه']].map(([k, l]) => '<button type="button" data-fxs="' + k + '" aria-pressed="' + (k === stateFilter) + '">' + l + '</button>').join('') + '</div>' +
  '<div class="smsTabs" id="fxSideTabs">' + [['all', 'همهٔ نوع‌ها'], ['buy', 'خرید'], ['sell', 'فروش']].map(([k, l]) => '<button type="button" data-fxk="' + k + '" aria-pressed="' + (k === sideFilter) + '">' + l + '</button>').join('') + '</div>' +
  '<div class="fieldPair">' + select('fxCur', 'ارز', curOpts, '') + (locs.length ? select('fxLoc', 'محل نگهداری', locOpts, '') : '') + '</div>' +
  ((exp.iOwe.length || exp.owedMe.length || exp.fxOwedMe.length || exp.fxIOwe.length) ?
   '<details class="mt"><summary>تعهدات باز صرافی</summary><div class="preview">' +
   exp.iOwe.map(x => row((x.over ? 'اضافه‌دریافت · ' : 'بدهکارم · ') + esc(x.order.party || B.names[x.order.currency]), money(x.amount) + ' تومان')).join('') +
   exp.owedMe.map(x => row((x.over ? 'اضافه‌پرداخت · ' : 'طلبکارم · ') + esc(x.order.party || B.names[x.order.currency]), money(x.amount) + ' تومان')).join('') +
   exp.fxOwedMe.map(x => row('ارز طلبکارم · ' + esc(x.order.party || B.names[x.order.currency]), money(x.units) + ' ' + x.order.currency)).join('') +
   exp.fxIOwe.map(x => row('ارز بدهکارم · ' + esc(x.order.party || B.names[x.order.currency]), money(x.units) + ' ' + x.order.currency)).join('') +
   '</div></details>' : '') +
  '<div id="fxDealsList" class="mt"></div>');
 const qIn = $('#fxDealQ'), curSel = modal.querySelector('[name=fxCur]'), locSel = modal.querySelector('[name=fxLoc]'), box = $('#fxDealsList');
 const draw = () => {
  const q = qIn.value.trim().toLowerCase();
  const rows = [];
  for(const o of Object.values(s.orders || {})){
   if(stateFilter === 'open' && o.delivered && o.paid === o.total) continue;
   if(sideFilter !== 'all' && o.side !== sideFilter) continue;
   if(curSel.value && o.currency !== curSel.value) continue;
   if(locSel?.value && o.loc !== locSel.value) continue;
   const hay = [o.party, o.note, o.currency, B.names[o.currency], s.locations[o.loc]].filter(Boolean).join(' ').toLowerCase();
   if(q && !hay.includes(q)) continue;
   const rem = o.total - o.paid;
   rows.push({at: o.doneAt || all.rows.find(r => r.id === o.id)?.at || 0, html: link('orderDetail:' + o.id,
    '<div><b>' + orderName(o) + (o.party ? ' · ' + esc(o.party) : '') + '</b><small class="captionLine">' + (o.delivered ? 'تحویل‌شده' : 'در انتظار تحویل') + ' · ' + (rem === 0 ? 'تسویه' : rem > 0 ? 'مانده ' + money(rem) : (o.side === 'buy' ? 'اضافه‌پرداخت ' : 'اضافه‌دریافت ') + money(-rem)) + '</small></div>' + I('next', 16), 'block between')});
  }
  if(stateFilter === 'all'){
   for(const r of all.rows){
    if(!['buy', 'sell'].includes(r.kind)) continue;
    if(sideFilter !== 'all' && r.kind !== sideFilter) continue;
    if(curSel.value && r.currency !== curSel.value) continue;
    if(locSel?.value && r.loc !== locSel.value) continue;
    const hay = [r.party, r.note, r.currency, B.names[r.currency], s.locations[r.loc]].filter(Boolean).join(' ').toLowerCase();
    if(q && !hay.includes(q)) continue;
    rows.push({at: r.at, html: link('detail:' + r.id,
     '<div><b>' + (r.kind === 'buy' ? 'خرید ' : 'فروش ') + money(r.quantity / 100) + ' ' + r.currency + (r.party ? ' · ' + esc(r.party) : '') + '</b><small class="captionLine">نقدی · ' + fd(r.at, {dateStyle: 'short'}) + ' · نرخ ' + money(r.amount) + '</small></div>' + I('next', 16), 'block between')});
   }
  }
  rows.sort((a, b) => b.at - a.at);
  box.innerHTML = rows.length ? rows.map(x => x.html).join('') : '<p class="empty">معامله‌ای با این فیلتر پیدا نشد.</p>';
 };
 modal.querySelectorAll('[data-fxs]').forEach(b => b.onclick = () => {
  stateFilter = b.dataset.fxs;
  modal.querySelectorAll('[data-fxs]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  draw();
 });
 modal.querySelectorAll('[data-fxk]').forEach(b => b.onclick = () => {
  sideFilter = b.dataset.fxk;
  modal.querySelectorAll('[data-fxk]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  draw();
 });
 qIn.oninput = curSel.onchange = draw;
 if(locSel) locSel.onchange = draw;
 draw();
}

function openReport(currency = 'USD'){
 const s = all.state;
 const months = computeSixMonthSummary(all, currency);
 const mkt = computeMarketDiff(all, currency);
 const cats = computeSpendByCategory(all, currency);
 const wac = exactWacReport(all).currencies[currency];
 show('گزارش تحلیلی صرافی · ' + B.names[currency],
  select('fxRepCur', 'انتخاب ارز', B.names, currency) +
  '<div class="preview mt">' +
   row('سود فروش‌های تحقق‌یافته', signed(s.realized[currency] || 0) + ' تومان') +
   row('میانگین دقیق (شناور)', money(wac.exactAvg) + ' تومان') +
   (wac.driftToman ? row('اختلاف گردکردن با دفتر صحیح', signed(wac.driftToman) + ' تومان') : '') +
  '</div>' +
  '<section class="mt"><h3>عملکرد ۶ ماه اخیر</h3>' +
   months.map(m => '<div class="preview"><div class="between"><b>' + m.label + '</b><small>' + (m.realizedGain ? signed(m.realizedGain) : '—') + '</small></div>' +
    row('خرید', m.buyQty ? money(m.buyQty) + ' (' + money(m.buyToman) + ')' : '—') +
    row('فروش', m.sellQty ? money(m.sellQty) + ' (' + money(m.sellToman) + ')' : '—') +
    row('خرج ارزی', m.spendQty ? money(m.spendQty) + ' (' + money(m.spendToman) + ')' : '—') +
   '</div>').join('') +
  '</section>' +
  (mkt.count > 0 ? '<section class="preview mt"><h3>عملکرد نسبت به نرخ بازار (' + fa(mkt.count) + ' معامله)</h3>' +
   row('صرفه‌جویی در خرید (' + fa(mkt.buyCount) + ')', signed(mkt.buyDiff) + ' تومان') +
   row('برتری در فروش (' + fa(mkt.sellCount) + ')', signed(mkt.sellDiff) + ' تومان') +
   row('جمع کل اختلاف', signed(mkt.netDiff) + ' تومان') +
  '</section>' : '') +
  (cats.length ? '<section class="mt"><h3>خرج‌های ارزی به تفکیک دسته</h3>' +
   cats.map(c => '<div class="preview budgetCard"><div class="between"><b>' + esc(c.category) + '</b><small>' + fa(c.pct) + '٪ · ' + money(c.qty) + ' ' + currency + '</small></div>' +
    '<div class="meter"><span style="width:' + Math.max(4, c.pct) + '%"></span></div>' +
    row('بهای تومانی', money(c.toman) + ' تومان') +
   '</div>').join('') + '</section>' : '') +
  '<button type="button" class="secondary full mt" data-do="csvExport:exchange">خروجی اکسل صرافی (CSV)</button>');
 modal.querySelector('[name=fxRepCur]').onchange = ev => openReport(ev.target.value);
}

return {SPEND_CATS,defaultLocFor,computeExposures,computeSixMonthSummary,computeMarketDiff,computeSpendByCategory,exactWacReport,formatDealShareText,shareDeal,openLocations,openOrderEdit,openSettleEdit,openDealsView,openReport};
})();
if(typeof module !== 'undefined') module.exports = Exchange;
