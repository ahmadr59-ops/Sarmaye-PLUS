'use strict';
// Launch only in a new Playwright context on loopback. No live origins.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),a=require('node:assert/strict');
const engine=process.env.BROWSER||'webkit',root=path.resolve(__dirname,'..');
const worker=fs.readFileSync(path.join(root,'sw.js'),'utf8');
const files=JSON.parse(worker.match(/const ASSETS=(\{[\s\S]*?\});\r?\n\/\/ Self-contained/)[1]);
const srv=http.createServer((req,res)=>{
 const file=req.url.split('?')[0].slice(1)||'index.html';
 res.setHeader('Cache-Control','no-store');
 if(file==='sw.js'){res.setHeader('Content-type','application/javascript');return res.end(worker)}
 if(!Object.hasOwn(files,file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-type',files[file].mime);res.end(Buffer.from(files[file].body,'base64'));
});
(async()=>{
 const b=await require('playwright')[engine].launch(engine==='chromium'&&process.env.CHROME?{executablePath:process.env.CHROME}:{}),errors=[];
 try{
  await new Promise(resolve=>srv.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+srv.address().port+'/',pw=crypto.randomUUID(),backup=crypto.randomUUID();
  async function fresh(){
   const c=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});
   await c.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   const t=await c.newPage();t.setDefaultTimeout(8500);
   t.on('pageerror',e=>errors.push(e.name));await t.goto(url);await t.waitForSelector('#bootNotice',{state:'detached'});return t;
  }
  let p=await fresh();
  const action=async k=>{const target=p.locator('.settings245 details:not([open])').filter({has:p.locator('[data-do="'+k+'"]')});
   if(await target.count())await target.locator('summary').first().click();
   await p.locator('[data-do="'+k+'"]:visible').first().click()};
  const send=()=>p.click('#accessForm button[type=submit]');
  const close=()=>p.locator('dialog[open] [data-do=close]').first().click();
  const shown=()=>p.waitForSelector('#view:visible');
  const login=async pass=>{await p.fill('#loginPass',pass);await p.click('#login button[type=submit]');await shown()};
  const prep=async()=>{await p.fill('#passOne',pw);await p.fill('#passTwo',pw);await send();await p.waitForSelector('dialog[open]',{state:'detached'})};
  const unlock=async()=>{await p.reload();await login(pw)};
  const security=async()=>{await action('page:more');await action('security')};
  const advanced=()=>p.click('.advanced245 summary');
  const enable=async()=>{await advanced();
   await p.click('#enableDirect');await p.check('#directConsent');await p.fill('#currentPass',pw);await send();
   await p.waitForSelector('#disableDirect');await close();
  };
  const stats=()=>p.evaluate(()=>[record.events.length,all.summary.net,studioLocked]);
  await action('security');await prep();
  await p.evaluate(async()=>{await save([{id:'cashA',at:5,name:'آزمون خصوصی',amount:7711,kind:'newAccount'}]);render()});
  await unlock();a.deepEqual(await stats(),[1,7711,false]);await security();
  a.ok(!await p.isVisible('#enableDirect'));await advanced();a.ok(await p.isVisible('#enableDirect'),'Missing explicit opt-in control');
  await p.click('#enableDirect');await p.check('#directConsent');await p.fill('#currentPass',crypto.randomUUID());await send();
  await p.waitForFunction(()=>!document.querySelector('#accessForm button[type=submit]')?.disabled);
  a.equal(await p.evaluate(()=>vault.direct()),false);await close();
  await action('security');await enable();await p.reload();await shown();
  a.deepEqual(await stats(),[1,7711,false]);
  a.ok(await p.evaluate(()=>vault.direct()&&!JSON.stringify(localStorage).includes('آزمون خصوصی')));
  a.equal(await p.evaluate(async()=>{const d=await device.readDirect();return d.key.extractable}),false);
  console.log('PASS authenticated opt-in, non-extractable device key, direct cold navigation',engine,b.version());
  await action('page:hub');await action('page:reports');await action('csvExport:unified');
  a.equal(await p.isVisible('#csvBuild'),false);await p.fill('#currentPass',crypto.randomUUID());await send();
  await p.waitForFunction(()=>!document.querySelector('#accessForm button[type=submit]')?.disabled);
  a.equal(await p.isVisible('#csvBuild'),false);
  a.equal(await p.evaluate(()=>readFails().count),1);
  await p.fill('#currentPass',pw);await send();await p.waitForSelector('#csvBuild');await close();
  await action('ai');await p.waitForSelector('#currentPass');await close();
  console.log('PASS CSV and analysis require fresh authorization');
  await action('page:more');await action('backups');await p.click('#makeFile');
  a.ok(await p.isVisible('#currentPass'));await close();
  await action('backups');await p.click('#makeAll');await p.check('#separateBackup');
  await p.fill('#currentPass',pw);await p.fill('#passOne',backup);await p.fill('#passTwo',backup);await send();
  const [download]=await Promise.all([p.waitForEvent('download'),p.click('a[download]')]);
  const data=fs.readFileSync(await download.path());await close();
  const P=require('../protection');
  await a.rejects(P.unlock(pw,data.toString()));
  const v=await P.unlock(backup,data.toString());
  a.equal(v.session.bio,null);a.equal(JSON.parse(v.books['studio.practice.2']).events[0].amount,7711);
  const old=p;p=await fresh();await action('backups');await p.click('#readFile');
  await p.setInputFiles('#fileInput',{name:'test.json',mimeType:'application/json',buffer:data});
  await p.fill('#currentPass',backup);await send();await p.click('#restoreAll');await prep();
  a.deepEqual(await stats(),[1,7711,false]);a.equal(await p.evaluate(()=>vault.direct()),false);
  await unlock();await p.context().close();p=old;
  console.log('PASS separate encrypted backup and isolated restore requires manual login');
  await security();await p.click('#now');await p.waitForSelector('#loginPass');
  await unlock();a.equal(await p.evaluate(()=>vault.direct()),false);
  await security();await enable();await p.reload();await shown();await security();
  await p.click('#disableDirect');await p.fill('#currentPass',pw);await send();await p.waitForSelector('.advanced245 summary');
  await unlock();a.equal(await p.evaluate(()=>vault.direct()),false);
  console.log('PASS manual lock persists across reload and authenticated opt-out');
  await security();await enable();await p.reload();await shown();await security();
  await p.click('#rekey');const next=crypto.randomUUID();await p.fill('#currentPass',pw);await p.fill('#passOne',next);await p.fill('#passTwo',next);await send();
  await p.waitForSelector('.advanced245 summary');await p.reload();await login(next);a.deepEqual(await stats(),[1,7711,false]);
  a.equal(await p.evaluate(()=>vault.direct()),false);a.deepEqual(errors,[]);
  console.log('PASS rotation revokes device opening, net unchanged');
  await security();
  await p.selectOption('#lockDelay','15');
  a.ok(await p.isVisible('#currentPass'),'Lock interval changes need confirmation');
  await p.fill('#currentPass',next);await send();await p.waitForSelector('.advanced245 summary');a.equal(await p.inputValue('#lockDelay'),'15');
  await advanced();await p.click('#enableDirect');await p.check('#directConsent');await p.fill('#currentPass',next);await send();
  await p.waitForSelector('#disableDirect');await close();
  const before=await p.evaluate(()=>device.getItem(vault.vaultKey));
  await p.evaluate(async()=>{
   const db=await new Promise((ok,no)=>{const r=indexedDB.open('sarmaye-plus-v1');r.onsuccess=()=>ok(r.result);r.onerror=no});
   const tx=db.transaction('vault','readwrite');tx.objectStore('vault').delete('direct-entry-v1');
   await new Promise((ok,no)=>{tx.oncomplete=ok;tx.onabort=no});db.close();
  });
  await p.reload();await p.waitForSelector('#loginPass');a.equal(await p.isVisible('#view'),false);
  await login(next);a.equal(await p.evaluate(()=>device.getItem(vault.vaultKey)),before);
  a.equal(await p.evaluate(()=>vault.direct()),false,'Missing key should not leave ghost consent');
  console.log('PASS absent key falls back to manual login with no data or setting loss');
  await security();await advanced();await p.click('#enableDirect');await p.check('#directConsent');await p.fill('#currentPass',next);
  await p.evaluate(()=>{
   const put=IDBObjectStore.prototype.put;
   IDBObjectStore.prototype.put=function(x,k){
    if(k==='direct-entry-v1')throw new DOMException('test','DataCloneError');
    return put.apply(this,arguments);
   };
  });
  await send();await p.waitForFunction(()=>!document.querySelector('#accessForm button[type=submit]')?.disabled);
  a.equal(await p.evaluate(()=>vault.direct()),false);
  a.equal(await p.evaluate(()=>device.getItem(vault.vaultKey)),before);
  await p.reload();await login(next);a.deepEqual(await stats(),[1,7711,false]);
  a.deepEqual(errors,[]);console.log('PASS simulated device key clone failure preserves manual access');
 }finally{await b.close();srv.closeAllConnections();srv.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
