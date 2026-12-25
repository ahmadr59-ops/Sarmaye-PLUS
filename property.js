'use strict';
// Module 2 (Amlak-APP parity): property metadata/edit/delete, purchase & price/m²,
// valuation history & Toman/USD/Gold ROI, tenant CRM, customizable SMS reminders,
// 12-month visual rent-roll strip, overdue aging, yield comparison table,
// 90-day deposit refund readiness, cheque management, PNG receipt/statement canvas,
// and RFC 5545 .ics calendar export.
const Property = (()=>{
const B = typeof module === 'undefined' ? Book : require('./book');

const USAGES = {'':'مشخص نشده',res:'مسکونی',com:'تجاری',office:'اداری',farm:'کشاورزی',industry:'صنعتی',mixed:'مختلط',other:'سایر'};
const MODES = {'':'مشخص نشده',own:'استفادهٔ شخصی',empty:'خالی',invest:'نگهداری سرمایه‌ای',building:'در حال ساخت',repair:'در حال بازسازی',sold:'فروخته‌شده'};
const APPRAISAL_SOURCES = {personal:'برآورد شخصی',similar:'معامله مشابه',expert:'کارشناس',listing:'آگهی',unknown:'نامشخص'};
const PAY_METHODS = {transfer:'کارت یا واریز',cash:'نقد',cheque:'چک'};
const MONTH_NAMES = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const MONTH_SHORT = ['فرو','ارد','خرد','تیر','مرد','شهر','مهر','آبا','آذر','دی','بهم','اسف'];
const DEFAULT_SMS = '{نام} گرامی، سلام. اجاره {ماه} {ملک} به مبلغ {مبلغ} تومان در تاریخ {سررسید} سررسید {وضعیت}. لطفاً نسبت به پرداخت اقدام فرمایید. با سپاس';
const STATUS_LABELS = {paid:'پرداخت‌شده',partial:'ناقص',late:'معوق',prepaid:'پیش‌پرداخت جزئی',upcoming:'آینده'};

function dayOrd(d){
 const dt = jalaliToMs(d);
 return B.dayNumber(dt);
}
function jalaliToMs(d){
 const base = Date.UTC(d.y + 621, 2, 21) + ((d.m < 7 ? (d.m - 1) * 31 : 186 + (d.m - 7) * 30) + (d.d - 1)) * 86400000;
 for(const off of [0, -1, 1, -2, 2, -3, 3, -4, 4]){
  const ts = base + off * 86400000;
  const j = B.localDay(ts);
  if(j.y === d.y && j.m === d.m && j.d === d.d) return ts;
 }
 return base;
}
function dateKey(d){return d.y * 10000 + d.m * 100 + d.d}
function fmtJalaliLong(d){return d ? d.d.toLocaleString('fa-IR',{useGrouping:false}) + ' ' + MONTH_NAMES[(d.m - 1 + 12) % 12] + ' ' + d.y.toLocaleString('fa-IR',{useGrouping:false}) : '—'}
function fmtMonthName(d){return MONTH_NAMES[(d.m - 1 + 12) % 12] + ' ' + d.y.toLocaleString('fa-IR',{useGrouping:false})}
function pricePerSqm(value, area){
 if(!(value > 0) || !(area > 0)) return null;
 return Math.round(value / area);
}

// ---- 1. Visual 12-Month Rent-Roll Stamp Strip ----
function leaseStampCells(lease, now = B.localDay()){
 const list = lease?.schedule || [];
 const todayK = dateKey(now);
 const cells = list.map((item, i) => {
  const isDue = dateKey(item.date) <= todayK;
  const paid = item.paid || 0;
  const status = item.amount === 0 ? 'paid' : paid >= item.amount ? 'paid' : !isDue ? (paid > 0 ? 'prepaid' : 'upcoming') : (paid > 0 ? 'partial' : 'late');
  return {
   index: i,
   date: item.date,
   short: MONTH_SHORT[(item.date.m - 1 + 12) % 12],
   label: fmtMonthName(item.date),
   amount: item.amount,
   paid,
   remaining: Math.max(0, item.amount - paid),
   status,
   isNow: item.date.y === now.y && item.date.m === now.m
  };
 });
 // Keep up to 12 most relevant installments centered on current/unpaid
 if(cells.length <= 12) return cells;
 const firstUnpaid = cells.findIndex(c => c.status !== 'paid');
 const anchor = firstUnpaid >= 0 ? firstUnpaid : cells.length - 1;
 const start = Math.max(0, Math.min(cells.length - 12, anchor - 5));
 return cells.slice(start, start + 12);
}

function monthStripHtml(lease, now = B.localDay()){
 const cells = leaseStampCells(lease, now);
 if(!cells.length) return '';
 return '<div class="monthStrip" role="list" aria-label="وضعیت ماه‌های اجاره">' +
  cells.map(c => '<span role="listitem" class="mCell st-' + c.status + (c.isNow ? ' isNow' : '') + '" title="' + esc(c.label + ' · ' + STATUS_LABELS[c.status] + (c.remaining ? ' · مانده ' + fa(c.remaining) : '')) + '">' + c.short + '</span>').join('') +
  '</div>';
}

function stripLegendHtml(){
 return '<div class="stripLegend" aria-hidden="true">' +
  [['paid','وصول‌شده'],['late','معوق'],['partial','ناقص'],['prepaid','پیش‌دریافت'],['upcoming','آینده']]
   .map(([k,t]) => '<span><i class="mDot st-' + k + '"></i>' + t + '</span>').join('') +
  '</div>';
}

// ---- 2. Overdue Aging Buckets (0-30 / 31-60 / 60+ days) ----
function computeAging(book, now = B.localDay()){
 const out = {d30: 0, d60: 0, d60plus: 0, total: 0};
 const nowOrd = dayOrd(now);
 for(const l of Object.values(book.state.leases || {})){
  for(const item of l.schedule || []){
   const rem = item.amount - (item.paid || 0);
   if(rem <= 0) continue;
   const gap = nowOrd - dayOrd(item.date);
   if(gap < 0) continue;
   if(gap <= 30) out.d30 += rem;
   else if(gap <= 60) out.d60 += rem;
   else out.d60plus += rem;
   out.total += rem;
  }
 }
 return out;
}

// ---- 3. Per-Property Yield Comparison Table ----
function computeYields(book, year = B.localDay().y){
 const s = book.state;
 const results = [];
 for(const [pid, name] of Object.entries(s.places || {})){
  const meta = s.placeMeta?.[pid] || {};
  const fullVal = s.fullValue?.[pid] ?? (s.owners[pid]?.total ?? s.value[pid] ?? 0);
  const lease = s.leases?.[pid];
  const held = (s.held[pid] || 0) + (s.partnerHeld?.[pid] || 0);
  const collectedYear = book.rows
   .filter(r => ['rent', 'priorRent'].includes(r.kind) && r.property === pid && B.localDay(r.at).y === year)
   .reduce((sum, r) => B.cashAdd(sum, r.amount), 0);
  const annualRent = lease ? lease.monthly * 12 : 0;
  const grossYield = fullVal > 0 && annualRent > 0 ? annualRent * 100 / fullVal : null;
  const effectiveYield = fullVal > 0 && annualRent > 0 ? (held > 0 && fullVal > held ? annualRent * 100 / (fullVal - held) : grossYield) : null;
  const realizedYield = fullVal > 0 ? collectedYear * 100 / fullVal : null;
  results.push({
   propertyId: pid,
   name,
   share: s.owners[pid]?.share ?? 100,
   excluded: !!meta.excludeWealth,
   fullVal,
   held,
   annualRent,
   collectedYear,
   grossYield,
   effectiveYield,
   realizedYield
  });
 }
 return results;
}

// ---- 4. 90-Day Personal Deposit Refund Readiness ----
function computeDepositForecast(book, now = B.localDay()){
 const s = book.state;
 const nowOrd = dayOrd(now);
 const buckets = [0, 0, 0, 0]; // [overdue/no-lease, 1-30, 31-60, 61-90]
 const items = [];
 for(const [pid, name] of Object.entries(s.places || {})){
  const heldMe = s.held[pid] || 0;
  if(heldMe <= 0) continue;
  const lease = s.leases?.[pid];
  const endDate = lease ? (lease.end || B.dueAt(lease, lease.term)) : null;
  const days = endDate ? dayOrd(endDate) - nowOrd : -1;
  if(days > 90) continue;
  const idx = days <= 0 ? 0 : Math.ceil(days / 30);
  buckets[idx] += heldMe;
  items.push({propertyId: pid, name, tenant: lease?.tenant || 'بدون قرارداد فعال', held: heldMe, days, endDate});
 }
 const liquidCash = Object.entries(s.accounts || {})
  .filter(([id]) => !s.investments?.[id] && s.propertyMirror !== id && !s.mergedAccounts?.[id])
  .reduce((n, [id]) => B.cashAdd(n, s.cash[id] || 0), 0);
 return {buckets, items: items.sort((a, b) => a.days - b.days), liquidCash, total90: buckets.reduce((a, b) => a + b, 0)};
}

// ---- 5. Per-Property Toman / USD / 18K Gold ROI ----
function computePropertyRoi(book, pid, prices = {}){
 const s = book.state;
 const meta = s.placeMeta?.[pid] || {};
 const share = s.owners[pid]?.share ?? 100;
 const appraisals = (meta.appraisals || []).slice().sort((a, b) => a.at - b.at);
 const purchase = meta.purchase || book.rows.find(r => r.kind === 'newPlace' && r.id === pid)?.purchase || null;
 const startPoint = purchase ? {at: purchase.at, value: purchase.value, fees: purchase.fees || 0, usdRate: purchase.usdRate || null, goldRate: purchase.goldRate || null, source: 'buy'} : (appraisals.length >= 2 ? appraisals[0] : null);
 const endPoint = appraisals.at(-1) || {at: Date.now(), value: s.fullValue?.[pid] ?? s.value[pid] ?? 0, usdRate: null, goldRate: null, source: 'personal'};
 if(!startPoint || !endPoint || endPoint.value <= 0) return null;
 const startBase = Math.round((startPoint.value + (startPoint.fees || 0)) * share / 100);
 const endShare = Math.round(endPoint.value * share / 100);
 const rowsInPeriod = book.rows.filter(r => r.property === pid && r.at >= startPoint.at && r.at <= endPoint.at);
 const rentNet = rowsInPeriod.filter(r => ['rent', 'priorRent'].includes(r.kind)).reduce((n, r) => B.cashAdd(n, r.diff.income || 0), 0);
 const repairs = rowsInPeriod.filter(r => r.kind === 'repair').reduce((n, r) => B.cashAdd(n, r.diff.expense || 0), 0);
 const tomanGain = (endShare - startBase) + rentNet - repairs;
 const tomanPct = startBase > 0 ? tomanGain * 100 / startBase : null;
 const daysSpan = Math.max(1, B.dayNumber(endPoint.at) - B.dayNumber(startPoint.at));
 const annualizedPct = tomanPct != null && daysSpan >= 30 ? ((Math.pow(Math.max(0.01, (startBase + tomanGain) / startBase), 365 / daysSpan) - 1) * 100) : null;
 const endUsdRate = endPoint.usdRate || prices.USD || null;
 const startUsdRate = startPoint.usdRate || null;
 const usdPct = startUsdRate && endUsdRate ? (((endShare / endUsdRate) / (startBase / startUsdRate) - 1) * 100) : null;
 const endGoldRate = endPoint.goldRate || prices.GOLD18 || null;
 const startGoldRate = startPoint.goldRate || null;
 const goldPct = startGoldRate && endGoldRate ? (((endShare / endGoldRate) / (startBase / startGoldRate) - 1) * 100) : null;
 return {
  fromAt: startPoint.at,
  toAt: endPoint.at,
  fromBuy: startPoint.source === 'buy',
  daysSpan,
  startBase,
  endShare,
  rentNet,
  repairs,
  tomanGain,
  tomanPct,
  annualizedPct,
  startUsdRate,
  endUsdRate,
  usdPct,
  startGoldRate,
  endGoldRate,
  goldPct,
  priceGrowthPct: startPoint.value > 0 ? ((endPoint.value - startPoint.value) * 100 / startPoint.value) : null
 };
}

// ---- 6. Tenant Reminder Inbox & SMS Template ----
function buildReminderSms(book, pid, now = B.localDay()){
 const s = book.state, l = s.leases?.[pid];
 if(!l) return '';
 const todayK = dateKey(now);
 const late = (l.schedule || []).filter(d => dateKey(d.date) <= todayK && d.paid < d.amount);
 const ref = late[0] || (l.schedule || []).find(d => d.paid < d.amount);
 if(!ref) return '';
 const amount = late.length ? late.reduce((n, d) => n + (d.amount - d.paid), 0) : (ref.amount - ref.paid);
 if(!(amount > 0)) return '';
 const months = (late.length ? late : [ref]).map(d => fmtMonthName(d.date)).join('، ');
 const tpl = s.propertyConfig?.smsTemplate || DEFAULT_SMS;
 return tpl
  .replace(/{نام}/g, l.tenant || '')
  .replace(/{ملک}/g, s.places[pid] || '')
  .replace(/{مبلغ}/g, amount.toLocaleString('fa-IR'))
  .replace(/{ماه}/g, months)
  .replace(/{سررسید}/g, fmtJalaliLong(ref.date))
  .replace(/{وضعیت}/g, late.length ? 'شده است' : 'می‌شود');
}

function collectReminders(book, now = B.localDay()){
 const s = book.state;
 const grace = Math.max(0, Math.min(15, s.propertyConfig?.remindDays ?? 2));
 const nowOrd = dayOrd(now);
 const items = [];
 for(const [pid, l] of Object.entries(s.leases || {})){
  const late = (l.schedule || []).filter(d => d.paid < d.amount && nowOrd - dayOrd(d.date) >= grace);
  if(late.length){
   const amt = late.reduce((n, d) => n + (d.amount - d.paid), 0);
   items.push({type:'late', propertyId:pid, propertyName:s.places[pid] || '', tenant:l.tenant, tenantId:l.tenantId || '', amount:amt, count:late.length, days:nowOrd - dayOrd(late[0].date), firstDate:late[0].date});
  }
  const endDate = l.end || B.dueAt(l, l.term);
  const untilEnd = dayOrd(endDate) - nowOrd;
  if(untilEnd <= 30) items.push({type:'renew', propertyId:pid, propertyName:s.places[pid] || '', tenant:l.tenant, tenantId:l.tenantId || '', days:untilEnd, endDate});
 }
 for(const ch of Object.values(s.cheques || {})){
  if(ch.purpose !== 'rent' || !['pending', 'bounced'].includes(ch.status)) continue;
  const cd = B.localDay(ch.due);
  const gap = dayOrd(cd) - nowOrd;
  if(ch.status === 'bounced' || gap <= 7){
   items.push({type:'cheque', chequeId:ch.id, propertyId:ch.property, propertyName:s.places[ch.property] || '', amount:ch.amount, bounced:ch.status === 'bounced', days:gap, date:cd, note:ch.note || ''});
  }
 }
 return items;
}

// ---- 7. RFC 5545 .ics Calendar Export with 09:00 VALARM ----
function icsEsc(str){return String(str || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')}
function ymdFromMs(ts){
 const dt = new Date(ts);
 return dt.getUTCFullYear() + String(dt.getUTCMonth() + 1).padStart(2, '0') + String(dt.getUTCDate()).padStart(2, '0');
}
function buildPropertyICS(book, now = B.localDay()){
 const s = book.state;
 const grace = Math.max(0, Math.min(15, s.propertyConfig?.remindDays ?? 2));
 const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
 const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SarmayePLUS//FA', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:املاک سرمایه پلاس'];
 const nowMs = jalaliToMs(now);
 const horizonMs = nowMs + 366 * 86400000;
 let count = 0;
 const pushEvent = (uid, startMs, summary, desc) => {
  lines.push(
   'BEGIN:VEVENT',
   'UID:' + uid + '@sarmaye-plus',
   'DTSTAMP:' + stamp,
   'DTSTART;VALUE=DATE:' + ymdFromMs(startMs),
   'DTEND;VALUE=DATE:' + ymdFromMs(startMs + 86400000),
   'SUMMARY:' + icsEsc(summary),
   'DESCRIPTION:' + icsEsc(desc),
   'BEGIN:VALARM',
   'ACTION:DISPLAY',
   'DESCRIPTION:' + icsEsc(summary),
   'TRIGGER:PT9H',
   'END:VALARM',
   'END:VEVENT'
  );
  count++;
 };
 for(const [pid, l] of Object.entries(s.leases || {})){
  const pName = s.places[pid] || '';
  for(let i = 0; i < (l.schedule || []).length; i++){
   const d = l.schedule[i];
   if(d.paid >= d.amount) continue;
   const dueMs = jalaliToMs(d.date);
   const alarmMs = dueMs + grace * 86400000;
   if(alarmMs < nowMs - 86400000 || alarmMs > horizonMs) continue;
   pushEvent('rent-' + l.id + '-' + i, alarmMs, 'پیگیری اجاره ' + pName + ' (' + l.tenant + ')', 'مانده: ' + (d.amount - d.paid).toLocaleString('fa-IR') + ' تومان — سررسید ' + fmtJalaliLong(d.date));
  }
 }
 for(const ch of Object.values(s.cheques || {})){
  if(ch.purpose !== 'rent' || ch.status !== 'pending') continue;
  if(ch.due < nowMs - 86400000 || ch.due > horizonMs) continue;
  const pName = s.places[ch.property] || '';
  pushEvent('chq-' + ch.id, ch.due, 'سررسید چک اجاره ' + pName, 'مبلغ: ' + ch.amount.toLocaleString('fa-IR') + ' تومان' + (ch.note ? ' — شماره ' + ch.note : ''));
 }
 lines.push('END:VCALENDAR');
 return {text: lines.join('\r\n'), count};
}

// ---- 8. Branded HTML5 <canvas> PNG Receipt & Annual Statement ----
async function canvasShare(cv, filename, title){
 const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
 if(!blob) throw Error('ساخت تصویر ناموفق بود.');
 if(typeof File !== 'undefined' && navigator.canShare){
  const file = new File([blob], filename, {type: 'image/png'});
  if(navigator.canShare({files: [file]})){
   try{await navigator.share({files: [file], title}); return}
   catch(err){if(err.name === 'AbortError') return}
  }
 }
 const url = URL.createObjectURL(blob);
 const a = document.createElement('a');
 a.href = url; a.download = filename; a.click();
 setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function paperCanvas(h){
 const cv = document.createElement('canvas');
 cv.width = 720; cv.height = h;
 const x = cv.getContext && cv.getContext('2d');
 if(!x) throw Error('این مرورگر ساخت تصویر را پشتیبانی نمی‌کند.');
 x.fillStyle = '#FBFAF6'; x.fillRect(0, 0, 720, h);
 x.fillStyle = '#15243F'; x.fillRect(0, 0, 720, 120);
 x.fillStyle = '#C9A24E'; x.fillRect(0, 120, 720, 4);
 x.direction = 'rtl'; x.textAlign = 'right';
 x.fillStyle = '#F0C75E'; x.font = '800 36px Vazirmatn, sans-serif';
 x.fillText('سرمایه پلاس · املاک', 672, 68);
 x.fillStyle = 'rgba(255,255,255,0.78)'; x.font = '500 18px Vazirmatn, sans-serif';
 x.fillText('رسید و صورت‌حساب رسمی اجاره', 672, 100);
 return {cv, x};
}
function drawKv(x, y, k, v, big = false){
 x.textAlign = 'right'; x.fillStyle = '#6B7589'; x.font = '500 20px Vazirmatn, sans-serif';
 x.fillText(k, 672, y);
 x.textAlign = 'left'; x.fillStyle = '#16202E'; x.font = (big ? '800 32px' : '700 22px') + ' Vazirmatn, sans-serif';
 x.fillText(String(v), 48, y, 360);
 x.textAlign = 'right';
}
async function shareReceipt(rowId){
 const r = all.rows.find(e => e.id === rowId);
 if(!r || !['rent', 'priorRent'].includes(r.kind)) return toast('رسید اجاره پیدا نشد.');
 try{await document.fonts.load('700 22px Vazirmatn'); await document.fonts.load('800 36px Vazirmatn')}catch{}
 const s = all.state, pName = s.places[r.property] || 'ملک', l = s.leases[r.property];
 const tName = l?.tenant || (r.tenant || 'مستأجر');
 const covered = (r.diff?.rentParts || []).map(pt => {
  const item = l?.schedule?.[pt.index];
  return item ? fmtMonthName(item.date) : 'ماه ' + fa(pt.index + 1);
 }).join('، ');
 const periodInfo = l ? B.period(l) : null;
 const {cv, x} = paperCanvas(730);
 x.fillStyle = '#16202E'; x.font = '800 28px Vazirmatn, sans-serif';
 x.fillText('رسید دریافت اجاره', 672, 180);
 let y = 248;
 drawKv(x, y, 'مستأجر', tName); y += 54;
 drawKv(x, y, 'ملک', pName); y += 54;
 drawKv(x, y, 'تاریخ', fmtJalaliLong(B.localDay(r.at))); y += 54;
 drawKv(x, y, 'روش دریافت', PAY_METHODS[r.method || 'transfer'] || 'کارت یا واریز'); y += 54;
 drawKv(x, y, 'بابت ماه', covered || 'اجاره'); y += 68;
 x.strokeStyle = '#E3E6EC'; x.beginPath(); x.moveTo(48, y - 38); x.lineTo(672, y - 38); x.stroke();
 drawKv(x, y, 'مبلغ دریافتی', r.amount.toLocaleString('fa-IR') + ' تومان', true); y += 58;
 drawKv(x, y, 'ماندهٔ سررسیدشدهٔ فعلی', periodInfo ? (periodInfo.arrears > 0 ? periodInfo.arrears.toLocaleString('fa-IR') + ' تومان' : 'تسویه') : '—'); y += 50;
 drawKv(x, y, 'شناسهٔ رسید', r.id.slice(0, 12));
 await canvasShare(cv, 'receipt-' + r.id.slice(0, 8) + '.png', 'رسید دریافت اجاره');
}
async function shareStatement(pid, year){
 const s = all.state, l = s.leases?.[pid];
 if(!l) return toast('قرارداد فعال پیدا نشد.');
 const yTarget = year || B.localDay().y;
 let rows = (l.schedule || []).filter(item => item.date.y === yTarget);
 if(!rows.length) rows = (l.schedule || []).slice(0, 12);
 try{await document.fonts.load('700 22px Vazirmatn'); await document.fonts.load('800 36px Vazirmatn')}catch{}
 const {cv, x} = paperCanvas(340 + rows.length * 46);
 x.fillStyle = '#16202E'; x.font = '800 26px Vazirmatn, sans-serif';
 x.fillText('صورت‌حساب ' + (l.tenant || '') + ' · سال ' + yTarget.toLocaleString('fa-IR',{useGrouping:false}), 672, 178);
 x.fillStyle = '#6B7589'; x.font = '500 19px Vazirmatn, sans-serif';
 x.fillText(s.places[pid] || '', 672, 212);
 let yy = 264;
 x.font = '700 19px Vazirmatn, sans-serif'; x.fillStyle = '#15243F';
 [['سررسید', 672], ['مبلغ', 470], ['پرداخت‌شده', 290], ['مانده', 110]].forEach(([t, px]) => x.fillText(t, px, yy));
 const todayK = dateKey(B.localDay());
 x.font = '500 19px Vazirmatn, sans-serif';
 for(const r of rows){
  yy += 46;
  const rem = r.amount - (r.paid || 0);
  x.fillStyle = rem > 0 && dateKey(r.date) <= todayK ? '#B5412E' : '#16202E';
  [[MONTH_NAMES[r.date.m - 1] + ' ' + r.date.d.toLocaleString('fa-IR',{useGrouping:false}), 672], [r.amount.toLocaleString('fa-IR'), 470], [(r.paid || 0).toLocaleString('fa-IR'), 290], [rem.toLocaleString('fa-IR'), 110]].forEach(([t, px]) => x.fillText(t, px, yy));
 }
 const pInfo = B.period(l);
 yy += 62; x.fillStyle = '#15243F'; x.font = '800 22px Vazirmatn, sans-serif';
 x.fillText('ماندهٔ سررسیدشده: ' + (pInfo.arrears > 0 ? pInfo.arrears.toLocaleString('fa-IR') + ' تومان بدهکار' : 'تسویه'), 672, yy);
 await canvasShare(cv, 'statement-' + yTarget + '.png', 'صورت‌حساب اجاره');
}

// ---- 9. Browser UI Modals ----
function exportICS(){
 const r = buildPropertyICS(all);
 if(!r.count) return toast('سررسید پیش رویی برای افزودن وجود ندارد.');
 const blob = new Blob([r.text], {type: 'text/calendar;charset=utf-8'});
 const url = URL.createObjectURL(blob);
 const a = document.createElement('a');
 a.href = url; a.download = 'sarmaye-amlak-sarresid.ics'; a.click();
 setTimeout(() => URL.revokeObjectURL(url), 4000);
 toast(fa(r.count) + ' سررسید در فایل تقویم ذخیره شد.');
}

function sendReminderSms(pid){
 const l = all.state.leases?.[pid];
 if(!l) return;
 const txt = buildReminderSms(all, pid);
 if(!txt) return toast('این قرارداد بدهی یا سررسید پیش رویی ندارد.');
 const tenant = (l.tenantId && all.state.tenants?.[l.tenantId]) || Object.values(all.state.tenants || {}).find(t => t.name === l.tenant);
 if(tenant?.phone){
  location.href = 'sms:' + tenant.phone + '?&body=' + encodeURIComponent(txt);
 }else{
  navigator.clipboard?.writeText(txt).then(() => toast('شماره ثبت نشده؛ متن پیامک کپی شد.')).catch(() => show('متن پیامک یادآور', '<textarea readonly rows="5">' + esc(txt) + '</textarea>'));
 }
}

function openPlaceEdit(pid){
 const s = all.state, meta = s.placeMeta?.[pid] || {}, owner = s.owners[pid];
 const fullVal = s.fullValue?.[pid] ?? (owner?.total ?? s.value[pid] ?? 0);
 const purchase = meta.purchase || all.rows.find(e => e.kind === 'newPlace' && e.id === pid)?.purchase || null;
 const pDay = purchase ? B.localDay(purchase.at) : null;
 show('ویرایش مشخصات و خرید · ' + places[pid], '<form id="placeEditForm">' +
  '<label>نام ملک<input required name="name" maxlength="48" value="' + esc(s.places[pid]) + '"></label>' +
  '<div class="fieldPair">' +
   select('type', 'نوع ملک', B.propertyTypes, s.propertyTypes[pid] || 'flat') +
   select('usage', 'کاربری', USAGES, meta.usage || '') +
  '</div>' +
  select('mode', 'وضعیت بهره‌برداری', MODES, meta.mode || '') +
  '<div class="fieldPair">' +
   number('area', 'مساحت (متر مربع)', meta.area ? fa(meta.area) : '', true) +
   number('yearBuilt', 'سال ساخت شمسی', meta.yearBuilt ? String(meta.yearBuilt) : '') +
  '</div>' +
  '<label>نشانی<input name="address" maxlength="160" value="' + esc(meta.address || '') + '"></label>' +
  '<label>یادداشت<input name="note" maxlength="200" value="' + esc(meta.note || '') + '"></label>' +
  '<label class="checkLine"><input type="checkbox" name="excludeWealth" ' + (meta.excludeWealth ? 'checked' : '') + '>خارج از سبد دارایی من (فروخته‌شده / صرفاً مدیریتی)</label>' +
  '<details class="mt"><summary>اطلاعات خرید و قیمت هر متر</summary>' +
   number('purchaseValue', 'قیمت کل خرید (تومان)', purchase?.value ? fa(purchase.value) : '') +
   '<label>تاریخ خرید شمسی<input dir="ltr" name="purchaseDate" maxlength="10" placeholder="1400/6/1" value="' + (pDay ? [pDay.y, pDay.m, pDay.d].join('/') : '') + '"></label>' +
   number('purchaseFees', 'هزینه‌های جانبی خرید (تومان)', purchase?.fees ? fa(purchase.fees) : '') +
   '<div id="editBuyPerSqm" class="rt"></div>' +
  '</details>' +
  '<details class="mt"><summary>مالکیت و سهم شراکتی</summary>' +
   number('share', 'درصد سهم من (۱ تا ۱۰۰)', fa(owner?.share ?? 100), true) +
   '<label>نام شریک (در صورت کمتر از ۱۰۰٪)<input name="partner" maxlength="48" value="' + esc(owner?.partner || '') + '"></label>' +
   select('collector', 'دریافت‌کنندهٔ اجاره', {me:'خودم', partner:'شریک'}, owner?.collector || 'me') +
  '</details>' +
  '<p id="problem" class="neg" role="alert"></p>' +
  '<button type="submit" class="primary full mt">ذخیرهٔ مشخصات</button></form>');
 const f = $('#placeEditForm');
 const updSqm = () => {
  const a = Number(Finance.cleanNumText(f.elements.area.value));
  const v = Number(Finance.cleanNumText(f.elements.purchaseValue.value));
  const pm = pricePerSqm(v, a);
  $('#editBuyPerSqm').textContent = pm ? 'قیمت خرید هر متر: ' + money(pm) + ' تومان' : '';
 };
 f.oninput = ev => {formatNumber(ev.target); updSqm()};
 updSqm();
 f.onsubmit = async ev => {
  ev.preventDefault();
  try{
   const v = new FormData(f);
   const rawArea = Finance.cleanNumText(v.get('area') || '');
   const area = rawArea ? Number(rawArea) : null;
   const rawYear = Finance.cleanNumText(v.get('yearBuilt') || '');
   const yearBuilt = rawYear ? Number(rawYear) : null;
   const mode = String(v.get('mode') || '');
   const excludeWealth = f.elements.excludeWealth.checked || mode === 'sold';
   const pvRaw = Finance.cleanNumText(v.get('purchaseValue') || '');
   let purchaseObj;
   if(pvRaw){
    const pd = String(v.get('purchaseDate') || '').trim();
    if(!pd) throw Error('تاریخ خرید را وارد کنید.');
    purchaseObj = {at: parseDay(pd), value: parse(pvRaw), fees: v.get('purchaseFees') ? parse(String(v.get('purchaseFees'))) : 0};
   }else if(purchase) purchaseObj = null;
   const share = Number(Finance.cleanNumText(v.get('share') || '100'));
   if(!Number.isFinite(share) || share <= 0 || share > 100) throw Error('درصد سهم را بین ۱ تا ۱۰۰ وارد کنید.');
   const e = {
    id: crypto.randomUUID(), kind: 'placeMeta', at: atNow(), amount: 0, property: pid,
    name: String(v.get('name')).trim(),
    type: String(v.get('type')),
    usage: String(v.get('usage') || ''),
    mode, address: String(v.get('address') || '').trim(),
    note: String(v.get('note') || '').trim(),
    area, yearBuilt, excludeWealth,
    ...(purchaseObj !== undefined ? {purchase: purchaseObj} : {})
   };
   const prevShare = owner?.share ?? 100;
   const prevPartner = owner?.partner || '';
   const prevCol = owner?.collector || 'me';
   const newPartner = String(v.get('partner') || '').trim();
   const newCol = String(v.get('collector') || 'me');
   if(share !== prevShare || (share < 100 && (newPartner !== prevPartner || newCol !== prevCol))){
    e.owner = share === 100 ? {share: 100} : {share, partner: newPartner, collector: newCol, total: fullVal};
   }
   await save([...record.events, e]);
   render(); propertyDetails(pid); toast('مشخصات ملک ذخیره شد.');
  }catch(err){$('#problem').textContent = err.message}
 };
}

function openPlaceDelete(pid){
 const s = all.state;
 const deps = all.rows.filter(e =>
  !(e.id === pid && e.kind === 'newPlace') &&
  !(e.property === pid && e.kind === 'placeMeta') &&
  (e.property === pid || e.partnerParts?.some(t => t.property === pid) || e.id === pid)
 );
 if(deps.length){
  show('حذف ملک · ' + places[pid],
   '<p>این ملک دارای ' + fa(deps.length) + ' رویداد یا قرارداد وابسته است و برای حفظ سوابق مالی قابل حذف کامل نیست.</p>' +
   '<p class="rt mt">می‌توانید آن را به عنوان «فروخته‌شده / خارج از سبد دارایی» علامت بزنید تا از ارزش کل دارایی خارج شود ولی تاریخچهٔ اجاره‌ها حفظ گردد.</p>' +
   '<button type="button" id="markSoldBtn" class="primary full mt">ثبت به عنوان فروخته‌شده / بایگانی</button>');
  $('#markSoldBtn').onclick = async () => {
   try{
    await save([...record.events, {id: crypto.randomUUID(), kind: 'placeMeta', at: atNow(), amount: 0, property: pid, mode: 'sold', excludeWealth: true}]);
    modal.close(); render(); toast('ملک از سبد فعال خارج شد.');
   }catch(e){toast(e.message)}
  };
  return;
 }
 confirm('حذف ملک · ' + places[pid], 'این ملک هیچ قرارداد یا گردش مالی ندارد و به صورت کامل برگشت داده می‌شود.', async () => {
  const metas = all.rows.filter(e => e.kind === 'placeMeta' && e.property === pid).reverse();
  const at = atNow();
  await save([...record.events, ...metas.map(m => ({id: crypto.randomUUID(), kind: 'reverse', target: m.id, at})), {id: crypto.randomUUID(), kind: 'reverse', target: pid, at}]);
 });
}

function openPlaceRoi(pid){
 const s = all.state, prices = Finance.unitPriceMap();
 const roi = computePropertyRoi(all, pid, prices);
 const meta = s.placeMeta?.[pid] || {};
 const fullVal = s.fullValue?.[pid] ?? s.value[pid] ?? 0;
 const pm = pricePerSqm(fullVal, meta.area);
 const appraisals = (meta.appraisals || []).slice().reverse();
 show('عملکرد و بازده ملک · ' + places[pid],
  '<div class="preview">' +
   row('ارزش کل ملک', money(fullVal) + ' تومان') +
   (pm ? row('ارزش هر متر مربع', money(pm) + ' تومان') : '') +
   row('سهم من', fa(s.owners[pid]?.share ?? 100) + '٪') +
  '</div>' +
  (roi ? '<div class="leaseCard"><h3>' + (roi.fromBuy ? 'از تاریخ خرید' : 'از اولین ارزیابی') + ' · ' + fa(roi.daysSpan) + ' روز</h3>' +
   row('سرمایهٔ مبنا (سهم من)', money(roi.startBase) + ' تومان') +
   row('ارزش فعلی سهم من', money(roi.endShare) + ' تومان') +
   row('رشد قیمت کل ملک', roi.priceGrowthPct != null ? signed(Math.round(roi.priceGrowthPct * 10) / 10) + '٪' : '—') +
   row('خالص اجاره − هزینه‌ها', signed(roi.rentNet - roi.repairs) + ' تومان') +
   row('سود / زیان کل تومانی', signed(roi.tomanGain) + ' تومان') +
   row('بازده کل تومانی', roi.tomanPct != null ? signed(Math.round(roi.tomanPct * 10) / 10) + '٪' : '—') +
   (roi.annualizedPct != null ? row('بازده سالانه‌شده', signed(Math.round(roi.annualizedPct * 10) / 10) + '٪') : '') +
   row('بازده دلاری', roi.usdPct != null ? signed(Math.round(roi.usdPct * 10) / 10) + '٪' : 'ثبت نرخ دلار در شروع/پایان لازم است') +
   row('بازده بر حسب طلای ۱۸', roi.goldPct != null ? signed(Math.round(roi.goldPct * 10) / 10) + '٪' : 'ثبت نرخ طلا در شروع/پایان لازم است') +
  '</div>' : '<p class="rt mt">برای محاسبهٔ بازده، اطلاعات خرید یا حداقل دو ارزیابی با تاریخ متفاوت ثبت کنید.</p>') +
  (appraisals.length ? '<details open class="mt"><summary>سوابق ارزیابی (' + fa(appraisals.length) + ')</summary>' +
   appraisals.map(a => '<div class="preview">' + row(fd(a.at, {dateStyle:'short'}) + ' · ' + (APPRAISAL_SOURCES[a.source] || 'برآورد'), money(a.value) + ' تومان') +
    (a.usdRate ? row('نرخ دلار همان روز', money(a.usdRate)) : '') +
    (a.goldRate ? row('نرخ طلای ۱۸ همان روز', money(a.goldRate)) : '') +
    (a.note ? '<small class="rt">' + esc(a.note) + '</small>' : '') +
   '</div>').join('') + '</details>' : '') +
  link('place:' + pid, 'بازگشت به ملک', 'plain full mt'));
}

function openLeaseEdit(pid){
 const s = all.state, l = s.leases?.[pid];
 if(!l) return;
 const paidCount = l.schedule.reduce((last, d, i) => d.paid > 0 ? i + 1 : last, 0);
 const endOpts = {};
 for(let i = paidCount; i <= l.schedule.length; i++){
  endOpts[i] = i === 0 ? 'پایان قبل از اولین سررسید' : 'تا ماه ' + fa(i) + ' (' + fmtMonthName(l.schedule[i - 1].date) + ')';
 }
 show('ویرایش / پایان زودهنگام قرارداد · ' + places[pid], '<form id="leaseEditForm">' +
  '<label>نام مستأجر<input required name="tenant" maxlength="48" value="' + esc(l.tenant) + '"></label>' +
  number('monthlyRent', 'اجارهٔ ماهانهٔ پرداخت‌نشده‌ها (۰ برای رهن کامل)', fa(l.monthly)) +
  number('deposit', 'ودیعهٔ توافقی (تومان)', fa(l.deposit)) +
  '<label>یادداشت قرارداد<input name="note" maxlength="200" value="' + esc(l.note || '') + '"></label>' +
  '<details class="mt"><summary>پایان زودهنگام قرارداد (حذف ماه‌های آتی)</summary>' +
   '<p class="rt">ماه‌های پس از ماه انتخابی از برنامهٔ اجاره حذف می‌شوند تا امکان تسویه و پایان قرارداد فراهم شود.</p>' +
   select('endCount', 'آخرین ماه قرارداد', {'':'تغییر نکند', ...endOpts}, '') +
  '</details>' +
  '<p id="problem" class="neg" role="alert"></p>' +
  '<button type="submit" class="primary full mt">ذخیرهٔ تغییرات قرارداد</button></form>');
 const f = $('#leaseEditForm');
 f.oninput = ev => formatNumber(ev.target);
 f.onsubmit = async ev => {
  ev.preventDefault();
  try{
   const v = new FormData(f);
   const rawRent = Finance.cleanNumText(v.get('monthlyRent') || '0');
   const monthlyRent = rawRent === '0' ? 0 : parse(rawRent);
   const deposit = v.get('deposit') ? parse(String(v.get('deposit'))) : 0;
   const e = {
    id: crypto.randomUUID(), kind: 'leaseMeta', at: atNow(), amount: 0, property: pid, lease: l.id,
    tenant: String(v.get('tenant')).trim(),
    monthlyRent, deposit,
    note: String(v.get('note') || '').trim(),
    ...(v.get('endCount') !== '' ? {endCount: Number(v.get('endCount'))} : {})
   };
   await save([...record.events, e]);
   render(); propertyDetails(pid); toast('قرارداد به‌روزرسانی شد.');
  }catch(err){$('#problem').textContent = err.message}
 };
}

function openTenants(editId = ''){
 const s = all.state, now = B.localDay();
 const cfg = s.propertyConfig || {remindDays: 2, smsTemplate: ''};
 const list = Object.values(s.tenants || {});
 const editing = editId ? s.tenants?.[editId] : null;
 const reminders = collectReminders(all, now);
 show('مستأجران و یادآوری‌های املاک',
  '<label>جست‌وجوی مستأجر<input id="tenSearch" type="search" placeholder="نام یا شماره تماس"></label>' +
  (reminders.length ? '<details open class="mt"><summary>یادآورهای فعال (' + fa(reminders.length) + ')</summary>' +
   reminders.map(rm => {
    if(rm.type === 'late') return '<div class="preview"><div class="between"><b>معوق · ' + esc(rm.tenant) + '</b><b class="neg">' + money(rm.amount) + '</b></div><small class="captionLine">' + esc(rm.propertyName) + ' · ' + fa(rm.days) + ' روز گذشته</small><div class="actions"><button type="button" class="secondary" data-sms="' + rm.propertyId + '">پیامک یادآور</button><button type="button" class="plain" data-do="form:rent:' + rm.propertyId + '">ثبت اجاره</button></div></div>';
    if(rm.type === 'renew') return '<div class="preview"><div class="between"><b>پایان نزدیک · ' + esc(rm.propertyName) + '</b><small>' + (rm.days <= 0 ? 'سررسید گذشته' : fa(rm.days) + ' روز مانده') + '</small></div><button type="button" class="secondary full mt" data-do="form:renewal:' + rm.propertyId + '">تمدید قرارداد</button></div>';
    return '<div class="preview"><div class="between"><b>' + (rm.bounced ? 'چک برگشتی' : 'سررسید چک') + ' · ' + esc(rm.propertyName) + '</b><b>' + money(rm.amount) + '</b></div><button type="button" class="secondary full mt" data-do="clearCheque:' + rm.chequeId + '">وصول و ثبت اجاره</button></div>';
   }).join('') + '</details>' : '') +
  '<div id="tenList" class="mt">' + (list.map(t => {
   const leases = Object.entries(s.leases || {}).filter(([, l]) => l.tenantId === t.id || l.tenant === t.name);
   return '<div class="preview tenCard" data-q="' + esc((t.name + ' ' + t.phone).toLowerCase()) + '"><div class="between"><b>' + esc(t.name) + '</b><span class="right">' +
    (t.phone ? '<a class="secondary fileButton" href="tel:' + esc(t.phone) + '">تماس</a>' : '') +
    '<button type="button" class="plain" data-ten-edit="' + t.id + '">ویرایش</button></span></div>' +
    (t.phone ? '<small class="captionLine" dir="ltr">' + esc(t.phone) + '</small>' : '') +
    (leases.length ? '<small class="captionLine">قرارداد فعال: ' + leases.map(([pid]) => esc(s.places[pid])).join('، ') + '</small>' : '') +
    (t.note ? '<small class="captionLine">' + esc(t.note) + '</small>' : '') +
   '</div>';
  }).join('') || '<p class="rt">هنوز مستأجری در دفترچه ثبت نشده است.</p>') + '</div>' +
  '<form id="tenForm" class="mt"><h3>' + (editing ? 'ویرایش مستأجر' : 'افزودن مستأجر جدید') + '</h3>' +
   '<label>نام و نام خانوادگی<input required name="name" maxlength="48" value="' + esc(editing?.name || '') + '"></label>' +
   '<div class="fieldPair"><label>شماره موبایل<input name="phone" dir="ltr" inputmode="tel" maxlength="24" placeholder="09..." value="' + esc(editing?.phone || '') + '"></label><label>کد ملی (اختیاری)<input name="nationalId" dir="ltr" inputmode="numeric" maxlength="16" value="' + esc(editing?.nationalId || '') + '"></label></div>' +
   '<label>یادداشت<input name="note" maxlength="200" value="' + esc(editing?.note || '') + '"></label>' +
   '<p id="problem" class="neg" role="alert"></p><button type="submit" class="primary full mt">' + (editing ? 'ذخیرهٔ مستأجر' : 'ثبت مستأجر') + '</button></form>' +
  '<details class="mt"><summary>تنظیمات پیامک یادآور و مهلت (grace days)</summary>' +
   '<form id="propCfgForm">' +
    number('remindDays', 'یادآوری چند روز پس از سررسید (۰ تا ۱۵)', fa(cfg.remindDays ?? 2)) +
    '<label>الگوی پیامک یادآور<textarea name="smsTemplate" rows="3" maxlength="400">' + esc(cfg.smsTemplate || DEFAULT_SMS) + '</textarea></label>' +
    '<small class="rt">متغیرها: {نام} {ملک} {مبلغ} {ماه} {سررسید} {وضعیت}</small>' +
    '<button type="submit" class="secondary full mt">ذخیرهٔ تنظیمات یادآور</button>' +
   '</form></details>');
 $('#tenSearch').oninput = ev => {
  const q = ev.target.value.trim().toLowerCase();
  modal.querySelectorAll('.tenCard').forEach(el => {el.hidden = !!q && !el.dataset.q.includes(q)});
 };
 modal.querySelectorAll('[data-sms]').forEach(b => b.onclick = () => sendReminderSms(b.dataset.sms));
 modal.querySelectorAll('[data-ten-edit]').forEach(b => b.onclick = () => openTenants(b.dataset.tenEdit));
 $('#tenForm').onsubmit = async ev => {
  ev.preventDefault();
  try{
   const v = new FormData(ev.target);
   const e = {
    id: crypto.randomUUID(), kind: 'tenantRecord', at: atNow(), amount: 0,
    tenantId: editing?.id || ('ten_' + crypto.randomUUID().slice(0, 8)),
    name: String(v.get('name')).trim(),
    phone: Finance.normInput(v.get('phone') || '').trim(),
    nationalId: Finance.normInput(v.get('nationalId') || '').trim(),
    note: String(v.get('note') || '').trim()
   };
   await save([...record.events, e]);
   render(); openTenants(); toast('مستأجر ذخیره شد.');
  }catch(err){$('#problem').textContent = err.message}
 };
 $('#propCfgForm').onsubmit = async ev => {
  ev.preventDefault();
  try{
   const v = new FormData(ev.target);
   const remindDays = parse(String(v.get('remindDays') || '2'));
   await save([...record.events, {id: crypto.randomUUID(), kind: 'propertyConfig', at: atNow(), amount: 0, remindDays, smsTemplate: String(v.get('smsTemplate') || '').trim()}]);
   render(); openTenants(); toast('تنظیمات یادآور ذخیره شد.');
  }catch(err){toast(err.message)}
 };
}

function openChequesView(filter = 'open'){
 const allChecks = Object.values(all.state.cheques || {}).sort((a, b) => a.due - b.due);
 const list = filter === 'open' ? allChecks.filter(c => ['pending', 'held', 'bounced'].includes(c.status)) : allChecks;
 show('مدیریت همهٔ چک‌های املاک',
  '<div class="smsTabs">' + [['open', 'چک‌های باز'], ['all', 'همهٔ چک‌ها']].map(([k, l]) => '<button type="button" data-chqf="' + k + '" aria-pressed="' + (k === filter) + '">' + l + '</button>').join('') + '</div>' +
  (list.length ? list.map(ch => {
   const open = ['pending', 'bounced'].includes(ch.status);
   return '<div class="preview">' +
    row((ch.purpose === 'rent' ? 'اجاره' : 'ضمانت') + ' · ' + (places[ch.property] || 'ملک'), money(ch.amount) + ' تومان') +
    row(fd(ch.due, {dateStyle: 'short'}) + (ch.bank ? ' · ' + esc(ch.bank) : ''), chequeStatus[ch.status] || ch.status) +
    (ch.note ? '<small class="captionLine">شماره / شرح: ' + esc(ch.note) + '</small>' : '') +
    '<div class="actions">' +
     (open ? link('clearCheque:' + ch.id, 'وصول و ثبت اجاره', 'primary') : '') +
     (open || ch.status === 'held' ? link('checkState:' + ch.id, ch.status === 'held' ? 'استرداد ضمانت' : ch.status === 'pending' ? 'برگشتی' : 'انتظار وصول', 'secondary') : '') +
     link('chequeEdit:' + ch.id, 'ویرایش چک', 'plain') +
    '</div></div>';
  }).join('') : '<p class="empty">' + (filter === 'open' ? 'چک بازی وجود ندارد.' : 'چکی ثبت نشده است.') + '</p>'));
 modal.querySelectorAll('[data-chqf]').forEach(b => b.onclick = () => openChequesView(b.dataset.chqf));
}

function openChequeEdit(chqId){
 const ch = all.state.cheques?.[chqId];
 if(!ch) return;
 const cleared = ch.status === 'cleared';
 show('ویرایش مشخصات چک', '<form id="chequeEditForm">' +
  (cleared ? '<p class="rt">این چک وصول شده است. فقط نام بانک و شماره/یادداشت قابل ویرایش است.</p>' : '') +
  select('purpose', 'نوع چک', {rent:'اجاره', guarantee:'ضمانت'}, ch.purpose) +
  number('chequeAmount', 'مبلغ (تومان)', fa(ch.amount)) +
  dateInput('due', 'تاریخ سررسید', ch.due) +
  '<label>نام بانک<input name="bank" maxlength="48" value="' + esc(ch.bank || '') + '"></label>' +
  '<label>شماره / یادداشت<input name="note" maxlength="72" value="' + esc(ch.note || '') + '"></label>' +
  '<p id="problem" class="neg" role="alert"></p><button type="submit" class="primary full mt">ذخیرهٔ چک</button></form>');
 const f = $('#chequeEditForm');
 if(cleared){f.elements.purpose.disabled = true; f.elements.chequeAmount.readOnly = true; f.elements.due.readOnly = true}
 f.oninput = ev => formatNumber(ev.target);
 f.onsubmit = async ev => {
  ev.preventDefault();
  try{
   const v = new FormData(f);
   const e = {
    id: crypto.randomUUID(), kind: 'chequeMeta', at: atNow(), amount: 0,
    property: ch.property, cheque: chqId,
    bank: String(v.get('bank') || '').trim(),
    note: String(v.get('note') || '').trim(),
    ...(cleared ? {} : {
     purpose: String(v.get('purpose')),
     chequeAmount: parse(String(v.get('chequeAmount'))),
     due: parseDay(String(v.get('due')))
    })
   };
   await save([...record.events, e]);
   render(); openChequesView(); toast('چک ویرایش شد.');
  }catch(err){$('#problem').textContent = err.message}
 };
}

function openPropertyReport(year = B.localDay().y){
 const aging = computeAging(all);
 const yields = computeYields(all, year);
 const forecast = computeDepositForecast(all);
 show('گزارش تحلیلی املاک · سال ' + fa(year).replace(/٬/g, ''),
  '<div class="actions"><button type="button" class="secondary" id="prPrev">سال قبل</button><button type="button" class="secondary" id="prNext">سال بعد</button></div>' +
  '<section class="preview mt"><h3>سنی‌بندی معوقات اجاره (امروز)</h3>' +
   row('۰ تا ۳۰ روز', money(aging.d30) + ' تومان') +
   row('۳۱ تا ۶۰ روز', money(aging.d60) + ' تومان') +
   row('بیش از ۶۰ روز', '<span class="' + (aging.d60plus > 0 ? 'neg' : '') + '">' + money(aging.d60plus) + ' تومان</span>') +
   row('جمع معوقات', money(aging.total) + ' تومان') +
  '</section>' +
  '<section class="preview mt"><h3>آمادگی بازپرداخت ودیعه (۹۰ روز آینده)</h3>' +
   row('پایان‌یافته / موعد گذشته', money(forecast.buckets[0])) +
   row('۱ تا ۳۰ روز', money(forecast.buckets[1])) +
   row('۳۱ تا ۶۰ روز', money(forecast.buckets[2])) +
   row('۶۱ تا ۹۰ روز', money(forecast.buckets[3])) +
   row('جمع ودیعه‌های ۹۰ روز آینده', money(forecast.total90)) +
   row('موجودی نقد بانکی امروز', money(forecast.liquidCash)) +
   row('مازاد / کسری نقدی', signed(B.cashAdd(forecast.liquidCash, -forecast.total90))) +
  '</section>' +
  '<section class="mt"><h3>مقایسهٔ بازده املاک</h3>' +
   yields.map(y => '<div class="preview"><div class="between"><b>' + esc(y.name) + '</b><small>' + (y.excluded ? 'خارج از سبد' : 'سهم ' + fa(y.share) + '٪') + '</small></div>' +
    row('وصولی سال ' + fa(year).replace(/٬/g, ''), money(y.collectedYear)) +
    row('بازده ناخالص', y.grossYield != null ? fa(Math.round(y.grossYield * 10) / 10) + '٪' : '—') +
    row('بازده مؤثر (پس از کسر ودیعه)', y.effectiveYield != null ? fa(Math.round(y.effectiveYield * 10) / 10) + '٪' : '—') +
    row('بازده تحقق‌یافتهٔ نقدی', y.realizedYield != null ? fa(Math.round(y.realizedYield * 10) / 10) + '٪' : '—') +
   '</div>').join('') +
  '</section>' +
  '<button type="button" class="secondary full mt" data-do="propIcs">افزودن سررسیدها به تقویم گوشی (.ics)</button>');
 $('#prPrev').onclick = () => openPropertyReport(year - 1);
 $('#prNext').onclick = () => openPropertyReport(year + 1);
}

function openRentRetarget(rowId){
 const r = all.rows.find(e => e.id === rowId);
 if(!r || !['rent', 'priorRent'].includes(r.kind)) return;
 const l = all.state.leases?.[r.property];
 if(!l) return toast('قرارداد فعال برای تغییر ماه پیدا نشد.');
 const opts = {};
 l.schedule.forEach((d, i) => {opts[i] = fa(i + 1) + ' · ' + fmtMonthName(d.date) + ' · مانده ' + money(d.amount - d.paid)});
 show('تغییر ماه اجاره', '<form id="retargetForm">' +
  row('مبلغ ثبت‌شده', money(r.amount) + ' تومان') +
  select('dueIndex', 'تخصیص جدید به ماه', opts, String(r.diff?.rentParts?.[0]?.index ?? 0)) +
  '<p id="problem" class="neg" role="alert"></p><button type="submit" class="primary full mt">ذخیرهٔ تخصیص</button></form>');
 $('#retargetForm').onsubmit = async ev => {
  ev.preventDefault();
  try{
   const dueIndex = Number(ev.target.elements.dueIndex.value);
   await save([...record.events, {id: crypto.randomUUID(), kind: 'rentTarget', at: atNow(), amount: 0, property: r.property, lease: l.id, targetId: rowId, dueIndex}]);
   render(); detail(rowId); toast('ماه اجاره تغییر کرد.');
  }catch(err){$('#problem').textContent = err.message}
 };
}

return {USAGES,MODES,APPRAISAL_SOURCES,PAY_METHODS,MONTH_NAMES,MONTH_SHORT,DEFAULT_SMS,STATUS_LABELS,pricePerSqm,leaseStampCells,monthStripHtml,stripLegendHtml,computeAging,computeYields,computeDepositForecast,computePropertyRoi,buildReminderSms,collectReminders,buildPropertyICS,exportICS,shareReceipt,shareStatement,sendReminderSms,openPlaceEdit,openPlaceDelete,openPlaceRoi,openLeaseEdit,openTenants,openChequesView,openChequeEdit,openPropertyReport,openRentRetarget};
})();
if(typeof module !== 'undefined') module.exports = Property;
