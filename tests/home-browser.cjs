'use strict';
// Private loopback only. Generate a fresh encrypted four-book fixture in an empty context.
const {books}=require('./ux23-fixture.cjs'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),http=require('node:http');
const engine=process.env.BROWSER||'chromium',out=process.env.UX_SCREEN_DIR;
const root=path.resolve(__dirname,'..'),types={js:'text/javascript',html:'text/html',css:'text/css',woff2:'font/woff2',png:'image/png',webmanifest:'application/manifest+json'};
const server=http.createServer((q,r)=>{
 const name=q.url.split('?')[0].slice(1)||'index.html',type=types[name.split('.').pop()];
 if(!/^[\w.-]+$/.test(name)||!type||!fs.existsSync(path.join(root,name))){r.writeHead(404);return r.end()}
 r.setHeader('content-type',type);r.end(fs.readFileSync(path.join(root,name)))
});
(async()=>{
 const browser=await require('playwright')[engine].launch(engine==='chromium'&&process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[],pw=crypto.randomUUID();
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const page=await browser.newPage({viewport:{width:390,height:844},locale:'fa-IR',timezoneId:'Asia/Tehran',hasTouch:true,isMobile:true});
 const p=page;
 p.setDefaultTimeout(7500);
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 const click=s=>p.locator(s).first().click(),act=k=>click('[data-do="'+k+'"]:visible');
 const shot=async label=>{if(out){await p.waitForTimeout(140);await p.screenshot({path:path.join(out,engine+'-'+label+'.png'),animations:'disabled'})}};
 const snapshot=()=>p.evaluate(()=>JSON.stringify([record.events,all.summary,all.state,device.getItem(vault.vaultKey)]));
 try{
  await p.goto(url);await p.waitForSelector('#bootNotice',{state:'detached'});
  const fixed=async(m,d)=>{const t=await p.evaluate(day=>Trial.dateOf(day),{y:1405,m,d});await p.clock.setFixedTime(new Date(t))};
  await fixed(3,30);
  const at=Date.UTC(2026,6,16,8),events=[
  {kind:'newAccount',id:'A',amount:2000000,name:'حساب روزمره',at},{kind:'newAccount',id:'B',amount:15500000,name:'حساب دوم',at},{kind:'newPlace',id:'p',amount:3000000000,name:'خانه',type:'res',at},{kind:'loan',id:'ln',name:'خرید',amount:8000000,term:10,principal:70000000,account:'A',start:{y:1405,m:4,d:31},at},
  {kind:'recurring',id:'rule',ruleId:'fee',direction:'expense',name:'شهریه',amount:5000000,day:2,account:'B',at},
  {kind:'expense',id:'paid',amount:5000000,recurringId:'fee',recurringMonth:1405*12+3,account:'B',note:'شهریهٔ تیر',at},
  {kind:'buy',id:'fx',amount:50000,quantity:1000,currency:'USD',account:'B',at},
  {kind:'income',id:'i',amount:700000,account:'A',at},{kind:'expense',id:'e',amount:700000,account:'A',at}];
  await p.evaluate(async({books,pw})=>{await vault.install(pw,books);localStorage.setItem(preference,'blank');launch()},{books:{...books,'studio.practice.2':JSON.stringify({events})},pw});
  await p.evaluate(()=>document.fonts.ready);
  const before=await snapshot(),week=async()=>await p.innerText('.cash250')+' '+await p.innerText('.week246');
  assert.match(await p.innerText('.figure'),/۱۲٬۰۰۰٬۰۰۰/);
  assert.match(await week(),/اولین کمبود · ۲ مرداد/);
  assert.match(await week(),/۱٬۰۰۰٬۰۰۰/);
  assert.match(await week(),/پرداخت‌های ۷ روز آینده\s*۱۳٬۰۰۰٬۰۰۰/);
  assert.match(await week(),/فردا/);
  assert.match(await p.innerText('.projected246'),/شهریه/);
  assert.equal(await p.locator('.projected246[data-do],.projected246 button').count(),0);
  assert((await p.locator('.week246').boundingBox()).y<(await p.locator('.txRecent').boundingBox()).y);
  const last=await p.locator('.week246 .dueRow').first().boundingBox();
  assert(last.y+last.height<(await p.locator('#nav').boundingBox()).y);
  await shot('shortfall');
  assert.match(await p.innerText('.curve248'),/اولین کمبود · ۲ مرداد/);
  await click('.curve248 summary');
  assert.match(await p.innerText('.steps248'),/۴٬۰۰۰٬۰۰۰ تومان/);
  assert.match(await p.innerText('.steps248'),/کسری ۱٬۰۰۰٬۰۰۰ تومان/);
  await click('.curve248 summary');
  await act('liquidity');await p.waitForSelector('#liqForm');
  assert.match(await p.innerText('dialog[open]'),/۱۳٬۰۰۰٬۰۰۰/);
  await act('close');
  await act('eye');assert.equal(await p.locator('.curve248,#month248').count(),0);assert.doesNotMatch(await week(),/شهریه|قسط خرید|کسری|۰۰۰/);
  await act('liquidity');assert.doesNotMatch(await p.innerText('dialog[open]'),/شهریه|خرید|۰۰۰/);
  await act('close');await act('eye');
  await p.evaluate(()=>{localStorage.setItem(displayKey244,JSON.stringify({dues:false}));render()});
  assert.match(await week(),/شهریه/);
  await fixed(3,31);await p.evaluate(()=>render());assert.match(await week(),/امروز/);
  await fixed(4,1);await p.evaluate(()=>render());assert.match(await week(),/معوق/);
  assert.match(await week(),/پرداخت‌های ۷ روز آینده\s*۱۳٬۰۰۰٬۰۰۰/);
  assert(await p.isVisible('.week246 [data-do="recurring:fee"]'));
  assert.equal(await snapshot(),before);
  console.log('PASS 24.6 month rollover, overdue, privacy, no early posting or journal writes');
  await fixed(3,30);
  const due=await p.evaluate(()=>Trial.dateOf({y:1405,m:3,d:31}));
  events.push({kind:'lease',id:'lease',property:'p',tenant:'نمونه',term:3,deposit:0,amount:3000000,start:{y:1405,m:4,d:31},at},
   {kind:'cheque',id:'check',purpose:'rent',lease:'lease',property:'p',amount:3000000,status:'pending',at,due},
   {kind:'recurring',id:'wage',ruleId:'wage',direction:'income',name:'حقوق',amount:4000000,day:31,account:'A',at});
  // Only replace the in-memory rendering fixture. Leave the encrypted test vault intact.
  await p.evaluate(events=>{record={...record,events};render()},events);
  assert.match(await week(),/دریافت مورد انتظار ۷٬۰۰۰٬۰۰۰/);
  assert.match(await week(),/کسری هفته/);
  assert.equal(await p.locator('.week246 .dueRow:visible').count(),2);
  await click('.week246 summary');assert.equal(await p.locator('.week246 .dueRow:visible').count(),5);
  for(const width of [320,390,1440]){
   await p.setViewportSize({width,height:844});
   await p.evaluate(()=>{document.documentElement.classList.add('large244');document.documentElement.dataset.theme='dark'});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await shot('income-'+width);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS expected income, rent cheque deduplication, two-row limit, large dark layouts');
  events.find(e=>e.id==='p').owner={share:60,total:5000000000,partner:'نمونه',collector:'partner'};
  events.push({kind:'recurring',id:'later',ruleId:'later',direction:'income',name:'پاداش',amount:2000000,day:8,account:'A',at});
  events.push({kind:'recurringSkip',id:'skip',ruleId:'later',month:1405*12+3,amount:0,at});
  await p.evaluate(events=>{localStorage.removeItem(displayKey244);record={...record,events};render()},events);
  assert.match(await week(),/دریافت مورد انتظار ۴٬۰۰۰٬۰۰۰/);
  assert.match(await p.textContent('.week246'),/وصول توسط شریک/);
  assert.doesNotMatch(await p.textContent('.week246'),/پاداش/);
  assert.match(await p.innerText('.dues:not(.week246)'),/پاداش/);
  console.log('PASS partner collection and day-nine income stay out of weekly receipts');
  await fixed(3,16);
  const large=[
   {kind:'newAccount',id:'A',amount:12000000,name:'بانک',at},
   {kind:'recurring',id:'r',ruleId:'fee',direction:'expense',name:'شهریه',amount:5_000_000_000_000_000,day:15,account:'A',at}
  ];
  await p.evaluate(events=>{record={...record,events};render()},large);
  assert.match(await p.innerText('.figure'),/۱۲٬۰۰۰٬۰۰۰/);
  assert.match(await week(),/کسری هفته/);
  assert.equal(await p.locator('.plot249').count(),0);
  const original=await snapshot();
  await p.evaluate(()=>Finance.openAiPanel());
  await click('#aiCheck');
  assert.match(await p.innerText('#aiOut'),/بدون پیش‌بینی نقدینگی/);
  await click('#aiDownload');
  const [download]=await Promise.all([p.waitForEvent('download'),click('#aiOut a[download]')]);
  const json=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
  assert.equal(Object.fromEntries(json.Meta).liquidity_status,'out_of_range');
  assert.equal(Object.fromEntries(json.Summary).cash,12000000);
  assert.equal(await snapshot(),original);
  assert.deepEqual(errors,[]);
  console.log('PASS monthly overflow preserves cash, weekly shortfall, local analysis and JSON download');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
