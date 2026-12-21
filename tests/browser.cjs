'use strict';
// Run separately with Playwright and an installed Chromium. All data is synthetic.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=path.resolve(__dirname,'..'),types={html:'text/html',css:'text/css',js:'text/javascript',woff2:'font/woff2',png:'image/png',webmanifest:'application/manifest+json'};
const server=http.createServer((req,res)=>{
 let name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 const type=types[name.split('.').pop()];
 if(!/^[a-zA-Z0-9.-]+$/.test(name)||!type||!fs.existsSync(path.join(root,name))){res.writeHead(404);res.end();return}
 res.setHeader('content-type',type);res.end(fs.readFileSync(path.join(root,name)));
});
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined});
 const errors=[],pw=crypto.randomUUID();
 let p;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/';
  async function fresh(width=390){
   const c=await b.newContext({viewport:{width,height:844},isMobile:width<600,hasTouch:width<600,locale:'fa-IR',timezoneId:'Asia/Tehran'});
   await c.route(/^https:/,r=>r.abort());
   const t=await c.newPage();t.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   t.setDefaultTimeout(4000);await t.goto(url);await t.waitForSelector('#bootNotice',{state:'detached'});return t;
  }
  const action=k=>p.locator('[data-do="'+k+'"]:visible').first().click();
  const sub=k=>p.locator('dialog[open] [data-do^="'+k+'"]').first().click();
  const submit=()=>p.locator('dialog[open] form button.primary').last().click();
  const fill=async v=>{for(const [k,val] of Object.entries(v))await p.locator('dialog[open] [name="'+k+'"]').fill(String(val))};
  const closed=()=>p.waitForSelector('dialog[open]',{state:'detached'});
  async function secure(){
   await p.fill('#passOne',pw);await p.fill('#passTwo',pw);await submit();await closed();
  }
  const snapshot=()=>p.evaluate(()=>JSON.stringify([record.events,all.summary,all.state]));
  const add=async(k,values)=>{await action('form:'+k);await fill(values);await submit();await closed()};
  p=await fresh();
  assert.equal(await p.evaluate(()=>blank&&all.rows.length===0),true);
  await action('security');await secure();
  await action('form:newAccount');await fill({name:'نمونه',amount:'۵۰۰۰۰۰۰۰٫۱'});await submit();await sub('close');
  await action('page:home');await action('add');await add('buy',{quantity:100,amount:150000});
  assert.equal(await p.evaluate(()=>all.summary.net),50000000.1);
  await action('page:exchange');await add('sell',{quantity:40,amount:160000});
  assert.deepEqual(await p.evaluate(()=>[all.state.realized.USD,all.state.basis.USD]),[400000,9000000]);
  await action('page:finance');await add('expense',{amount:100.1,category:'خرید'});
  await p.locator('#view [data-do^="detail:"]').first().click();await sub('edit:');await fill({amount:100.2});await submit();await closed();
  assert.equal(await p.evaluate(()=>all.state.expense),100.2);
  await action('page:property');await action('form:newPlace');await fill({name:'واحد تست',amount:200000000});
  await p.locator('#setup summary').first().click();await fill({share:'60',partner:'شریک نمونه'});await submit();
  await sub('form:lease');await fill({tenant:'اول',amount:5000000,term:2});await submit();
  await sub('form:rent');await submit();await closed();await action('form:rent');
  await p.waitForSelector('#repeat:visible');await p.check('#separate');await submit();await closed();
  const place=()=>p.locator('#view [data-do^="place:"]').first().click();
  await place();await sub('form:payPartner');await submit();await closed();await place();await sub('closeLease:');await p.click('#yes');await closed();
  assert.deepEqual(await p.evaluate(()=>[all.summary.partners,all.state.income,Object.keys(all.state.leases).length]),[0,6000000,0]);
  await place();await sub('form:lease');await fill({tenant:'دوم',amount:2500000,term:3});await submit();
  await p.locator('dialog details').filter({hasText:'چک‌ها'}).locator('summary').click();
  await sub('newCheque:');await fill({amount:2500000,note:'۱۱'});await submit();
  await p.locator('dialog details').filter({hasText:'چک‌ها'}).locator('summary').click();
  await sub('clearCheque:');await submit();await sub('close');
  assert.equal(await p.evaluate(()=>Object.values(all.state.cheques)[0].status),'cleared');
  await action('page:finance');await action('budget');await fill({amount:1000000,category:'خرید'});await submit();
  await p.waitForFunction(()=>Object.keys(all.state.budgets||{}).length===1);await sub('close');
  await action('page:exchange');await action('market');
  const feed=await p.evaluate(()=>{const t=Math.floor(Date.now()/1000)*1000,d=Book.localDay(t);return {v:2,updatedMs:t,updatedAt:new Date(t).toISOString(),jalali:{...d,m:d.m-1},rates:{USD:{source:'TGJU',stale:false,proxy:false,fetchedMs:t,toman:170000}}}});
  await p.route('https://raw.githubusercontent.com/ahmadr59-ops/Sarafi-APP/rates/rates.json',route=>route.fulfill({json:feed,headers:{'Access-Control-Allow-Origin':'*'}}));
  await p.click('#readPrices');await p.click('#applyPrices');await closed();
  assert.equal(await p.evaluate(()=>all.state.rates.USD),170000);
  console.log('Passed budget, cheque clearance, protected price import');
  console.log('Passed FX, rials, correction, rent guard, partner payment, lease closure');
  for(const w of [320,390,1366]){
   await p.setViewportSize({width:w,height:844});
   for(const k of ['home','finance','exchange','property','more']){
    await action('page:'+k);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),w+' '+k);
   }
  }
  await action('report');await p.click('#last30');await p.waitForSelector('#reportBody .line');await sub('close');
  await action('list:home');await p.fill('#query','خرید');await p.waitForTimeout(200);assert.ok(await p.locator('#results button').count());await sub('close');
  await action('offline');await p.click('#prepareOffline');await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);await sub('close');
  const before=await snapshot();
  assert.ok(await p.evaluate(()=>localStorage.getItem(vault.vaultKey).startsWith('plus-idb-1:')));
  await p.context().setOffline(true);await p.reload();await p.fill('#loginPass',pw);await p.click('#login button.primary');await p.waitForSelector('#view:visible');
  assert.equal(await snapshot(),before);await p.context().setOffline(false);
  await action('page:more');await action('backups');await p.click('#previousDevice');await p.fill('#currentPass',pw);await submit();await p.waitForSelector('#recover0');await sub('close');
  console.log('Passed responsive pages, report, search, encrypted local snapshot and offline relaunch');
  p=await fresh();
  await action('page:more');await action('intake');await p.click('#auditAdvanced');await p.click('#openIndependent');
  await action('keepPlus');await secure();const old=await snapshot();
  await action('backups');await p.click('#makeFile');await p.fill('#passOne',pw);await p.fill('#passTwo',pw);await submit();
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('a[download]')]);
  const buffer=fs.readFileSync(await file.path());
  p=await fresh();await action('backups');await p.click('#readFile');await p.setInputFiles('#fileInput',{name:'test.json',mimeType:'application/json',buffer});
  await p.fill('#currentPass',pw);await submit();await secure();
  assert.equal(await snapshot(),old);assert.deepEqual(errors,[]);
  console.log('Passed 3-source migration and verified restore in fresh context');
 }catch(e){if(p)console.error((await p.locator('body').innerText()).slice(-450));throw e}
 finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
