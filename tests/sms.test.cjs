'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const M=require('../messages.js'),B=require('../book.js'),R=require('../sms-inbox.js'),P=require('../protection.js');
const parse=body=>M.analyze({body},B.localDay);
test('legacy iPhone records, CRLF, mixed digits, sender binding and no text retention',async()=>{
 const body='بانک نمونه\nبرداشت ۱۲٬۳۴۵ ریال\nحساب **۱۲۳۴\nمانده ۲۰۰٬۰۰۰ ریال\nشناسه الف';
 const records=M.split('\uFEFF###SMS\r\n2026-03-20T22:00:00Z\r\nTEST\r\n'+body+'\r\n###SMS\n2026-03-20T22:00:00Z\nOTHER\n'+body);
 a.equal(records.length,2);
 const [one,two]=await Promise.all(records.map(x=>M.analyze(x,B.localDay)));
 a.deepEqual(one.parsed.day,{y:1405,m:1,d:1});a.equal(one.hint,'1234');
 a.equal(M.convert(one.parsed,'ریال'),1234.5);
 a.equal(one.receipt,two.receipt);a.notEqual(one.rule,two.rule);
 a.equal(one.receipt,await M.fingerprint(body.replace('۱۲٬۳۴۵','١٢٣٤٥')));
 a.doesNotMatch(JSON.stringify(one),/شناسه|TEST|مانده/);
 a.equal((await parse('برداشت ۲۵ تومان\nبه کارت ۶۰۳۷****۱۱۱۱')).hint,'');
});
test('recognizes legacy statements and does not confuse fee or balance for amount',()=>{
 for(const [body,expected] of [
 ['خرید از فروشگاه\n۱,۲۵۰,۰۰۰ ریال از حساب شما کسر شد.\nموجودی: ۸,۵۰۰,۰۰۰ ریال',-125000],
 ['خرید اینترنتی از فروشگاه\n۲۸۵,۰۰۰ تومان از حساب شما برداشت شد',-285000],
 ['واریز به سپرده: 111111111\nمبلغ: 15,000,000 ریال\nواریزکننده: نمونه',1500000],
 ['کسر از حساب: 750,000 ریال\nمانده: 500 ریال',-75000],
 ['برداشت3,512,470 ریال',-351247],['خرید ۱۲۳۴۵ ریال\nکارمزد ۲۰۰ ریال',-1234.5],
 ['حساب **۱۲۳۴\n۲,۵۰۰+ ریال',250],['-۵۰۰ تومان',-500]
 ]){
  const info=M.extract(body);a.equal(M.convert(info,info.unit)*info.direction,expected);
 }
 a.equal(M.split('برداشت ۱۰ تومان\n\nواریز ۱۲ ریال').length,2);
 a.equal(M.split('برداشت ۱۰ تومان\n\nمانده ۱۲۰ تومان').length,1);
 a.throws(()=>M.convert(M.extract('برداشت 12345'),''));
});
test('rejects OTP even with amount, failures, multiple flows and misleading units',()=>{
 for(const t of ['رمز پویا خرید ۲۰۰ تومان','کد تایید برداشت ۲ تومان','مانده ۱۲۳ تومان','واریز ناموفق ۱۰۰ ریال','برداشت ۱۰ تومان\nواریز ۱۰ تومان','برداشت+۱۲۳۴ تومان','واریز ۲,۰۰ ریال','برداشت ۲٫۵۰۰ تومان','برداشت ۲۵ تومان مبلغ ۱۰۰ ریال','برداشت ۱۲ ریال و ۲ تومان'])a.throws(()=>M.extract(t),undefined,t);
});
test('explicit transaction date wins, short dates use receipt year at Nowruz',async()=>{
 const ref=()=>({y:1405,m:1,d:1});
 for(const [printed,year] of [['12/29',1404],['01/01',1405],['۹۹/۰۳/۲۵',1399],['۱۴۰۳/۰۵/۰۱',1403]]){
  const e=await M.analyze({body:'واریز ۱۲ ریال\n'+printed,received:1},ref);a.equal(e.parsed.day.y,year);
 }
});
test('local inbox is bound to its book and not included in exported journal',async()=>{
 const {session}=await P.create('shortcuts demo!',{}),secret=crypto.randomUUID();
 const box=await P.sealInbox(session,'a',{secret});
 a.equal((await P.openInbox(session,'a',box)).secret,secret);
 await a.rejects(P.openInbox(session,'b',box));
 a.ok(!JSON.stringify(box).includes(secret));
 a.deepEqual((await P.unlock('shortcuts demo!',await P.pack(session,{}))).books,{});
});
test('no public app, traversal, URL, classic credential or cross-origin request',()=>{
 const token='github_pat_'+'x'.repeat(30);
 for(const repo of ['a/Sarmaye-PLUS','a/Sarmaye-APP','foo/..','foo/bar/baz','foo/b?c','https://example.org','user/b#c','foo/a%2Fb'])a.throws(()=>R.validate({repo,token}));
 a.throws(()=>R.validate({repo:'a/b',token:'basic'}));
});
test('bounded read-only batches, unsafe paths ignored, gaps visible and revocation stops pulls',async t=>{
 const cfg={repo:'a/private',token:'github_pat_'+'x'.repeat(30)};
 const stop=new AbortController(),dir='d'.repeat(40),sha=n=>n.toString(16).padStart(40,'0');
 const files=Array.from({length:42},(_,i)=>({sha:sha(i+1),type:'blob',path:i+'.txt',mode:'100644',size:1}));
 let truncated=false,failFirst=false;
 const requests=[];
 t.mock.method(globalThis,'fetch',async(url,opt)=>{
  requests.push([url,opt]);
  const path=url.split('/').at(-1);
  if(failFirst&&files.slice(2).some(f=>f.sha===path))throw Error('offline');
  const json=path==='private'?{full_name:cfg.repo,private:true,default_branch:'main'}:path==='main'?{truncated,tree:[{path:'sms',type:'tree',sha:dir}]}:path===dir?{truncated:false,tree:[...files,{...files[0],mode:'120000'},{...files[0],size:131073}]}:{sha:path,size:1,encoding:'base64',content:'YQ=='};
  return {ok:true,json:async()=>json};
 });
 const seen=new Set(),read=()=>R.read(cfg,id=>seen.has(id),stop.signal,async f=>seen.add(f.id));
 const first=await read();a.equal(first.failed,2);a.equal(first.more,2);a.equal(seen.size,40);
 await read();a.equal(seen.size,42);
 a.ok(requests.every(([url,opt])=>url.startsWith('https://api.github.com/repos/a/private')&&opt.cache==='no-store'&&opt.redirect==='error'&&!opt.method));
 seen.clear();failFirst=true;
 const failed=await read();a.equal(failed.retry.length,40);
 await R.read(cfg,id=>seen.has(id),stop.signal,async f=>seen.add(f.id),failed.retry);
 a.equal(seen.size,2);
 truncated=true;await a.rejects(read());const n=requests.length;
 stop.abort();await a.rejects(read());a.equal(requests.length,n);
});
test('units stay explicit and account suggestions require unambiguous evidence',async()=>{
 a.equal(M.tomans(M.extract('واریز ۲٬۱۵۰٬۰۰۰٬۰۰۱ ریال')),215000000.1);
 a.equal(M.tomans(M.extract('برداشت ۱۲۳۴۵ ریال')),1234.5);
 a.equal(M.tomans(M.extract('واریز ۱۰۰۱ تومان')),1001);
 a.equal(M.tomans(M.extract('برداشت ۱۲۳۴۵')),null);
 const item={hint:'4321',label:'*بانک تجارت*',rule:'saved'};
 const ac={a:'تجارت ۴۳۲۱',b:'بانک تجارت ۱۲۳۴'};
 a.equal(M.accountFor(item,ac,{}),'a');
 a.equal(M.accountFor(item,{...ac,c:'تجارت ۴۳۲۱'},{}),'');
 a.equal(M.accountFor(item,{a:'ملی ۴۳۲۱',b:'تجارت ۱۱۱۱'},{}),'');
 a.equal(M.accountFor(item,{a:'تجارت ۱۱۱۱'},{}),'');
 a.equal(M.accountFor(item,ac,{saved:'b'}),'b');
});
test('pair only unique opposite amounts in a narrow window, without fees or installment flags',async()=>{
 const src=await parse('برداشت ۱۰۱ ریال\nحساب **۱۲۳۴\n۱۴۰۵/۲/۳ ۱۰:۰۵');
 const dest=await parse('واریز ۱۰۱ ریال\nحساب **۴۳۲۱\n۱۴۰۵/۲/۳ ۱۰:۰۸');
 const pair=(x,extra=[])=>M.transferPeer(src,[src,x,...extra],{a:'یک ۱۲۳۴',b:'دو ۴۳۲۱'},{},'a',10.1,src.parsed.day);
 a.equal(pair(dest).other,'b');a.equal(pair(dest,[dest]).other,undefined);
 for(const candidate of [{clock:'10:19'},{installment:true},{hint:'1234'},{parsed:{...dest.parsed,fee:true}},{parsed:{...dest.parsed,value:100}},{parsed:{...dest.parsed,direction:-1}}])a.equal(pair({...dest,...candidate}),null);
});
test('19.1 highlights only the transaction span in original SMS digits and preserves line breaks',()=>{
 for(const [body,digits] of [
  ['بانک نمونه\nبرداشت ۱۲٬۳۴۵ ریال\nمانده ۱۲٬۳۴۵ ریال\nکارمزد ۱۲٬۳۴۵ ریال','۱۲٬۳۴۵'],
  ['پرداخت قسط ١٢٣ تومان\nحساب **۱۲۳۴','١٢٣'],
  ['واریز به سپرده: 111111111\nمبلغ: 15,000,000 ریال\nواریزکننده: نمونه','15,000,000'],
  ['خرید از فروشگاه\n۱,۲۵۰,۰۰۰ ریال از حساب شما کسر شد.\nموجودی: ۸,۵۰۰,۰۰۰ ریال','۱,۲۵۰,۰۰۰'],
  ['حساب **۱۲۳۴\n۲,۵۰۰+ ریال','۲,۵۰۰'],['برداشت3,512,470 ریال','3,512,470']
 ]){
  const {start,end}=M.amountSpan(body,M.extract(body));
  a.equal(body.slice(start,end),digits);a.equal(start,body.indexOf(digits));
 }
 a.equal(M.amountSpan('مانده ۱۰۰ تومان\nکارمزد ۱۰۰ تومان',{value:100}),null);
});
test('19.1 rejects authentication texts before they can enter pending storage',async()=>{
 for(const secret of ['رمز پویا','کد‌ ورود','کد احراز هویت','کد اعتبارسنجی','کد تایید','CVV2','verification code','passcode','OTP'])
  await a.rejects(parse('واریز ۱۲۳۴ ریال\n'+secret+' 123456'));
});
