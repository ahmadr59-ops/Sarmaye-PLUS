'use strict';
// Private loopback only. Generate a fresh encrypted single-book fixture in an empty context.
const fs=require('node:fs'),path=require('node:path');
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
  const at=Date.UTC(2026,6,16,8),events=[{id:'A',kind:'newAccount',at:at-32*86400000,amount:20000000,name:'حساب آزمایش'}];
  const add=(kind,category,amount,time=at)=>events.push({kind,id:'e'+events.length,category,amount,at:time,account:'A'});
  add('income','حقوق',38000000,at-31*86400000);add('expense','خانه',10000000,at-31*86400000);
  add('income','حقوق',36000000);add('income','پاداش',12000000);
  add('expense','خانه',15000000);add('expense','خواربار',9000000);add('expense','سفر',4200000);add('expense','درمان',1800000);
  await p.evaluate(async({books,pw})=>{await vault.install(pw,books);localStorage.setItem(preference,'blank');launch()},{books:{'studio.sandbox.1':JSON.stringify({events:[]}),'studio.practice.2':JSON.stringify({events})},pw});
  await p.evaluate(()=>document.fonts.ready);
  const before=await snapshot();
  assert.equal(await p.innerText('#title'),'سرمایه پلاس');
  assert.equal(await p.locator('.book251').count(),0);
  await shot('brand');
  await p.reload();await p.waitForSelector('#loginPass');await p.evaluate(()=>document.fonts.ready);
  await shot('login');
  assert.doesNotMatch(await p.innerText('#login'),/۲۱٫۸|۲۱٫۹|قالب دفتر/);
  assert.equal(await p.locator('#lockDelay').count(),0);
  await p.fill('#loginPass',pw);await click('#login button.primary');await p.waitForSelector('#month248');
  assert.equal(await snapshot(),before);
  const show=es=>p.evaluate(events=>{record={...record,events};render()},es);
  const loan={kind:'loan',id:'ln',name:'خرید',amount:70000000,term:10,principal:600000000,account:'A',start:{y:1405,m:4,d:31},at};
  await show([...events,loan]);await shot('single');
  assert.match(await p.innerText('.cash250'),/۴٬۰۰۰٬۰۰۰/);
  assert.equal(await p.locator('.plot249').count(),0);
  await click('.curve248 summary');assert.match(await p.innerText('.steps248'),/۴٬۰۰۰٬۰۰۰/);
  await show(events.map((e,i)=>i===3?{...e,amount:9000000}:e));
  assert.match(await p.innerText('.compare251'),/۲۸٬۰۰۰٬۰۰۰ تومان مازاد داشتید/);
  assert.match(await p.innerText('#month248'),/هزینه بیشتر از درآمد/);
  await show(events);assert.equal(await snapshot(),before);assert.deepEqual(errors,[]);
  console.log('PASS single book, lock and re-entry, single due day, deficit transition and journal preservation');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
