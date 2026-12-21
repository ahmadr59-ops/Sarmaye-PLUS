/* Parse one pasted synthetic message locally. The text never goes in the journal. */
const Messages=(()=>{
 'use strict';
 const plain=s=>s.normalize('NFKC').replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c))
  .replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[٬،]/g,',').replace(/[−–]/g,'-')
  .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/[\u200c\u00a0\t]/g,' ').trim();
 function extract(text){
  const raw=plain(text);
  if(!raw||raw.length>1500)throw Error('یک پیامک آزمایشی کوتاه وارد کنید.');
  if(/رمز|یکبار مصرف|کد تأیید|کد تایید|ناموفق|لغو|برگشت|انجام نشد|مسدود|otp|password/i.test(raw))throw Error('پیام رمز، لغو یا عملیات ناموفق قابل ثبت نیست.');
  const rows=raw.split(/\r?\n/).map(l=>l.split(/مانده|موجودی|کارمزد/)[0]).filter(Boolean);
  const body=rows.join('\n');
  const debits=body.match(/برداشت|خرید|پرداخت|کسر|بدهکار/g)||[],credits=body.match(/واریز|بستانکار/g)||[];
  const marked=[...body.matchAll(/(?:^|[\s:])([+-])\s*(?=\d)/gm)];
  if(debits.length&&credits.length||marked.length>1||debits.length+credits.length>1)throw Error('جهت یا تعداد تراکنش‌ها مبهم است. فقط یک پیامک وارد کنید.');
  const sign=marked[0]?.[1];
  if(sign==='+'&&debits.length||sign==='-'&&credits.length)throw Error('علامت و متن پیام با هم سازگار نیستند.');
  const direction=debits.length||sign==='-'?-1:credits.length||sign==='+'?1:0;
  if(!direction)throw Error('واریز یا برداشت مشخص نیست.');
  const labelled=[...body.matchAll(/(?:برداشت|خرید|پرداخت|کسر|واریز|بستانکار|بدهکار|مبلغ(?: تراکنش)?)(?:\s*(?:پول|وجه|قسط))?\s*[:=]?\s*[+-]?\s*([0-9,]+)(?![0-9,./:])\s*(ریال|تومان)?/g)];
  const withUnit=[...body.matchAll(/(?<![\d.,/])([0-9,]+)\s*(ریال|تومان)/g)];
  const signed=body.match(/(?:^|[\s:])[+-]\s*([0-9,]+)(?![0-9,./:])\s*(ریال|تومان)?/m);
  const hit=labelled[0]||withUnit[0]||signed;
  if(labelled.length>1||withUnit.length>1||!hit||withUnit.length&&hit[1]!==withUnit[0][1]||signed&&signed[1]!==hit[1])throw Error('مبلغ تراکنش روشن نیست. مبلغ را همراه با واحد وارد کنید.');
  if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(hit[1]))throw Error('جداکننده‌های مبلغ را بررسی کنید.');
  const value=Number(hit[1].replaceAll(',',''));
  if(!Number.isSafeInteger(value)||value<1)throw Error('مبلغ پیامک معتبر نیست.');
  const unit=hit[2]||withUnit[0]?.[2]||'';
  const date=raw.match(/(?:^|\D)(1[34]\d{2}|\d{2})[/-](\d{1,2})[/-](\d{1,2})(?!\d)/);
  return {direction,value,unit,day:date?{y:date[1].length===2?1400+Number(date[1]):Number(date[1]),m:Number(date[2]),d:Number(date[3])}:null};
 }
 function convert(info,unit){
  if(!['ریال','تومان'].includes(unit))throw Error('واحد مبلغ را مشخص کنید.');
  if(unit==='ریال'&&(!Number.isSafeInteger(info.value)||info.value/10*10!==info.value))throw Error('مبلغ خارج از محدوده است.');
  return info.value/(unit==='ریال'?10:1);
 }
 async function fingerprint(text){
  const key=plain(text).replace(/(?<=\d),(?=\d)/g,'').replace(/\s+/g,'');
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key));
  return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('');
 }
 function candidates(rows,account,flow){
  return rows.filter(r=>(r.account===account&&r.diff.flow===flow)||(r.kind==='transfer'&&r.to===account&&r.amount===flow)).reverse();
 }
 return {extract,convert,fingerprint,candidates};
})();
if(typeof module!=='undefined')module.exports=Messages;
