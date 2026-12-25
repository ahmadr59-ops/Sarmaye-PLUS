/* Recognition returns only structured fields. Pending texts live separately in the device inbox. */
const Messages=(()=>{
 'use strict';
 const plain=s=>s.normalize('NFKC').replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c))
  .replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[٬،]/g,',').replace(/[−–]/g,'-')
  .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/[\u200c\u00a0\t]/g,' ').trim();
 function extract(text){
  const raw=plain(text);
  if(!raw||raw.length>1500||text.length>1500)throw Error('یک پیامک کوتاه وارد کنید.');
  const sensitive=raw.replace(/[\s\u200b-\u200d\ufeffـ\u064b-\u065f]+/g,'').replaceAll('کارمزد','');
  if(/کد(?:تایید|تأیید|ورود|احراز|اعتبارسنجی|فعال|امنیت|یکبار)|احرازهویت|یکبارمصرف|verificationcode|securitycode|passcode|login(code|pin)|one[-]?time|cvv2?|رمز/i.test(sensitive)||
     /رمز|یک\s*بار\s*مصرف|کد تأیید|کد تایید|کد فعال|کد ورود|کد امنیت|پویا|تاییدیه|تأییدیه|نا موفق|عدم موفقیت|انجام نشده|نشد|ناموفق|لغو|برگشت|انجام نشد|مسدود|otp|password/i.test(raw.replaceAll('کارمزد','')))throw Error('پیام رمز، لغو یا عملیات ناموفق قابل ثبت نیست.');
  const rows=raw.split(/\r?\n/).map(l=>l.split(/مانده|موجودی|کارمزد/)[0]).filter(Boolean);
  const body=rows.join('\n').replace(/(^|[\s:])(\d[\d,]*)([+-])(?=\s|$)/gm,'$1$3$2');
  // A purchase description and its debit sentence can refer to the same amount.
  const operation=body.replace(/واریز\s*کننده/g,'').replace(/خرید(?: اینترنتی)? از [^\d\n]+\n(?=[\d,]+\s*(?:ریال|تومان) از حساب شما (?:کسر|برداشت) شد)/g,'');
  const debits=operation.match(/برداشت|خرید|پرداخت|کسر|بدهکار/g)||[],credits=operation.match(/واریز|بستانکار|دریافت وجه/g)||[];
  const marked=[...body.matchAll(/(?:^|[\s:])([+-])\s*(?=\d)/gm)];
  if(debits.length&&credits.length||marked.length>1||debits.length+credits.length>1)throw Error('جهت یا تعداد تراکنش‌ها مبهم است. فقط یک پیامک وارد کنید.');
  const sign=marked[0]?.[1]||body.match(/(?:برداشت|واریز|خرید|پرداخت|مبلغ)([+-])(?=\d)/)?.[1];
  if(sign==='+'&&debits.length||sign==='-'&&credits.length)throw Error('علامت و متن پیام با هم سازگار نیستند.');
  const direction=debits.length||sign==='-'?-1:credits.length||sign==='+'?1:0;
  if(!direction)throw Error('واریز یا برداشت مشخص نیست.');
  const labelled=[...body.matchAll(/(?:برداشت|خرید|پرداخت|کسر|واریز|دریافت وجه|بستانکار|بدهکار|مبلغ(?: تراکنش)?)(?:\s*(?:پول|وجه|قسط))?\s*[:=]?\s*[+-]?\s*([0-9,]+)(?![0-9,./:])\s*(ریال|تومان)?/g)];
  const withUnit=[...body.matchAll(/(?<![\d.,/])([0-9,]+)\s*(ریال|تومان)/g)];
  const signed=body.match(/(?:^|[\s:])[+-]\s*([0-9,]+)(?![0-9,./:])\s*(ریال|تومان)?/m);
  const hit=labelled[0]||withUnit[0]||signed;
  if(labelled.length>1||withUnit.length>1||!hit||withUnit.length&&hit[1]!==withUnit[0][1]||signed&&signed[1]!==hit[1])throw Error('مبلغ تراکنش روشن نیست. مبلغ را همراه با واحد وارد کنید.');
  if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(hit[1]))throw Error('جداکننده‌های مبلغ را بررسی کنید.');
  const value=Number(hit[1].replaceAll(',',''));
  if(!Number.isSafeInteger(value)||value<1)throw Error('مبلغ پیامک معتبر نیست.');
  if(/\d[٫.]\d+\s*(?:ریال|تومان)|\d[ \t]+\d{3}\s*(?:ریال|تومان)/.test(body))throw Error('جداکننده‌های مبلغ را بررسی کنید.');
  const unit=hit[2]||withUnit[0]?.[2]||'';
  if(unit&&/ریال/.test(body)&&/تومان/.test(body))throw Error('واحدهای متناقض در پیامک.');
  const date=raw.match(/(?:^|\D)(1[34]\d{2}|\d{2})[/-](\d{1,2})[/-](\d{1,2})(?!\d)/);
  return {direction,value,unit,day:date?{y:date[1].length===2?(Number(date[1])>=80?1300:1400)+Number(date[1]):Number(date[1]),m:Number(date[2]),d:Number(date[3])}:null};
 }
 // Find an unambiguous amount in the original text, preserving its digits and layout.
 // Never mark a balance, a fee or a different line just because the numbers agree.
 function amountSpan(body,parsed){
  const hits=[];
  let offset=0;
  for(const line of body.split('\n')){
   const prefix=line.split(/مانده|موجود[یي]|کارمزد|كارمزد/)[0];
   for(const hit of prefix.matchAll(/[0-9۰-۹٠-٩]+(?:[,٬،][0-9۰-۹٠-٩]+)*/g)){
    if(Number(plain(hit[0]).replaceAll(',',''))!==parsed.value)continue;
    const before=plain(prefix.slice(0,hit.index)),after=plain(prefix.slice(hit.index+hit[0].length));
    const labeled=/(?:برداشت|خرید|کسر|واریز|پرداخت|وجه|بستانکار|بدهکار|مبلغ|قسط|تراکنش)\s*[:=]?\s*[+-]?$/.test(before);
    const unit=/^[+-]?\s*(ریال|تومان)/.test(after);
    const signed=/[+-]$/.test(before)||/^[+-]/.test(after);
    if(!unit&&!labeled&&!signed)continue;
    hits.push({start:offset+hit.index,end:offset+hit.index+hit[0].length});
   }
   offset+=line.length+1;
  }
  return hits.length===1?hits[0]:null;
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
 function split(text){
  const source=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
  if(!source)return [];
  const chunks=source.split(/^[ \t]*###SMS[ \t]*$/m);
  if(chunks.length===1){
   const blocks=source.split(/\n(?:[ \t]*\n|[ \t]*[-—=_ـ]{3,}[ \t]*\n)+|\n(?=\*\s*بانک\s+[^*\n]+\*)/).map(s=>s.trim()).filter(Boolean);
   const separate=blocks.every(t=>/برداشت|واریز|کسر|خرید|پرداخت|بدهکار|بستانکار|(?:^|[\s:])[+-]\s*\d/m.test(plain(t)));
   return (separate?blocks:[source]).map(body=>({body}));
  }
  const result=chunks[0].trim()?[{body:chunks[0].trim()}]:[];
  for(const block of chunks.slice(1)){
   const lines=block.replace(/^\n/,'').split('\n');
   const first=plain(lines[0]||'');
   let received;
   if(/^(?:19|20)\d{2}-\d\d-\d\d(?:T|\s|$)/.test(first)){
    lines.shift();
    received=Date.parse(first);
    if(!Number.isFinite(received)){result.push({body:''});continue}
   }
   const sender=lines.shift()||'';
   result.push({sender,received,body:lines.join('\n').trim()});
  }
  return result;
 }
 async function analyze(item,localDay){
  const parsed=extract(item.body),raw=plain(item.body);
  const receipt=await fingerprint(item.body);
  if(!parsed.day){
   const md=raw.match(/(?:^|\s|:)(\d\d)\/(\d\d)(?=\s|_|$)/);
   if(md){
    const ref=localDay(item.received),m=+md[1],d=+md[2];
    parsed.day={y:ref.y-Number(m>ref.m||m===ref.m&&d>ref.d),m,d};parsed.inferred=true;
   }else if(item.received){parsed.day=localDay(item.received);parsed.received=true}
  }
  parsed.fee=/کارمزد/.test(raw);
  const ids=[...raw.matchAll(/(?:^|\n|(?:برداشت|کسر|خرید) از |واریز به )\s*(?:شماره *)?(?:حساب|سپرده|کارت)[ \t]*[:#]?[ \t]*([\d*xX.-]*\d{4})(?!\d)/g)];
  const hint=ids.length===1?ids[0][1].slice(-4):'';
  const bank=plain(item.body).split('\n',1)[0].trim();
  const label=/^(?:\*?بانک [آ-ی ]{2,25}\*?|بلوبانک|ویپاد)$/.test(bank)?bank:'';
  const sender=plain(item.sender||'').toLowerCase();
  const rule=hint&&sender&&sender!=='دستی'&&sender.length<=64?await fingerprint(sender+'|'+ids[0][1]):'';
  const clock=raw.match(/(?:^|\D)((?:[01]?\d|2[0-3]):[0-5]\d)(?!\d)/)?.[1]||'';
  const delivery=item.received?await fingerprint(receipt+'|'+sender+'|'+item.received):receipt;
  return {parsed,receipt,delivery,hint,rule,label,clock,installment:/قسط|اقساط/.test(raw)};
 }
 function tomans(parsed){
  try{return convert(parsed,parsed.unit)}catch{return null}
 }
 function bankName(text){
  return plain(text||'').replace(/[ *]/g,'').replace(/^بانک/,'');
 }
 function accountFor(item,accounts,rules,accountMeta={}){
  const ids=Object.keys(accounts),learned=item.rule&&rules[item.rule];
  if(learned&&ids.includes(learned))return learned;
  const bank=bankName(item.label),suffix=item.hint;
  const number=name=>plain(name).match(/(\d{4})\D*$/)?.[1];
  const metaSuffix=k=>{
   const m=accountMeta?.[k];if(!m)return [];
   const out=[];
   if(typeof m.card==='string'&&m.card.length>=4)out.push(m.card.slice(-4));
   if(typeof m.accountNo==='string'&&m.accountNo.replace(/\D/g,'').length>=4)out.push(m.accountNo.replace(/\D/g,'').slice(-4));
   if(typeof m.iban==='string'&&m.iban.length>=4)out.push(m.iban.slice(-4));
   return out;
  };
  const byNumber=suffix?ids.filter(k=>number(accounts[k])===suffix||metaSuffix(k).includes(suffix)):[];
  const byBank=bank.length>=3?ids.filter(k=>bankName(accounts[k]).includes(bank)||(accountMeta?.[k]?.bank&&bankName(accountMeta[k].bank).includes(bank))):[];
  if(byNumber.length&&byBank.length){
   const both=byNumber.filter(k=>byBank.includes(k));
   return both.length===1?both[0]:'';
  }
  if(byNumber.length)return byNumber.length===1?byNumber[0]:'';
  if(byBank.length!==1)return '';
  return suffix&&(number(accounts[byBank[0]])||metaSuffix(byBank[0]).length)?'':byBank[0];
 }
 // Extract ending bank balance from raw SMS text for reconciliation only.
 // Never included in Messages.analyze() output so pending inbox JSON stays clean.
 function extractBalance(text){
  const raw=plain(String(text||''));
  if(!raw)return null;
  const m=raw.match(/(?:مانده|موجودی)(?:\s*(?:حساب|فعلی|نهایی|قابل برداشت|پس از تراکنش))?\s*[:=]?\s*([0-9]+(?:,[0-9]{3})+|[0-9]+)\s*(ریال|تومان)?/);
  if(!m)return null;
  const n=Number(m[1].replaceAll(',',''));
  if(!Number.isSafeInteger(n)||n<0)return null;
  const unit=m[2]||(raw.includes('ریال')&&!raw.includes('تومان')?'ریال':raw.includes('تومان')&&!raw.includes('ریال')?'تومان':'');
  if(!unit)return null;
  return {value:n,unit,tomans:unit==='ریال'?n/10:n};
 }
 function sameDay(d,t){return !!d&&!!t&&d.y===t.y&&d.m===t.m&&d.d===t.d}
 function transferPeer(item,queue,accounts,rules,account,amount,day){
  if(!sameDay(item.parsed.day,day)||item.installment||item.parsed.fee||tomans(item.parsed)!==amount)return null;
  const minutes=s=>{const [h,m]=s.split(':').map(Number);return h*60+m};
  const eligible=queue.filter(x=>!x.installment&&!x.parsed.fee&&sameDay(x.parsed.day,day)&&tomans(x.parsed)===amount);
  const opposite=eligible.filter(x=>x.parsed.direction!==item.parsed.direction&&
   !(x.hint&&x.hint===item.hint)&&(!item.clock||!x.clock||Math.abs(minutes(item.clock)-minutes(x.clock))<=10));
  if(!opposite.length)return null;
  const peer=opposite[0],other=accountFor(peer,accounts,rules);
  if(other===account&&opposite.length===1)return null;
  if(eligible.length!==2||!other||!peer.clock||!item.clock)return {possible:true};
  return {possible:true,other,peer};
 }
 return {extract,extractBalance,amountSpan,convert,fingerprint,candidates,split,analyze,tomans,accountFor,transferPeer,bankName};
})();
if(typeof module!=='undefined')module.exports=Messages;
