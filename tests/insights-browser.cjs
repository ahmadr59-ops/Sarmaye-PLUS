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
  const at=Date.UTC(2026,6,16,8),events=[{id:'A',kind:'newAccount',at:at-32*86400000,amount:20000000,name:'حساب آزمایش'}];
  const add=(kind,category,amount,time=at)=>events.push({kind,id:'e'+events.length,category,amount,at:time,account:'A'});
  add('income','حقوق',38000000,at-31*86400000);add('expense','خانه',10000000,at-31*86400000);
  add('income','حقوق',36000000);add('income','پاداش',12000000);
  add('expense','خانه',15000000);add('expense','خواربار',9000000);add('expense','سفر',4200000);add('expense','درمان',1800000);
  await p.evaluate(async({books,pw})=>{await vault.install(pw,books);localStorage.setItem(preference,'blank');launch()},{books:{...books,'studio.practice.2':JSON.stringify({events})},pw});
  await p.evaluate(()=>document.fonts.ready);
  const before=await snapshot(),panel=()=>p.innerText('#month248');
  assert((await p.locator('#month248').boundingBox()).y<(await p.locator('.cash250').boundingBox()).y);
  assert.match(await panel(),/مازاد ۱۰٬۰۰۰٬۰۰۰ تومان کمتر از ۱ تا ۳۰ خرداد/);
  assert.doesNotMatch(await panel(),/افت|بهبود|تا امروز|≈/);
  assert.deepEqual(await p.locator('.metric250 .track248 i').evaluateAll(nodes=>nodes.map(n=>n.style.width)),['100%','62.5%']);
  const cash=await p.innerText('.cash250');
  await act('month248:pick');
  await p.selectOption('#period250 select:last-of-type','2');await act('month248:apply');
  assert.match(await panel(),/۲۸٬۰۰۰٬۰۰۰/);assert.match(await p.innerText('#categories250'),/خرداد/);
  assert.equal(await p.innerText('.cash250'),cash);
  await act('month248:prev');assert.match(await panel(),/ثبت نشده/);assert(!await p.isVisible('#categories250'));
  await act('month248:today');await click('.info250 summary');
  assert.match(await panel(),/۲۶٫۳٪ بیشتر/);
  assert.match(await panel(),/۱۸٬۰۰۰٬۰۰۰/);
  assert.match(await panel(),/۳۷٫۵٪/);
  assert.equal(await p.locator('.group248:visible').count(),2);
  await click('.info250 summary');await shot('month');if(out)await p.locator('#month248').screenshot({path:path.join(out,engine+'-report.png')});await click('#categories250 summary');assert.equal(await p.locator('.group248:visible').count(),4);
  await act('month248:group:0');await p.waitForSelector('#results .item .value');assert.equal(await p.locator('#results .item').count(),1);
  assert.match(await p.innerText('#results .item .value'),/۱۵٬۰۰۰٬۰۰۰/);await act('close');
  await act('month248:tab:income');await act('month248:group:1');await p.waitForSelector('#results .item .value');assert.match(await p.innerText('#results .item .value'),/۱۲٬۰۰۰٬۰۰۰/);await act('close');
  await act('month248:prev');assert.match(await panel(),/۲۸٬۰۰۰٬۰۰۰/);await act('month248:today');
  await act('month248:expense');await p.waitForSelector('#results .item .value');assert.equal(await p.locator('#results .item').count(),4);await act('close');
  await act('eye');assert.equal(await p.locator('#month248').count(),0);await act('eye');
  for(const width of [320,390,1440]){
   await p.setViewportSize({width,height:900});
   await p.evaluate(()=>{document.documentElement.classList.add('large244');document.documentElement.dataset.theme='dark'});
   await shot('month-'+width);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  assert.equal(await snapshot(),before);assert.deepEqual(errors,[]);
  console.log('PASS month, drill-down, categories, large text, hidden and unchanged journal');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
