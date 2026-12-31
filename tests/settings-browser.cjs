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
 const group=k=>click('[data-group='+k+'] summary');
 const dialog=k=>p.locator('dialog[open] '+k);
 const close=async()=>{await click('dialog[open] [data-do=close]');await p.waitForFunction(()=>!modal.open&&!history.state?.detail24)};
 const shot=async label=>{if(out){await p.waitForTimeout(140);await p.screenshot({path:path.join(out,engine+'-'+label+'.png'),animations:'disabled'})}};
 const snapshot=()=>p.evaluate(()=>JSON.stringify([record.events,all.summary,all.state,device.getItem(vault.vaultKey)]));
 try{
  await p.goto(url);await p.waitForSelector('#bootNotice',{state:'detached'});
  await p.evaluate(async({books,pw})=>{await vault.install(pw,books);localStorage.setItem(preference,'blank');launch()},{books,pw});
  await p.evaluate(()=>document.fonts.ready);const initial=await snapshot();
  await act('page:more');assert.equal(await p.locator('.group245').count(),6);
  assert.equal(await p.locator('[data-do=shortcutSettings],#homeChoices').count(),0);
  await shot('settings');await act('books251');await p.waitForSelector('#manager252');await act('nameBook');
  await p.fill('#nameBook242 input','خانواده');await click('#nameBook242 button');
  await p.waitForFunction(()=>!modal.open&&!history.state?.detail24);
  await p.waitForSelector('#notice',{state:'hidden',timeout:4500});await shot('books');await act('backups');await shot('backups');assert.match(await dialog('.backup245').innerText(),/خانواده/);
  await click('#makeFile');assert.match(await dialog('.scope245').innerText(),/فقط خانواده · دفتر شخصی/);await close();
  await act('backups');await click('#makeAll');const scope=await dialog('.scope245').innerText();
  for(const name of ['خانواده','دفتر بازیابی‌شده','دفتر نمونه','نمونهٔ ذخیره‌شده'])assert(scope.includes(name),scope);
  await close();await act('backups');await click('#cloudBackup');await p.fill('#currentPass',pw);
  await click('#accessForm button[type=submit]');await p.waitForSelector('#cgUpload');
  assert.equal(await p.locator('#cgPause').count(),0);assert.match(await dialog('.scope245').innerText(),/خانواده/);
  await p.fill('#cgRepo','demo/test');assert.match(await p.innerText('#ghStatus245'),/ثبت نشده/);await shot('cloud');await close();
  console.log('PASS book identity, single/all file scope and manual cloud controls');
  await group('security');await act('security');assert(!await p.isVisible('#enableDirect'));await shot('security');
  await click('.advanced245 summary');assert(await p.isVisible('#enableDirect'));await close();
  await group('appearance');await p.focus('[data-do="theme:dark"]');await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.do),'theme:dark');await shot('theme');
  await act('displayOptions');await p.check('#display244 [name=exact]');await p.goBack();await p.waitForSelector('#ask245');
  await click('#ask245 button.primary');assert(await p.isChecked('[name=exact]'));await p.keyboard.press('Escape');
  await click('#ask245 .secondary');await p.waitForFunction(()=>page==='more'&&!modal.open&&!history.state?.detail24);
  await act('displayOptions');assert(!await p.isChecked('[name=exact]'));await p.selectOption('#display244 select','10');await shot('preview');
  await click('#defaults245');assert.equal(await p.inputValue('#display244 select'),'3');
  await p.check('#display244 [name=large]');await click('#display244 button[type=submit]');await p.waitForFunction(()=>!modal.open&&!history.state?.detail24);
  assert(await p.isVisible('html.large244'));await act('alertOptions');await close();
  await group('data');await act('smsSetup245');await p.waitForSelector('#dialogTitle');await close();
  await act('eye');await act('smsSetup245');assert(!await p.isVisible('dialog[open]'));
  assert.doesNotMatch(await p.innerText('.settings245'),/خانواده/);await act('eye');
  await group('install');await act('offline');await p.waitForSelector('#offlineState');await shot('offline');await close();
  console.log('PASS keyboard, unsaved edits, history, defaults, SMS and installation');
  await act('page:home');await act('page:more');
  for(const w of [320,390,1440]){
   await p.setViewportSize({width:w,height:w===320?680:900});
   await p.evaluate(w=>document.documentElement.style.fontSize=w===320?'200%':'',w);
   await shot('width'+w);
   for(const k of ['books','security','data','appearance','install']){
    if(k==='books'){await act('books251');await p.waitForSelector('#manager252');assert(await p.evaluate(()=>modal.scrollWidth<=modal.clientWidth+1));await close()}else await group(k);await p.waitForTimeout(100);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'layout '+w+' '+k);
   }
   await act('page:home');await act('page:more');
  }
  assert.equal(await snapshot(),initial);assert.deepEqual(errors,[]);
  console.log('PASS layouts, large text, unchanged encrypted journal and balances');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
