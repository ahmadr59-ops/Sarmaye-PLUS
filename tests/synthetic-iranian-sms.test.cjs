'use strict';
const test = require('node:test');
const a = require('node:assert/strict');
const M = require('../messages');
const ref = () => ({y: 1405, m: 10, d: 3});

test('Synthetic installment: short year, party, balance, redaction', async () => {
  const account = '0'.repeat(5) + '4321';
  const sms = 'بانك رفاه\nحساب ' + account + '\nبرداشت 12,345,670-\nبابت تسهیلات کاربر آزمایشی ' + '0'.repeat(19) + '\nمانده 44,444,443\n5/10/02-09:20';
  const res = await M.analyze({body: sms}, ref);
  a.equal(res.parsed.direction, -1);
  a.equal(res.parsed.value, 12345670);
  a.equal(res.parsed.unit, '');
  a.equal(M.convert(res.parsed, 'ریال'), 1234567);
  a.deepEqual(res.parsed.day, {y: 1405, m: 10, d: 2});
  a.equal(res.hint, '4321');
  a.equal(res.label, 'بانک رفاه');
  a.equal(res.clock, '09:20');
  a.equal(res.installment, true);
  a.equal(M.extractParty(sms), 'تسهیلات کاربر آزمایشی');
  a.deepEqual(M.extractBalance(sms, 'ریال'), {value: 44444443, unit: 'ریال', tomans: 4444444.3});
  a.doesNotMatch(JSON.stringify(res), /آزمایشی|44,444,443|0{19}/);
});

test('Synthetic bank formats with short, dotted, split and masked identifiers', async () => {
  const cases = [
    ['بانك رفاه\nحساب #\nواریز 1,200,000+', 1, '5/10/02-09:20'],
    ['بانک ملت\nحساب#\nبرداشت1,200,000', -1],
    ['بانک ملت\nحساب#\nواریز1,200,000', 1, '05/10/02-09:20'],
    ['بانک ملی ایران\nبرداشت:1,200,000\nحساب:#', -1],
    ['بانک ملی\nانتقال: -1,200,000\nسپرده:#', -1, '10/02_09:20'],
    ['*بانک تجارت*\nبرداشت 1,200,000 ریال\nحساب **4321', -1],
    ['بانک صادرات ایران\nحساب #\nمبلغ 1,200,000-', -1],
    ['بانک سپه\nبرداشت از سپرده #\nمبلغ: 1,200,000 ریال', -1],
    ['بانک پاسارگاد\nبرداشت وجه\nسپرده: 000.0000.0000432.1\nمبلغ: 1,200,000 ریال', -1],
    ['بانک سامان\nبرداشت مبلغ 1,200,000 ریال از سپرده 000-000-0000432-1', -1],
    ['بانک پارسیان\nواریز به سپرده 0000-000-000432-1\nمبلغ 1,200,000 ریال', 1],
    ['بانک مسکن\nحساب #\nبرداشت: 1,200,000 ریال', -1, '5/10/02 09:20'],
    ['بانک کشاورزی\nحساب #\nواریز 1,200,000', 1],
    ['بانک قرض الحسنه مهر ایران\nواریز به سپرده #\nمبلغ: 1,200,000 ریال', 1],
    ['بانک قرض الحسنه رسالت\nکسر از سپرده 00.0000432.1\nمبلغ 1,200,000 ریال', -1],
    ['بلوبانک\nخرید از فروشگاه نمونه\n1,200,000 ریال از حساب شما کسر شد.', -1, undefined, ''],
    ['بلوبانک\nانتقال پل\n1,200,000 ریال از حساب شما کسر شد.\nکارمزد: 2,000 ریال', -1, '', ''],
    ['ویپاد\nواریز 1,200,000 ریال به حساب شما', 1, undefined, ''],
    ['بانک آینده\nبرداشت از حساب #\nمبلغ: 1,200,000 ریال', -1],
    ['بانک سامان\nواریز پایا به سپرده 000-000-0000432-1\nمبلغ: 1,200,000 ریال', 1, 'شماره پیگیری: 14051002' + '0'.repeat(8)],
    ['بانک ملت\nانتقال وجه اینترنتی\nبرداشت از حساب #\nواریز به شبا IR' + '0'.repeat(24) + '\nمبلغ: 1,200,000 ریال', -1]
  ];
  for (const [template, direction, time = '1405/10/02 09:20', hint = '4321'] of cases) {
    const body = template.replace('#', '0'.repeat(6) + '4321') + '\nمانده: 9,000,000 ریال\n' + time;
    const result = await M.analyze({body}, ref);
    a.equal(result.parsed.direction, direction, template);
    a.equal(result.parsed.value, 1200000, template);
    a.deepEqual(result.parsed.day, time ? {y: 1405, m: 10, d: 2} : null, template);
    a.equal(result.hint, hint, template);
  }
  a.equal(M.extractParty(cases[15][0]), 'فروشگاه نمونه');
});

test('mixed separator or clock digits cannot bleed into a fake future Jalali date', () => {
  a.deepEqual(M.extract('بانک نمونه\nبرداشت 1000 ریال\n5/10/02-09:20').day, {y: 1405, m: 10, d: 2});
  a.equal(M.extract('بانک نمونه\nبرداشت 1000 ریال\n10/02-09:20').day, null);
  a.equal(M.extract('بانک نمونه\nبرداشت 1000 ریال\n1405/10/31').day, null);
});
