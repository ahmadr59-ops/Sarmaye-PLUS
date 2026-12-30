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
  {kind:'newAccount',id:'A',amount:2000000,name:'حساب روزمره',at},{kind:'newAccount',id:'B',amount:21567890,name:'حساب دوم',at},{kind:'newPlace',id:'p',amount:3000000000,name:'خانه',type:'res',at},{kind:'loan',id:'ln',name:'خرید',amount:8000000,term:10,defaultAccount:'A',principal:70000000,account:'A',start:{y:1405,m:4,d:31},at},
  {kind:'recurring',id:'rule',ruleId:'fee',direction:'expense',name:'شهریه',amount:5000000,day:2,account:'B',at},
  {kind:'expense',id:'paid',amount:5000000,recurringId:'fee',recurringMonth:1405*12+3,account:'B',note:'شهریهٔ تیر',at},
  {kind:'buy',id:'fx',amount:50000,quantity:1000,currency:'USD',account:'B',at},
  {kind:'income',id:'i',amount:700000,account:'A',at},{kind:'expense',id:'e',amount:700000,account:'A',at}];
  await p.evaluate(async({books,pw})=>{await vault.install(pw,books);localStorage.setItem(preference,'blank');launch()},{books:{...books,'studio.practice.2':JSON.stringify({events})},pw});
  await p.evaluate(()=>document.fonts.ready);
  const before=await snapshot(),hero=()=>p.innerText('.cash250');
  assert.match(await hero(),/۵٬۰۶۷٬۸۹۰/);
  assert.doesNotMatch(await hero(),/پوشش کامل/);
  assert.match(await p.innerText('.warn249'),/۶٬۰۰۰٬۰۰۰/);
  await shot('account');
  await click('.warn249 [data-do="account:A"]');await p.waitForSelector('dialog[open]');
  assert.match(await p.innerText('dialog[open]'),/حساب روزمره/);await act('close');
  await click('.warn249 [data-do="form:transfer"]');await p.waitForSelector('dialog[open] form');await act('close');
  await act('eye');
  assert.equal(await p.locator('.warn249,.dot249,.net248').count(),0);
  assert.doesNotMatch(await p.innerText('.dailyHome'),/حساب روزمره|۶٬۰۰۰٬۰۰۰|کسری/);
  await act('eye');assert.equal(await snapshot(),before);
  // Only the in-memory fixture changes. Multiple installments from the same account share one warning.
  const replace=async es=>p.evaluate(events=>{record={...record,events};render()},es);
  const loans=events.map(e=>e.id==='A'?{...e,amount:9000000}:e);
  await replace(loans);assert.equal(await p.locator('.warn249').count(),0);
  await replace([...loans,{...loans.find(e=>e.id==='ln'),id:'ln2',name:'دوم'}]);
  assert.match(await p.innerText('.warn249'),/۷٬۰۰۰٬۰۰۰/);
  await replace(events.map(e=>e.id==='ln'?{...e,start:{y:1405,m:2,d:20}}:e));
  assert.match(await p.innerText('.week246 h2'),/معوق/);
  await replace(events.map(e=>e.id==='B'?{...e,amount:11400000}:e));
  assert.match(await hero(),/۳۱ تیر/);
  await shot('short');
  assert(!await p.isVisible('.first249'));await click('.curve248 summary');
  await p.locator('.first249').press('Enter');
  assert.match(await p.innerText('.picked249'),/کسری ۱۰۰٬۰۰۰/);
  await click('.dot249:last-child');
  assert.match(await p.innerText('.picked249'),/کسری ۵٬۱۰۰٬۰۰۰/);
  await click('.curve248 summary');
  await p.setViewportSize({width:1440,height:960});
  assert((await p.locator('.txRecent').boundingBox()).x<(await p.locator('.dailyHero').boundingBox()).x);
  await shot('desktop');
  await replace(events);
  assert.equal(await snapshot(),before);assert.deepEqual(errors,[]);
  console.log('PASS assigned account and aggregate, transfer and masking, overdue, exact RTL chart details and desktop layout');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
