'use strict';
// Private loopback only. Restore encrypted fixtures in empty browser contexts.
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
 const browser=await require('playwright')[engine].launch(engine==='chromium'&&process.env.CHROME?{executablePath:process.env.CHROME}:{}),pw=crypto.randomUUID();
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const url='http://127.0.0.1:'+server.address().port+'/';
const {books}=require('./ux23-fixture.cjs');
const codec=require('../protection.js');
const personal='studio.practice.2',imported='studio.plus.import.1';
const empty=JSON.stringify({events:[]});
const errors=[];
try{
 for(const mode of ['both','import','personal']){
  const p=await browser.newPage({viewport:{width:390,height:844},locale:'fa-IR',timezoneId:'Asia/Tehran',hasTouch:true,isMobile:true});
  p.setDefaultTimeout(13000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const click=s=>p.locator(s).first().click(),act=k=>click('[data-do="'+k+'"]:visible');
  const shot=async label=>{if(out){await p.waitForTimeout(140);await p.screenshot({path:path.join(out,engine+'-'+label+'.png'),animations:'disabled'})}};
  const bundle={...books};
  if(mode==='import')bundle[personal]=empty;
  if(mode==='personal')delete bundle[imported];
  const file={name:'all.json',mimeType:'application/json',buffer:Buffer.from((await codec.create(pw,bundle)).text)};
  const read=()=>p.evaluate(()=>Object.fromEntries(['studio.practice.2','studio.sandbox.1',vault.plusKey(false),vault.plusKey(true)].map(k=>[k,vault.current(k)]).filter(([,v])=>v!==null)));
  const submit=()=>click('dialog #accessForm [type=submit]');
  const back=async()=>{await act('close');await p.waitForFunction(()=>!modal.open)};
  const menu=async()=>{if(!await p.isVisible('[data-do=books251]'))await act('page:more');await act('books251');await p.waitForSelector('#manager252')};
  const upload=async()=>{
   await act('page:more');await act('backups');await click('#readFile');await p.setInputFiles('#fileInput',file);await p.fill('#currentPass',pw);await submit();await p.waitForSelector('#recover0',{state:'attached'});
  };
  const again=async()=>{await p.reload();await p.fill('#loginPass',pw);await click('#login button.primary');await p.waitForSelector('#view:visible')};
  await p.goto(url);await p.waitForSelector('#bootNotice',{state:'detached'});
  await upload();await click('#restoreAll');
  if(mode==='both'){
   assert.equal(await p.locator('[name=main252]').count(),2);
   assert.equal(await p.locator('[name=main252]:checked').count(),0);
   await click('[name=main252][value="0"]');await shot('choice');
  }else assert.equal(await p.locator('[name=main252]').count(),0);
  await p.fill('#passOne',pw);await p.fill('#passTwo',pw);await submit();await p.waitForSelector('.restoreSummary');
  assert.equal(await p.evaluate(()=>key),mode==='import'?imported:personal);
  assert.deepEqual(await read(),bundle);
  if(mode!=='both'){
   assert.equal(await p.locator('#title .book251').count(),0);
   assert.doesNotMatch(await p.innerText('#view'),/دفتر دوم|مشاهدهٔ دفتر شخصی/);
   await shot('restored-'+mode);await again();
   assert.equal(await p.evaluate(()=>key),mode==='import'?imported:personal);
   await menu();assert.equal(await p.locator('#manager252 .item252:visible').count(),1);
   if(mode==='import'){
    assert.doesNotMatch(await p.innerText('#manager252'),/دفتر خالی|دفتر شخصی/);
    await shot('single-manager');await act('book252:open:0');
    assert.equal(await p.evaluate(()=>key),personal);
    await again();assert.equal(await p.evaluate(()=>key),imported);
    assert.deepEqual(await read(),bundle);
   }else await back();
   await upload();assert.equal(await p.locator('#replaceAllBtn').count(),0);
   assert.match(await p.innerText('dialog'),/نیازی به بازیابی دوباره نیست/);assert.deepEqual(await read(),bundle);
   console.log('PASS',mode,'auto selection, cold start and duplicate protection');
   await p.context().close();continue;
  }
  await act('dismiss252');await menu();await shot('journals');
  await p.setViewportSize({width:320,height:690});
  await p.evaluate(()=>document.documentElement.style.fontSize='200%');
  assert(await p.evaluate(()=>modal.scrollWidth<=modal.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth));
  await p.evaluate(()=>document.documentElement.style.fontSize='');
  await p.setViewportSize({width:390,height:844});
  for(const mode of ['archive','hidden']){
   await act('book252:menu:1');await act('book252:'+mode+':1');
   assert.equal(await p.locator('#title .book251').count(),0);
   assert.equal(await p.locator('#manager252 .item252:visible').count(),1);
   await back();await again();await menu();await click('[data-fold='+mode+'] summary');
   if(mode==='archive')await shot('archive');
   await act('book252:return:1');assert.equal(await p.locator('#manager252 .item252:visible').count(),2);
   assert.deepEqual(await read(),bundle);
  }
  await act('book252:main:1');await menu();await act('book252:open:0');await again();
  assert.equal(await p.evaluate(()=>key),imported);
  console.log('PASS explicit choice, persisted primary, archive, hide, return, 320px and 200% text');
  await menu();await act('book252:menu:1');await act('book252:erase:1');await shot('delete');
  await p.fill('#currentPass',pw);await submit();assert.deepEqual(await read(),bundle);
  await p.check('#replacement252');await p.check('#consent252');await p.fill('#currentPass',pw+'bad');await submit();
  await p.waitForFunction(()=>document.querySelector('#accessIssue')?.textContent.includes('نادرست'));
  assert.deepEqual(await read(),bundle);
  await act('book252:backup:1');
  await p.waitForSelector('#separateBackup');
  await p.fill('#currentPass',pw);await submit();
  const [backup]=await Promise.all([p.waitForEvent('download'),click('a[download]')]);
  file.buffer=fs.readFileSync(await backup.path());
  assert.deepEqual((await codec.unlock(pw,file.buffer.toString())).books,bundle);
  await back();await menu();await act('book252:menu:1');await act('book252:erase:1');
  await p.check('#replacement252');await p.check('#consent252');await p.fill('#currentPass',pw);await submit();
  await p.waitForFunction(()=>!modal.open);delete bundle[imported];
  assert.deepEqual(await read(),bundle);await again();assert.equal(await p.evaluate(()=>key),personal);
  await menu();await act('book252:menu:0');await act('book252:erase:0');
  await p.check('#replacement252');await p.check('#consent252');await p.fill('#currentPass',pw);await submit();
  await p.waitForFunction(()=>!modal.open);bundle[personal]=empty;
  await again();assert.deepEqual(await read(),bundle);assert.equal(await p.evaluate(()=>key),personal);
  console.log('PASS required confirmations, wrong password, cancellation, isolated deletion and clean relaunch');
  await upload();await click('#replaceAllBtn');
  await p.check('[name=main252][value="1"]');await p.fill('#currentPass',pw);
  await p.check('#accessForm input[type=checkbox]');await submit();
  await p.waitForSelector('.restoreSummary');assert.deepEqual(await read(),books);
  await again();assert.equal(await p.evaluate(()=>key),imported);
  assert.deepEqual(await read(),books);
  console.log('PASS pre-deletion download, replacement, selection and complete recovery after relaunch');
  // Simulate the old device preferences with two populated books and no default.
  await p.evaluate(()=>localStorage.removeItem('plus.books.252'));
  await again();await menu();assert.match(await p.innerText('.primary252'),/دفتر بازیابی‌شده/);
  await act('book252:open:0');assert.equal(await p.evaluate(()=>key),personal);
  await again();assert.equal(await p.evaluate(()=>key),imported);assert.deepEqual(await read(),books);
  console.log('PASS 25.1 last active journal retained as primary on first manual switch');
  await p.context().close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
