'use strict';
// Run separately with Playwright and an installed Chromium. Set BROWSER=webkit for WebKit. All data is synthetic.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=path.resolve(__dirname,'..'),types={html:'text/html',css:'text/css',js:'text/javascript',woff2:'font/woff2',png:'image/png',webmanifest:'application/manifest+json'};
// Optionally exercise a real prior build from an extracted release tree.
let release=process.env.PREVIOUS_RELEASE||root;
const parentAssets=release===root?null:require('./verify-parent.cjs')(release,fs.readFileSync(path.join(release,'index.html'),'utf8').match(/<title>(.+?)<\/title>/)[1]);
const server=http.createServer((req,res)=>{
 let name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 const type=types[name.split('.').pop()];
 if((release!==root&&!parentAssets.has(name))||!/^[a-zA-Z0-9.-]+$/.test(name)||!type||!fs.existsSync(path.join(release,name))){res.writeHead(404);res.end();return}
 res.setHeader('content-type',type);res.setHeader('Cache-Control','no-store');res.end(fs.readFileSync(path.join(release,name)));
});
(async()=>{
 const b=process.env.BROWSER==='webkit'
  ?await webkit.launch({executablePath:webkit.executablePath()})
  :await chromium.launch({executablePath:process.env.CHROME||undefined});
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
  const action=async k=>{
   const hub=await p.locator('#nav [data-do="page:hub"]').count();
   if(hub&&['page:finance','page:loans','page:property','page:exchange','page:budgets','page:reports'].includes(k))await action('page:hub');
   if(hub&&k==='form:loan'&&!await p.locator('[data-do="form:loan"]:visible').count())await action('page:loans');
   if(hub&&k==='sms'&&!await p.locator('[data-do=sms]:visible').count())await action('page:finance');
   if(await p.isVisible('.dailyHero')&&['report','backups'].includes(k)){
    if(k==='report'){if(!await p.isVisible('.heroInfo'))await p.click('.wealth250 summary');await p.click('.heroInfo')}
    else await action('page:more');
   }
   if(['report','list:home','backups'].includes(k)&&!await p.locator('[data-do="'+k+'"]:visible').count()&&await p.isVisible('.tools243 summary'))await p.click('.tools243 summary');
   const target=p.locator('.settings245 details:not([open])').filter({has:p.locator('[data-do="'+k+'"]')});
   if(await target.count())await target.locator('summary').first().click();
   await p.locator('[data-do="'+k+'"]:visible').first().click();
  };
  const card=k=>p.locator('[data-action="'+k+'"]').first().click();
  const sub=k=>p.locator('dialog[open] [data-do'+(k.includes(':')?'^=':'=')+'"'+k+'"]').first().click();
  const submit=async()=>{
   await p.locator('dialog[open] form button.primary').last().click();
   if(await p.isVisible('#accept23'))await p.click('#accept23');
  };
  const fill=async v=>{for(const [k,val] of Object.entries(v))await p.locator('dialog[open] [name="'+k+'"]').fill(String(val))};
  const closed=()=>p.waitForSelector('dialog[open]',{state:'detached'});
  async function secure(){
   await p.fill('#passOne',pw);await p.fill('#passTwo',pw);await submit();await closed();
  }
  const pendingBodies=()=>p.evaluate(async()=>{
   const data=await vault.inbox(key,JSON.parse(localStorage.getItem('plus.sms.1.'+key)),false);
   return Object.values(data.texts||{});
  });
  const snapshot=()=>p.evaluate(()=>JSON.stringify([record.events,all.summary,all.state]));
  const add=async(k,values)=>{await action('form:'+k);await fill(values);await submit();await closed()};
  if(release!==root){
   p=await fresh();const ctx=p.context();
   assert.match(await p.title(),/^Sarmaye PLUS · سرمایه پلاس (?:۲۵٫۲|۲۵٫۱|۲۵٫۰|۲۴٫۹|۲۴٫۸|۲۴٫۷|۲۴٫۶|۲۴٫۵|۲۴٫۴|۲۴٫۳|۲۴٫۲|۲۴٫۱|۲۴٫۰|۲۳٫۲|۲۳٫۱|۲۳٫۰|۲۲٫۰|۲۱٫۹٫۱|۱۶٫[۰۱۲۳]|۱۷٫۰|۱۷٫۶|۱۸٫[۰۱۲]|۱۹٫[۰۱]|۲۰٫۰|۲۱٫[۰۱۲۳۴۵۶۷۸۹]|۱۷٫۵(?:٫۱)?)$/);
   await action('security');await secure();
   await action('form:newAccount');await fill({name:'آزمون ارتقا',amount:'۵۰۰۰۰۰۰۰٫۱'});await submit();await sub('close');
   await action('page:finance');await add('expense',{amount:1250.1,category:'خرید'});
   const from191=(await p.title()).includes('۱۹٫۱'),checkLegacy=from191||(await p.title()).includes('۱۹٫۰'),legacy='واریز ۳۵٬۰۰۰ ریال\nشرح قدیمی';
   if(checkLegacy){
    await action('sms');await p.fill('#pasteText',legacy);await p.click('#messageForm button.primary');
    await p.waitForSelector('#ignoreSms');await sub('close');
   }
   const from244=(await p.title()).endsWith('۲۴٫۴');
   const previous=await snapshot();
   await action('page:more');
   if(from244){
    await action('shortcutSettings');await p.selectOption('[name=slot0]','loans');
    await p.click('#homeChoices button.primary');await p.waitForSelector('#homeChoices',{state:'detached'});
   }
   await action('offline');await p.click('#prepareOffline');
   await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
   release=root;
   // Localhost installs a waiting update, activated when the old page closes.
   const worker=b.browserType()===chromium?ctx.waitForEvent('serviceworker',{timeout:10000}):null;
   await p.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update()});
   await p.waitForFunction(async()=>!!(await navigator.serviceWorker.ready).waiting);
   await p.close();
   if(worker)await (await worker).evaluate(async()=>{
    const r=self.registration;
    const sw=r.waiting||r.active;
    if(sw.state!=='activated')await new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>reject(Error('worker failed to activate')),10000);
     sw.addEventListener('statechange',()=>{if(sw.state==='activated'){clearTimeout(timer);resolve()}});
    });
   });
   p=await ctx.newPage();
   await p.goto(url+'?v=25.2');await p.fill('#loginPass',pw);await p.click('#login button.primary');
   await p.waitForSelector('#view:visible');
   assert.equal(await p.title(),'Sarmaye PLUS · سرمایه پلاس ۲۵٫۳');assert.equal(p.url(),url);
   assert.equal(await snapshot(),previous);
   if(from244){
    await action('page:home');assert.equal(await p.locator('.shortcut').first().getAttribute('data-do'),'page:loans');
    await action('page:more');assert.equal(await p.locator('[data-do=shortcutSettings],#homeChoices').count(),0);
    assert.equal(await p.locator('.group245').count(),6);
    await action('page:home');assert.equal(await snapshot(),previous);
    console.log('PASS upgrading preserves the existing home shortcuts without exposing the old editor');
   }
   if(checkLegacy){
    await action('sms');await p.click('#smsList button');
    if(!from191){
     await p.waitForSelector('#smsOriginal.smsMissing');
     await sub('sms');await p.locator('dialog summary').first().click();await p.fill('#pasteText',legacy);
     await p.click('#messageForm button.primary');
    }
    await p.click('#smsOriginal button');
    assert.equal(await p.textContent('#smsOriginalBody'),legacy);
    await sub('sms');assert.equal(await p.locator('#smsList button').count(),1);
    await p.click('#smsList button');await p.click('#ignoreSms');await p.waitForSelector('#smsCount');
    assert.deepEqual(await pendingBodies(),[]);assert.equal(await snapshot(),previous);await sub('close');
   }
   await action('page:more');await action('offline');
   await p.waitForSelector('#offlineState.ready',{timeout:12000});
   const info=await p.evaluate(()=>new Promise(resolve=>{
    const channel=new MessageChannel();
    channel.port1.onmessage=e=>resolve(e.data);
    navigator.serviceWorker.controller.postMessage('sarmaye-plus-check-1',[channel.port2]);
    setTimeout(()=>resolve(null),8000);
   }));
   assert.ok(info?.ok);
   assert.equal(info.version,'25.3');
   assert.equal(info.revision,fs.readFileSync(path.join(root,'sw.js'),'utf8').match(/REVISION='([a-f0-9]+)'/)[1]);
   await ctx.close();console.log('PASS previous to 25.3 service worker and encrypted journal upgrade',info.version,info.revision);
  }
  {
   p=await fresh(360);await action('security');await secure();
   await p.evaluate(async()=>{await save([{kind:'newAccount',name:'الف',amount:1000,id:'A',at:Date.UTC(2026,11,26,8)}]);render()});
   await action('page:finance');
   const file=async()=>{
    const trigger=p.locator('[data-do="stmtImport"]').last();
    if(!await trigger.isVisible())await p.locator('details').filter({has:trigger}).last().locator('summary').first().click();
    await action('stmtImport');
    const rows=[1001,-253,1001,-748].map((amount,i)=>({amount,date:'1405/10/05',id:'s'+(i===2?0:i)}));
    await p.setInputFiles('#stmtFile',{name:'sample.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({unit:'rial',rows}))});
    await p.waitForSelector('#stmtCommit');
   };
   await file();
   const values=()=>p.locator('#stmtCredit,#stmtDebit,#stmtNet').allTextContents();
   const rows=p.locator('[data-stmt-i]');
   assert.equal(await rows.nth(2).isDisabled(),true);
   assert.deepEqual(await values(),['۱۰۰٫۱','۱۰۰٫۱','۰']);
   assert.equal(await p.isEnabled('#stmtCommit'),true);
   await rows.nth(3).uncheck();assert.deepEqual(await values(),['۱۰۰٫۱','۲۵٫۳','۷۴٫۸']);
   await rows.nth(0).uncheck();assert.deepEqual(await values(),['۰','۲۵٫۳','−۲۵٫۳']);
   await rows.nth(1).uncheck();assert.equal(await p.isDisabled('#stmtCommit'),true);
   await rows.nth(0).check();assert.deepEqual(await values(),['۱۰۰٫۱','۰','۱۰۰٫۱']);
   await sub('close');await action('eye');await file();
   assert.deepEqual(await values(),Array(3).fill('••••••'));
   await p.context().close();
   console.log('PASS IA-04 exact selected totals, exclusion, signed net, masking');
  }
  {
   p=await fresh(360);await action('switch');
   const before=await snapshot(), requests=[];
   await p.route('**/data/history/**',async route=>{
    const req=route.request();requests.push(req.url());
    const file=new URL(req.url()).pathname.split('/').pop();
    const symbol=file.slice(0,-5);
    const payload=await p.evaluate(symbol=>{
     const data=[];
     for(let ago=36;ago>0;ago--){
      const at=Date.now()-ago*86400000,{y,m,d}=Book.localDay(at);
      const close=symbol==='USD_IRR_FREE'?100000:25000000;
      data.push({t:new Date(at).toISOString(),date_jalali:[y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('/'),quality:ago===2?['stale']:[],close,low:close,high:close});
     }
     return {meta:{symbol,interval:'1d',source:'TGJU',unit:'toman',currency:'IRT',count:data.length},data};
    },symbol);
    await route.fulfill({json:payload});
   });
   await action('report');assert.equal(await p.getAttribute('.scope','data-scope'),'home');
   const net=()=>p.evaluate(()=>new Intl.NumberFormat('fa-IR',{maximumFractionDigits:1}).format(all.summary.net));
   assert.equal(await p.textContent('.big bdi'),await net());
   assert.equal(requests.length,0);await p.click('.row[data-action="group:home"]');
   assert.ok(await p.isVisible('#sheet .pair'));await card('close');
   for(const period of [3,6,12]){await card('period:'+period);await p.waitForSelector('#plot svg')}
   for(const k of ['previous','current','last30']){await card('custom');await card('quick:'+k);await p.waitForSelector('#plot svg')}
   const start=Number(await p.getAttribute('#plot','aria-valuemin'));
   assert.equal(Number(await p.getAttribute('#plot','aria-valuemax'))-start,29);
   await p.locator('#plot').tap({position:{x:50,y:60}});
   assert.ok(Number(await p.getAttribute('#plot','aria-valuenow'))-start<5);
   for(const code of ['usd','gold']){
    await card('unit:'+code);await p.waitForSelector('#plot svg');
    assert.ok(await p.isVisible('.big bdi'));
    assert.match(await p.innerText('.status'),/آخرین نرخ/);
    assert.ok(await p.locator('#plot [stroke-dasharray="4 5"]').count());
    await card('quality');assert.match(await p.innerText('#sheetBody'),/۱ روز/);await card('close');
   }
   assert.equal(requests.length,2);assert.ok(requests.every(url=>/^https:\/\/raw\.githubusercontent\.com\/iran-market\/iran-market\.github\.io\/main\/data\/history\/(USD_IRR_FREE|GOLD_18K_IRR)\.json$/.test(url)));
   await card('unit:irt');await card('tab:performance');await p.click('#scoreEffects');await p.click('#backReport');
   assert.equal(await p.getAttribute('[data-action="tab:performance"]','aria-pressed'),'true');
   await card('exit');
   for(const k of ['finance','exchange','property']){
    await action('page:'+k);await action('report');assert.equal(await p.getAttribute('.scope','data-scope'),k);
    await card('filter');await card('scope:home');
    assert.equal(await p.textContent('.big bdi'),await net());
    await card('exit');
   }
   await action('page:home');await action('report');await card('unit:usd');await p.waitForSelector('#plot svg');
   assert.equal(requests.length,2);
   for(const width of [320,390,1366]){
    await p.setViewportSize({width,height:750});
    for(const tab of ['assets','performance']){
     await card('tab:'+tab);
     assert.ok(await p.evaluate(()=>modal.scrollWidth<=modal.clientWidth+1));
    }
   }
   await card('exit');assert.equal(await snapshot(),before);
   await action('eye');await action('report');assert.equal(await p.locator('#plot,.donut').count(),0);
   assert.match(await p.textContent('.big'),/••••••/);
   await card('mask');await p.waitForSelector('#plot svg');await card('mask');assert.equal(await p.locator('#plot').count(),0);
   await p.context().close();console.log('PASS 21.9 read-only scorecard, scopes, quotes, privacy, mobile and desktop');
  }
  {
   p=await fresh(390);await action('security');await secure();
   const day=await p.evaluate(async()=>{
    const now=Date.now(),d=86400000;
    await save([{id:'a',kind:'newAccount',amount:5000000,at:now-d*150,name:'تجارت ۱۱۱۱'},
     {id:'b',kind:'newAccount',amount:200000,at:now-d*150,name:'ملی ۲۲۲۲'},
     {id:'old',kind:'expense',account:'a',amount:65000,at:now-120*d,category:'خرید',note:'خرید قدیمی'}]);render();
    return Object.values(Book.localDay()).join('/');
   });
   const header='###SMS\n'+new Date().toISOString()+'\nTESTBANK\n';
   const lines=['برداشت ۶۵٬۰۰۰ تومان','برداشت ۳۰۰٬۰۰۰ تومان','واریز ۳۰۰٬۰۰۰ تومان','برداشت ۱۰۱٬۰۰۰ تومان','واریز ۱۰۰٬۰۰۰ تومان','برداشت ۷٬۰۰۰ تومان'];
   const records=lines.map((l,i)=>header+(l.startsWith('واریز')?'*بانک ملی*\n':'*بانک تجارت*\n')+l+'\nحساب **'+(l.startsWith('واریز')?'۲۲۲۲':'۱۱۱۱')+'\n'+day+' 10:0'+i);
   const inbox=p.locator('#smsList button'),open=async n=>inbox.filter({hasText:'10:0'+n}).click();
   await action('page:finance');await action('sms');await p.fill('#pasteText',records.join('\n'));await p.click('#messageForm button.primary');await inbox.nth(5).waitFor();
   const snap=async k=>{assert.equal(await p.evaluate(()=>modal.scrollWidth<=modal.clientWidth),true)};
   await snap('list');
   await p.click('[data-dir="1"]');assert.equal(await inbox.count(),2);
   await p.fill('#smsFind','100,000');assert.equal(await inbox.count(),1);
   await p.fill('#smsFind','تجارت');assert.equal(await inbox.count(),0);
   await p.click('[data-dir="0"]');assert.equal(await inbox.count(),4);await p.fill('#smsFind','');
   await open(0);await snap('old');const before=await snapshot();
   assert.equal(await p.isVisible('[data-match]'),false);
   await p.click('#smsHistory summary');await p.click('[data-match]');await p.waitForSelector('#smsConfirm .secondary');
   assert.match(await p.innerText('#smsConfirm'),/متفاوت/);assert.equal(await snapshot(),before);
   await p.click('#smsConfirm .plain');await p.click('#ignoreSms');await p.waitForSelector('#smsUndo button');
   assert.equal(await inbox.count(),5);assert.equal((await pendingBodies()).length,5);
   await p.click('#smsUndo button');await inbox.nth(5).waitFor();assert.equal((await pendingBodies()).length,6);
   await open(1);await snap('pair');await p.click('#quickPair');await sub('sms');
   const state=()=>p.evaluate(()=>[all.state.cash,all.summary.net,all.state.expense,all.receipts.size,all.rows.filter(e=>e.kind==='transfer').length]);
   assert.deepEqual(await state(),[{a:4635000,b:500000},5135000,65000,2,1]);
   await open(3);await p.click('[data-purpose=transfer]');await p.selectOption('[name=other]','b');
   await p.fill('[name=bankFee]','101000');assert.equal(await p.isDisabled('#smsSave'),true);
   await p.fill('[name=bankFee]','1000');await p.fill('[name=when]','');await p.fill('[name=when]',day);
   assert.match(await p.innerText('#transferEffect'),/۱۰۰٬۰۰۰/);await snap('fee');
   await p.click('#smsSave');await sub('sms');await open(4);await p.click('[data-match]');await sub('sms');
   assert.deepEqual(await state(),[{a:4534000,b:600000},5134000,66000,4,2]);
   await open(5);await p.click('[data-purpose=expense]');await p.fill('[name=category]','رفت و آمد');await snap('cat');
   await p.click('#smsNext');await p.waitForSelector('#smsHistory');
   assert.equal(await p.evaluate(()=>all.rows.at(-1).category),'رفت و آمد');
   assert.equal(await p.inputValue('[name=purpose]'),'');
   await p.click('#smsHistory summary');await p.click('[data-match]');await p.click('#smsConfirm .secondary');await sub('sms');
   assert.deepEqual(await state(),[{a:4527000,b:600000},5127000,73000,6,2]);
   assert.equal(await inbox.count(),0);assert.deepEqual(await pendingBodies(),[]);
   await sub('close');
   await p.evaluate(()=>{
    const real=vault;
    window.calls=0;
    vault={...real,paired:()=>true,enter:async (pw,signal)=>{
      if(pw!==null)return real.enter(pw,signal);
      window.calls++;throw new DOMException('cancelled','NotAllowedError');
    }};
    localStorage.setItem(autoKey,'1');lockScreen(true);
   });
   await p.waitForSelector('#deviceLogin:enabled');
   assert.deepEqual(await p.evaluate(()=>[window.calls,studioLocked,localStorage.getItem(autoKey)]),[1,true,'1']);
   await p.fill('#loginPass',pw);await p.click('#login [type=submit]');await p.waitForSelector('#view:visible');
   await p.evaluate(()=>lockScreen(true));await p.waitForSelector('#deviceLogin:enabled');
   assert.equal(await p.evaluate(()=>window.calls),2);
   await p.context().close();
   console.log('PASS 21.9 search, ignore/undo, old match confirmation, paired transfer, fee, category, next and cancelled device prompt');
  }
  {
   // Simulate the page visibility events delivered on an app switch. Advance just
   // the wall clock to cover a suspended browser where no timer has fired.
   p=await fresh(360);await action('security');await secure();
   await action('form:newAccount');await fill({name:'بازگشت سریع',amount:200000});await submit();await sub('close');
   const before=await snapshot();
   const visibility=(hide,elapsed=0)=>p.evaluate(([value,ms])=>{
    const now=Date.now;
    try{
     Date.now=()=>now()+ms;
     Object.defineProperty(document,'hidden',{configurable:true,value});
     document.dispatchEvent(new Event('visibilitychange'));
    }finally{Date.now=now}
   },[hide,elapsed]);
   const login=async()=>{
    await p.fill('#loginPass',pw);await p.click('#login button.primary');await p.waitForSelector('#view:visible');
   };
   assert.equal(await p.evaluate(()=>lockMinutes()),5);
   await visibility(true);await visibility(false,2000);assert.equal(await snapshot(),before);
   await p.evaluate(()=>rememberDelay('0'));
   await visibility(true);await visibility(false);
   assert.equal(await p.evaluate(()=>lockMinutes()),0);
   assert.equal(await p.locator('#login #lockDelay').count(),0);
   assert.doesNotMatch(await p.innerText('#login'),/۲۱٫۸|۲۱٫۹/);
   assert.match(await p.innerText('#login'),/برنامه قفل شد/);
   await p.click('#help251 summary');assert(await p.isVisible('#lockInstall'));await p.click('#help251 summary');
   await p.fill('#loginPass',pw+'-wrong');await p.click('#login button.primary');
   await p.waitForFunction(()=>document.querySelector('#accessIssue')?.textContent.includes('نادرست'));
   assert.equal(await p.evaluate(()=>lockMinutes()),0);
   await login();
   await action('page:more');await action('security');await p.selectOption('#lockDelay','5');
   await p.fill('#currentPass',pw);await submit();await p.waitForFunction(()=>lockMinutes()===5);await sub('close');
   await action('page:finance');await action('form:expense');await fill({amount:3100,category:'رفت و آمد'});
   const draft=await p.inputValue('#entry [name=amount]');
   await visibility(true);
   assert.equal(await p.isVisible('#view'),false);assert.equal(await p.isVisible('#entry'),false);
   await visibility(false,290000);
   assert.equal(await p.inputValue('#entry [name=amount]'),draft);
   assert.equal(await p.inputValue('#entry [name=category]'),'رفت و آمد');
   assert.equal(await snapshot(),before);
   await visibility(true);await visibility(true,240000);await visibility(false,300001);
   await p.waitForSelector('#loginPass');
   assert.equal(await p.evaluate(()=>studioLocked&&record===null&&all===null&&!modal.open),true);
   assert.equal(await p.evaluate(()=>String(lockMinutes())),'5');await login();
   assert.equal(await snapshot(),before);
   await action('page:more');await action('security');await p.selectOption('#lockDelay','1');await p.fill('#currentPass',pw);await submit();
   await p.click('#now');await p.waitForSelector('#loginPass');
   assert.equal(await p.evaluate(()=>String(lockMinutes())),'1');await login();
   await visibility(true);await visibility(false,-5000);await p.waitForSelector('#loginPass');await login();
   await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
   await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
   await p.waitForSelector('#loginPass');await login();await p.reload();await p.waitForSelector('#loginPass');
   assert.equal(await p.evaluate(()=>String(lockMinutes())),'1');await login();assert.equal(await snapshot(),before);
   // Verify 1-scan Face ID using PRF.
   await action('page:more');await action('security');
   await p.evaluate(()=>{
    window.PublicKeyCredential=class{};
    const raw=new Uint8Array([1,2,3,4,5,6,7,8]).buffer;
    const auth=new Uint8Array(37);auth[32]=5; // UP + UV flags set
    window.__bioCalls=[];
    Object.defineProperty(navigator,'credentials',{configurable:true,value:{
     create:async()=>{window.__bioCalls.push('create');return {rawId:raw,response:{getTransports:()=>['internal','hybrid'],getAuthenticatorData:()=>auth.buffer},getClientExtensionResults:()=>({prf:{results:{first:new Uint8Array(32).buffer}}})}},
     get:async()=>{window.__bioCalls.push('get');return {rawId:raw,response:{authenticatorData:auth.buffer},getClientExtensionResults:()=>({prf:{results:{first:new Uint8Array(32).buffer}}})}}
    }});
   });
   await p.click('#register');await p.fill('#currentPass',pw);await submit();
   await p.waitForSelector('#enrollFaceId');await p.click('#enrollFaceId');
   await p.waitForSelector('#removeKey');
   assert.deepEqual(await p.evaluate(()=>[vault.bioMode(),window.__bioCalls]),['prf',['create']]);
   await p.click('#now');await p.waitForSelector('#deviceLogin');
   assert.equal(await p.isVisible('#loginPass'),false);
   await p.click('#deviceLogin');await p.waitForSelector('#view:visible');
   assert.deepEqual(await p.evaluate(()=>window.__bioCalls),['create','get']);
   assert.equal(await snapshot(),before);
   await p.context().close();
   console.log('PASS five-minute default, instant lock, authenticated choice, hidden draft, fast return, expiry, clock rollback, manual lock, restart and 1-scan Face ID (PRF)');
  }
  {
   p=await fresh(360);await action('security');await secure();
   for(const name of ['یک','دو']){
    if(name==='دو')await action('page:finance');
    await action('form:newAccount');await fill({name,amount:500000});await submit();await sub('close');
   }
   await action('page:finance');await action('sms');
   const [src,dst]=await p.evaluate(()=>Object.keys(accounts));
   const before=await snapshot(),now=await p.evaluate(()=>Object.values(Book.localDay()).join('/'));
   const header='###SMS\r\n'+new Date().toISOString()+'\r\nTestBank\r\n';
   const debit='برداشت ۱۲٬۳۴۵ ریال\nحساب **۹۹۹۹\n'+now;
   const credit='واریز ۱۲٬۳۴۵ ریال\nحساب **۸۸۸۸\n'+now+'\nشرح <b>آزمون</b>\nمانده ۱۲٬۳۴۵ ریال';
   const file={name:'sarmaye-sms.txt',mimeType:'text/plain',buffer:Buffer.from([debit,credit,debit,'برداشت ۲۵۰ تومان رمز پویا'].map(t=>header+t).join('\r\n'))};
   const inbox=p.locator('#smsList button');
   await p.setInputFiles('#smsFiles',file);await inbox.nth(1).waitFor();
   assert.equal(await inbox.count(),2);assert.equal(await snapshot(),before);
   assert.equal(await p.evaluate(()=>modal.scrollWidth<=modal.clientWidth),true);
   assert.match(await inbox.first().innerText(),/۱٬۲۳۴٫۵ تومان/);
   assert.deepEqual(await pendingBodies(),[debit,credit]);
   assert.doesNotMatch(await p.innerText('#smsList'),/شرح/);
   await inbox.filter({hasText:'واریز'}).click();
   assert.equal(await p.textContent('#smsOriginalBody'),'');
   await p.click('#smsOriginal button');assert.equal(await p.textContent('#smsOriginalBody'),credit);
   assert.equal(await p.locator('#smsOriginalBody b').count(),0);
   assert.equal(await p.textContent('#smsOriginalBody mark'),'۱۲٬۳۴۵');
   assert.equal(await p.evaluate(()=>modal.scrollWidth<=modal.clientWidth),true);
   await p.click('#smsOriginal button');assert.equal(await p.textContent('#smsOriginalBody'),'');
   assert.equal(await snapshot(),before);
   assert.match(await p.innerText('#messageForm'),/۱۲٬۳۴۵ ریال/);assert.equal(await p.inputValue('[name=account]'),'');
   await p.selectOption('[name=account]',dst);assert.match(await p.innerText('#smsEffect'),/معکوس/);
   await p.selectOption('[name=purpose]','transfer');await p.selectOption('[name=other]',src);
   await p.click('#smsSave');await sub('sms');await inbox.first().click();
   assert.deepEqual(await pendingBodies(),[debit]);
   await p.selectOption('[name=account]',src);await p.check('[name=remember]');await p.click('[data-match]');
   await sub('sms');await p.waitForSelector('#smsSetup:enabled');
   assert.deepEqual(await p.evaluate(()=>[all.receipts.size,all.summary.net,all.state.income,all.state.expense,...Object.values(all.state.cash)]),[2,1000000,0,0,498765.5,501234.5]);
   assert.deepEqual(await pendingBodies(),[]);
   await p.setInputFiles('#smsFiles',file);await p.waitForFunction(()=>document.querySelector('#smsState').textContent.includes('۳ مشابه'));
   assert.equal(await inbox.count(),0);
   const repo='example/private',token='github_pat_'+'X'.repeat(40),requests=[];
   let isPrivate=false;
   const blobs=new Map();
   const put=(id,text)=>blobs.set(id.repeat(40),Buffer.from(header+text));
   put('b','برداشت ۵۰۰ تومان\nحساب **۹۹۹۹\nشناسه نمونه');
   await p.route('https://api.github.com/**',async route=>{
    const req=route.request(),path=new URL(req.url()).pathname.slice(('/repos/'+repo).length);
    requests.push([req.method(),path,req.headers().authorization===('Bearer '+token)]);
    const sha=path.split('/').at(-1),data=blobs.get(sha);
    const json=path===''?{private:isPrivate,full_name:repo,default_branch:'main'}:
     path==='/git/trees/main'?{truncated:false,tree:[{path:'sms',type:'tree',sha:'a'.repeat(40)}]}:
     path==='/git/trees/'+'a'.repeat(40)?{truncated:false,tree:Array.from(blobs,([sha,b])=>({sha,path:sha+'.txt',size:b.length,mode:'100644',type:'blob'}))}:
     data?{sha,content:data.toString('base64'),encoding:'base64',size:data.length}:{};
    await route.fulfill({json,headers:{'access-control-allow-origin':'*'}});
   });
   await p.click('#smsSetup');await p.fill('#smsRepo','https://github.com/'+repo+'/');await p.fill('#smsToken',token);await submit();
   await p.waitForSelector('#smsConfig button:enabled');assert.match(await p.innerText('#smsProblem'),/خصوصی/);assert.equal(requests.length,1);
   isPrivate=true;await p.fill('#smsToken',token);await submit();await inbox.first().waitFor();
   assert.equal(await inbox.count(),1);await inbox.first().click();
   assert.equal(await p.inputValue('[name=account]'),src);
   await sub('close');
   const snap=await snapshot();
   assert.equal(await p.evaluate(token=>[token,'شناسه نمونه','TestBank'].some(s=>(JSON.stringify(localStorage)+JSON.stringify(record)).includes(s)),token),false);
   put('c','واریز ۱۰۰ تومان\nحساب **۸۸۸۸');
   const count=requests.length;
   await p.reload();await p.waitForSelector('#loginPass');assert.equal(requests.length,count);
   await p.fill('#loginPass',pw);await p.click('#login button.primary');
   await p.waitForFunction(()=>document.querySelector('.shortcuts .sms249')?.textContent==='۲');
   assert(await p.isVisible('.shortcuts .sms249'));
   assert(!await p.isVisible('#smsBanner .inbox244'));
   assert.equal(await snapshot(),snap);assert.equal(requests.slice(count).filter(r=>r[1].includes('blobs')).length,1);
   assert.ok(requests.every(r=>r[0]==='GET'&&r[2]));
   await action('sms');await p.click('#smsPull');await p.waitForSelector('#smsPull:enabled');
   assert.match(await p.innerText('#smsState'),/پیامک تازه‌ای نیست/);
   await inbox.filter({hasText:'برداشت'}).click();await p.click('#smsOriginal button');
   assert.match(await p.textContent('#smsOriginalBody'),/شناسه نمونه/);
   await sub('sms');await p.click('#smsSetup');assert.equal(await p.isVisible('#smsToken'),false);await p.click('#smsOff');await p.waitForSelector('#smsList');
   const stopped=requests.length;
   await p.reload();await p.fill('#loginPass',pw);await p.click('#login button.primary');await action('sms');await inbox.nth(1).waitFor();
   assert.equal(requests.length,stopped);assert.equal(await snapshot(),snap);
   await sub('close');await action('page:loans');await action('form:loan');
   await fill({name:'وام آزمایش',amount:15000,term:3});await submit();await sub('close');
   await action('sms');await p.locator('dialog summary').first().click();await p.fill('#pasteText','پرداخت قسط ۱۵۰۰۰ تومان\n'+now);
   await p.click('#messageForm button.primary');await p.selectOption('[name=account]',src);
   await p.selectOption('[name=purpose]','payment');assert.ok(await p.inputValue('[name=loan]'));await p.click('#smsSave');await p.waitForSelector('#pay');await submit();
   await p.waitForSelector('.leaseCard');
   assert.deepEqual(await p.evaluate(()=>[all.rows.at(-1).kind,all.receipts.size,all.state.expense,all.summary.cash]),['payment',3,0,985000]);
   await sub('close');await action('sms');
   const paired=['واریز ۳۲۱ ریال\nحساب **۸۸۸۸\n'+now+' 11:11','برداشت ۳۲۱ ریال\nحساب **۹۹۹۹\n'+now+' 11:10'];
   await p.setInputFiles('#smsFiles',{...file,buffer:Buffer.from(paired.map(t=>header+t).join('\n'))});
   await inbox.filter({hasText:'11:11'}).click();
   await p.selectOption('[name=account]',dst);await p.selectOption('[name=purpose]','transfer');
   assert.equal(await p.inputValue('[name=other]'),src);assert.equal(await p.isChecked('[name=pair]'),false);
   await p.click('#smsOriginal button');await p.click('#smsSecond button');
   assert.equal(await p.textContent('#smsOriginalBody'),paired[0]);
   assert.equal(await p.textContent('#smsSecondBody'),paired[1]);
   await p.fill('[name=bankFee]','1');assert.equal(await p.textContent('#smsSecondBody'),'');
   await p.fill('[name=bankFee]','');await p.check('[name=pair]');await p.click('#smsSave');await sub('sms');
   assert.equal(await inbox.count(),2);
   assert.equal((await pendingBodies()).length,2);
   assert.doesNotMatch((await pendingBodies()).join(''),/11:11|11:10|پرداخت قسط/);
   assert.deepEqual(await p.evaluate(()=>[all.receipts.size,all.rows.filter(e=>e.kind==='transfer').length,all.state.expense,all.summary.cash]),[5,2,0,985000]);
   await p.context().close();
   console.log('PASS iPhone TXT, transfer pairing in rials, deduplication, protected relay, unlock, disconnect');
  }
  {
   p=await fresh(360);await action('security');await secure();
   await action('form:newAccount');await fill({name:'بانک تست',amount:500000});await submit();await sub('close');
   await action('page:property');await action('form:newPlace');await fill({name:'واحد یک',amount:2000000});
   await p.locator('#setup summary').first().click();await fill({share:'60',partner:'همکار'});await submit();
   await sub('form:lease');await fill({tenant:'مستأجر نمونه',amount:50000,term:3,deposit:30000});await submit();await sub('close');
   const message=async text=>{
    await action('page:finance');await action('sms');
    if(!await p.isVisible('#pasteText'))await p.locator('dialog summary').first().click();
    await p.fill('#pasteText',text);await p.click('#messageForm button.primary');
   };
   const purpose=async k=>{await p.selectOption('[name=purpose]',k);await p.click('#smsSave')};
   const state=()=>p.evaluate(()=>[all.summary.cash,all.state.income,all.summary.partners,Object.values(all.state.leases)[0].paid,all.receipts.size]);
   await message('واریز ۵۰۰۰۰۰ ریال');
   await p.waitForSelector('#quickRent');assert.deepEqual(await state(),[500000,0,0,0,0]);
   await p.click('#quickRent');await sub('close');assert.deepEqual(await pendingBodies(),[]);
   assert.deepEqual(await state(),[550000,30000,20000,50000,1]);
   await message('واریز ۵۰۰۰۰۰ ریال');await p.waitForSelector('dialog [data-do^="detail:"]');await sub('close');
   await action('page:property');await p.locator('#view [data-do^="place:"]').first().click();
   const cheques=()=>p.locator('dialog details').filter({hasText:'چک‌ها'}).locator('summary').click();
   await cheques();await sub('newCheque:');await fill({amount:50000,note:'۸۰'});await submit();
   await cheques();await sub('clearCheque:');await submit();await p.waitForSelector('#problem:not(:empty)');
   await p.click('[data-attach]');await p.waitForSelector('.leaseCard');await sub('close');
   assert.deepEqual(await state(),[550000,30000,20000,50000,1]);
   assert.equal(await p.evaluate(()=>Object.values(all.state.cheques)[0].status),'cleared');
   const property=await p.evaluate(()=>Object.keys(places)[0]);
   await message('واریز ۳۰۰۰۰ تومان');await purpose('income');await sub('convert:');
   await p.selectOption('[name=reason]','deposit');await p.click('#convertBank');
   await p.selectOption('[name=property]',property);await submit();await closed();
   assert.deepEqual(await state(),[580000,30000,20000,50000,2]);
   assert.equal(await p.evaluate(()=>all.summary.deposits),30000);
   await message('برداشت ۱۰۰۰۰ تومان');await purpose('repair');await p.selectOption('[name=property]',property);
   await p.selectOption('[name=shareMode]','ratio');await submit();await closed();
   assert.deepEqual(await p.evaluate(()=>[all.summary.cash,all.state.expense,all.summary.receivables]),[570000,6000,4000]);
   await message('واریز ۴۰۰۰ تومان');await purpose('recoverCost');
   await p.selectOption('[name=object]',property);await p.click('#bankSubmit');await sub('close');
   assert.deepEqual(await state(),[574000,30000,20000,50000,4]);
   await message('برداشت ۱۲۰۰۰ تومان');await purpose('buy');await fill({quantity:2,amount:5000});await submit();
   assert.match(await p.innerText('#effect'),/گردش بانک/);
   await fill({amount:6000});await submit();await closed();
   await message('واریز ۲۰۰۰۰ تومان');await purpose('loan');await fill({name:'وام تست',amount:11000,term:2});await submit();await sub('close');
   assert.deepEqual(await p.evaluate(()=>[all.summary.cash,all.state.qty.USD,all.summary.principal,all.receipts.size]),[582000,200,20000,6]);
   await p.reload();await p.fill('#loginPass',pw);await p.click('#login button.primary');await p.waitForSelector('#nav .on');
   assert.deepEqual(await state(),[582000,30000,20000,50000,6]);
   for(const name of ['دوم','سوم']){
    await action('page:property');await action('form:newPlace');await fill({name,amount:1000000});await submit();
    await sub('form:lease');await fill({tenant:name,amount:25000,term:2});await submit();await sub('close');
   }
   await message('واریز ۲۵۰۰۰ تومان');await p.waitForSelector('[name=purpose]');
   assert.equal(await p.locator('#quickRent').count(),0);
   assert.match(await p.innerText('dialog'),/چند اجاره/);
   await purpose('rent');assert.equal(await p.inputValue('[name=property]'),'');
   await submit();assert.match(await p.innerText('#effect'),/ملک را انتخاب/);
   const ids=await p.evaluate(()=>Object.keys(places));
   await p.selectOption('[name=property]',ids[2]);await submit();await closed();
   assert.deepEqual(await p.evaluate(()=>Object.values(all.state.leases).map(l=>l.paid)),[50000,0,25000]);
   await action('page:finance');await action('form:newAccount');await fill({name:'بانک دوم',amount:0});await submit();await sub('close');
   const banks=await p.evaluate(()=>Object.keys(accounts));
   await message('برداشت ۱۵۰۵۰ تومان');await p.selectOption('[name=account]',banks[0]);
   await p.selectOption('[name=purpose]','transfer');await p.selectOption('[name=other]',banks[1]);
   await fill({bankFee:50});await p.click('#smsSave');await p.waitForSelector('dialog [data-do^="reverse:"]');await sub('close');
   assert.deepEqual(await p.evaluate(()=>[all.summary.cash,all.state.expense,Object.values(all.state.cash)[1]]),[606950,6050,15000]);
   await p.context().close();console.log('PASS SMS rent, cheque attachment, deposit correction, cost recovery, FX match, loan and encrypted reload');
  }
  {
   p=await fresh(360);await action('security');await secure();
   await add('fxStart',{quantity:10,amount:1000000});
   let hits=0,price=110000;
   const routePrice=async route=>{
    hits++;
    // The real feed keeps milliseconds in updatedMs but truncates updatedAt to seconds.
    const t=Date.now();
    const day=await p.evaluate(t=>Book.localDay(t),t);
    const row=x=>({source:'TGJU',stale:false,proxy:false,fetchedMs:t,...x});
    const json={v:2,updatedMs:t,updatedAt:new Date(Math.floor(t/1000)*1000).toISOString(),jalali:{...day,m:day.m-1},rates:{
     USD:row({toman:price}),EUR:row({toman:120000}),GOLD18:row({toman:24187000}),SEKE:row({toman:240000000}),BTC:row({usd:65000}),ONS:row({usd:3072.15})}};
    await route.fulfill({json,headers:{'Access-Control-Allow-Origin':'*'}});
   };
   await p.route('https://raw.githubusercontent.com/ahmadr59-ops/Sarafi-APP/rates/rates.json',routePrice);
   await action('page:exchange');
   const shown=()=>p.waitForFunction(()=>document.querySelector('#marketBoard')?.innerText.includes('۲۴٬۱۸۷٬۰۰۰'));
   await shown();
   const metrics=()=>p.evaluate(()=>[all.state.rates.USD,all.summary.net,all.summary.cash,all.state.basis.USD,all.state.realized.USD,all.rows.filter(x=>x.kind==='rate').length]);
   assert.deepEqual(await metrics(),[0,1000000,0,1000000,0,0]);
   assert.equal(hits,1);
   await action('market');await p.waitForSelector('#autoLedger');
   assert.equal(await p.locator('.marketLine').count(),11);
   await p.locator('dialog details').filter({hasText:'انتخاب قیمت'}).locator('summary').click();
   await p.check('#watchList input[value=BTC]');
   await p.check('#autoLedger');await p.waitForSelector('#applyPrices');await sub('close');
   await p.waitForFunction(()=>all.state.rates.USD===110000);
   assert.deepEqual(await metrics(),[110000,1100000,0,1000000,0,1]);
   assert.equal(await p.locator('.marketTile').count(),5);
   const refreshed=p.waitForResponse(r=>r.url().endsWith('/rates/rates.json'));
   await p.evaluate(()=>window.dispatchEvent(new Event('online')));
   await refreshed;
   await p.waitForFunction(()=>!document.querySelector('#marketBoard').innerText.includes('در حال دریافت'));
   assert.equal((await metrics())[5],1);
   // A fresh launch must wait for unlock, then value the holding even on Home.
   price=112000;
   const beforeUnlock=hits;
   await p.reload();await p.waitForSelector('#loginPass');assert.equal(hits,beforeUnlock);
   await p.fill('#loginPass',pw);await p.click('#login button.primary');
   await p.waitForFunction(()=>!studioLocked&&all.state.rates.USD===112000);
   assert.deepEqual(await metrics(),[112000,1120000,0,1000000,0,2]);
   price=150000;
   await action('page:exchange');await action('market');await p.click('#readPrices');
   await p.waitForFunction(()=>document.querySelector('#marketResult').innerText.includes('۱۵٪'));
   assert.equal(await p.isChecked('#marketResult input[value=USD]'),false);
   await sub('close');await p.waitForFunction(()=>document.querySelector('#marketBoard').innerText.includes('نیازمند تأیید'));
   assert.equal((await metrics())[0],112000);
   await add('rate',{amount:105000});
   await action('market');await p.click('#readPrices');
   await p.waitForFunction(()=>document.querySelector('#marketResult').textContent.includes('دستی امروز'));
   assert.ok(await p.isDisabled('#marketResult input[value=USD]'));
   await p.uncheck('#autoBoard');await sub('close');
   const total=hits;await p.reload();await p.fill('#loginPass',pw);await p.click('#login button.primary');await p.waitForSelector('#nav [data-do="page:hub"]');await action('page:exchange');
   await shown();assert.equal(await p.locator('.marketTile').count(),5);assert.equal(hits,total);
   assert.equal((await metrics())[0],105000);
   for(const width of [320,390,1200]){
    await p.setViewportSize({width,height:844});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   await action('market');assert.equal(await p.isChecked('#autoBoard'),false);await sub('close');
   await p.context().close();console.log('PASS market board, watch list, explicit auto valuation, deduplication, jump and manual-rate guards, cached reload');
  }
  p=await fresh(320);
  assert.equal(await p.evaluate(()=>blank&&all.rows.length===0),true);
  await action('news');assert.match(await p.innerText('dialog'),/۲۵٫۳/);await sub('close');
  await action('switch');await action('page:reports');await action('period244');await action('range:7');
  assert.equal(await p.getAttribute('.periods .on','aria-pressed'),'true');
  await sub('close');await action('page:home');await action('eye');assert.equal(await p.locator('.plot svg,.ring').count(),0);
  await action('report');assert.equal(await p.locator('.meter').count(),0);await card('exit');await action('eye');
  await action('form:expense');assert.ok(await p.locator('#entry [name=amount]').evaluate(e=>e===document.activeElement));
  await fill({amount:'۲۵۰۰۰٫۵',category:'خوراک'});await submit();await closed();
  await action('report');await card('custom');await card('quick:last30');await card('tab:performance');
  await p.locator('.reportCategory').filter({hasText:'خوراک'}).click();
  assert.equal(await p.locator('#results .item').count(),1);
  await p.waitForSelector('#results .value:visible');
  assert.equal(await p.textContent('#results .value'),await p.evaluate(()=>money(25000.5)));
  await p.click('#results .item');await p.click('#backResults');await p.click('#backReport');
  assert.equal(await p.getAttribute('.periods [data-action="custom"]','aria-pressed'),'true');
  await card('custom');await p.fill('#dates [name=from]','1400/13/01');await card('submit');
  assert.match(await p.innerText('#dates #error'),/نامعتبر/);await card('close');
  await card('exit');
  await action('list:home');await p.click('#historyOptions summary');await p.selectOption('[name=pickKind]','expense');
  await p.fill('#query','خوراك');await p.waitForFunction(()=>document.querySelectorAll('#results .item').length===1);
  await p.click('#results .item');await p.click('#backResults');assert.equal(await p.inputValue('#query'),'خوراك');
  await p.click('#clearFilters');assert.equal(await p.inputValue('[name=pickKind]'),'');await sub('close');
  await action('page:loans');await action('form:loan');
  await fill({name:'وام آزمون',amount:200000,term:3});await submit();await sub('close');
  await p.locator('.loanRow [data-do^="form:payment:"]').click();await p.waitForSelector('#pay');await sub('close');
  await action('page:home');await p.locator('.dueRow').first().click();await p.waitForSelector('#pay');
  await submit();await p.waitForSelector('.leaseCard');await sub('close');
  assert.equal(await p.evaluate(()=>all.rows.filter(e=>e.kind==='payment').length),1);
  await action('page:home');await action('form:income');await sub('close');
  await action('page:property');await action('form:newPlace');await fill({name:'ملک سررسید',amount:50000000});await submit();
  await sub('form:lease');await fill({tenant:'نمونه',term:2,amount:500000});await submit();await sub('close');
  await action('page:home');await p.locator('.dueRow[data-do^="form:rent:"]').click();
  assert.equal(await p.inputValue('#entry [name=amount]'),await p.evaluate(()=>fa(500000)));
  await submit();await closed();
  assert.equal(await p.evaluate(()=>all.rows.at(-1).diff.income),500000);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await action('page:finance');await action('form:expense');await fill({amount:'۱۲۰۰۰۰۰'});
  assert.equal(await p.inputValue('#entry [name=amount]'),await p.evaluate(()=>fa(1200000)));
  await sub('close');
  assert.deepEqual(errors,[]);
  console.log('PASS 21.9 quick actions, reminders, privacy, period drill-down and search history');
  p=await fresh();
  assert.equal(await p.evaluate(()=>blank&&all.rows.length===0),true);
  await action('security');await secure();
  await action('form:newAccount');await fill({name:'نمونه',amount:'۵۰۰۰۰۰۰۰٫۱'});await submit();await sub('close');
  await action('page:home');await action('add');await sub('form:buy');
  await fill({quantity:100,amount:150000});await submit();await closed();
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
  await place();
  const archive=p.locator('dialog details').filter({hasText:'قراردادهای پایان‌یافته'});
  await archive.locator('summary').click();assert.ok((await archive.innerText()).includes('اول'));
  await sub('form:lease');await fill({tenant:'دوم',amount:2500000,term:3});await submit();
  await p.locator('dialog details').filter({hasText:'چک‌ها'}).locator('summary').click();
  await sub('newCheque:');await fill({amount:2500000,note:'۱۱'});await submit();
  await p.locator('dialog details').filter({hasText:'چک‌ها'}).locator('summary').click();
  await sub('clearCheque:');await submit();await sub('close');
  assert.equal(await p.evaluate(()=>Object.values(all.state.cheques)[0].status),'cleared');
  await action('page:finance');await action('budget');await fill({amount:1000000,category:'خرید'});await submit();
  await p.waitForFunction(()=>Object.keys(all.state.budgets||{}).length===1);await sub('close');
  await action('page:exchange');await action('market');
  await p.click('#readPrices');
  await p.waitForFunction(()=>document.querySelector('#marketResult').textContent.includes('هر دو منبع'));
  const feed=await p.evaluate(()=>{const t=Math.floor(Date.now()/1000)*1000,d=Book.localDay(t);return {v:2,updatedMs:t,updatedAt:new Date(t).toISOString(),jalali:{...d,m:d.m-1},rates:{USD:{source:'TGJU',stale:false,proxy:false,fetchedMs:t,toman:170000}}}});
  const primary='https://raw.githubusercontent.com/ahmadr59-ops/Sarafi-APP/rates/rates.json';
  const reply=json=>route=>route.fulfill({json,headers:{'Access-Control-Allow-Origin':'*'}});
  const older=await p.evaluate(f=>{
   const t=f.updatedMs-86400000,d=Book.localDay(t);
   f.updatedMs=f.rates.USD.fetchedMs=t;f.updatedAt=new Date(t).toISOString();f.jalali={...d,m:d.m-1};
   return f;
  },feed);
  await p.route(primary,reply(older),{times:1});await p.click('#readPrices');
  await p.waitForFunction(()=>document.querySelector('#marketResult').textContent.includes('آخرین نرخ معتبر'));
  assert.equal(await p.locator('#applyPrices').count(),0);
  await p.route(primary,reply(feed));
  await p.click('#readPrices');await p.click('#applyPrices');await closed();
  assert.equal(await p.evaluate(()=>all.state.rates.USD),170000);
  console.log('Passed budget, cheque clearance, protected price import');
  console.log('Passed FX, rials, correction, rent guard, partner payment, lease closure');
  for(const w of [320,390,768,1024,1366]){
   await p.setViewportSize({width:w,height:844});
   for(const k of ['home','hub','loans','finance','exchange','property','budgets','reports','more']){
    await action('page:'+k);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),w+' '+k);
   }
  }
  await action('report');await card('custom');await card('quick:last30');await p.waitForSelector('#plot svg');await card('exit');
  await action('list:home');await p.fill('#query','خرید');await p.waitForTimeout(200);assert.ok(await p.locator('#results button').count());await sub('close');
  await action('offline');await p.click('#prepareOffline');await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  // Wait for all three package probes before intentionally killing the origin.
  await p.waitForSelector('#offlineState.ready',{timeout:12000});await sub('close');
  const before=await snapshot();
  assert.ok(await p.evaluate(()=>localStorage.getItem(vault.vaultKey).startsWith('plus-idb-1:')));
  // WebKit's offline emulation can abort navigations before dispatching to a worker.
  // Stop the HTTP origin for both engines so no asset can come from the server.
  const port=server.address().port;
  await new Promise(resolve=>{server.close(resolve);server.closeAllConnections()});
  if(b.browserType()===chromium)await p.context().setOffline(true);
  await p.reload();await p.fill('#loginPass',pw);await p.click('#login button.primary');await p.waitForSelector('#view:visible');
  assert.equal(await snapshot(),before);
  await action('report');await p.waitForSelector('#plot svg');await card('exit');
  await new Promise(resolve=>server.listen(port,'127.0.0.1',resolve));
  if(b.browserType()===chromium)await p.context().setOffline(false);
  await action('page:more');await action('backups');await p.click('#previousDevice');await p.fill('#currentPass',pw);await submit();await p.waitForSelector('#recover0',{state:'attached'});await p.click('dialog details:has(#recover0) summary');await p.waitForSelector('#recover0');await sub('close');
  console.log('Passed responsive pages, report, search, encrypted local snapshot and offline relaunch');
  p=await fresh();
  await action('page:more');await action('intake');await p.click('#auditAdvanced');await p.click('#openIndependent');
  await action('keepPlus');await secure();const old=await snapshot();
  await action('backups');await p.click('#makeFile');await p.fill('#currentPass',pw);await p.fill('#passOne',pw);await p.fill('#passTwo',pw);await submit();
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('a[download]')]);
  const buffer=fs.readFileSync(await file.path());
  p=await fresh();await action('backups');await p.click('#readFile');await p.setInputFiles('#fileInput',{name:'test.json',mimeType:'application/json',buffer});
  await p.fill('#currentPass',pw);await submit();await secure();
  assert.equal(await snapshot(),old);assert.deepEqual(errors,[]);
  console.log('Passed 3-source migration and verified restore in fresh context');
  {
   const books=()=>p.evaluate(()=>Object.fromEntries(['studio.sandbox.1','studio.practice.2',vault.plusKey(true),vault.plusKey(false)].map(k=>[k,vault.current(k)])));
   const original=await books();
   await action('backups');await p.click('#makeAll');await p.fill('#currentPass',pw);await submit();
   const [saved]=await Promise.all([p.waitForEvent('download'),p.click('a[download]',{timeout:12000})]);
   const archive={name:'all.json',mimeType:'application/json',buffer:fs.readFileSync(await saved.path())};
   const inspectArchive=async()=>{
    await action('backups');await p.click('#readFile');await p.setInputFiles('#fileInput',archive);
    await p.fill('#currentPass',pw);await submit();await p.waitForSelector('#recover0',{state:'attached'});await p.click('dialog details:has(#recover0) summary');await p.waitForSelector('#recover0');
   };
   await sub('close');await inspectArchive();assert.equal(await p.locator('#restoreAll').count(),0);
   await p.context().close();p=await fresh(320);await inspectArchive();await p.click('#restoreAll');await secure();
   assert.deepEqual(await books(),original);
   await p.reload();await p.fill('#loginPass',pw);await p.click('#login button.primary');await p.waitForSelector('#view:visible');
   assert.deepEqual(await books(),original);
   console.log('PASS all books verified before export, protected destinations preserved, round trip on a blank device');
  }
  p=await fresh(320);
  await action('page:more');await action('intake');
  await p.click('#auditPartner');
  const prompt='#matchPartner select[name=bank]';
  assert.equal(await p.inputValue(prompt),'');
  assert.equal(await p.locator(prompt+' option').count(),3);
  await p.selectOption(prompt,'1');await submit();await p.click('#openIndependent');await closed();
  assert.deepEqual(await p.evaluate(()=>[sourceIds('partner_p1'),all.summary.partners,all.rows.find(t=>t.id==='b_shop').diff.expense]),[['pay'],4100000,1500000]);
  await action('leaveMigration');await action('page:more');await action('intake');
  await p.click('#auditIncoming');
  const legs=p.locator('#matchPartner input[name=leg]');
  await legs.first().check();await submit();
  assert.match(await p.innerText('#matchIssue'),/جمع ردیف/);
  await legs.last().check();await submit();await p.click('#openIndependent');await closed();
  assert.deepEqual(await p.evaluate(()=>[all.summary.receivables,all.summary.partners,all.summary.cash,sourceIds('pl_2_p1')]),[6900000,0,187100000,['second']]);
  await action('page:property');await action('place:p_apt');await sub('form:payPartner');
  const beforeReceipt=await p.evaluate(()=>[all.state.income,all.summary.net]);
  await fill({amount:'900000'});await submit();await closed();
  assert.deepEqual(await p.evaluate(()=>[all.state.income,all.summary.net,all.summary.receivables]),[...beforeReceipt,6000000]);
  console.log('PASS two bank credits, partial settlement and unchanged net');
  await action('leaveMigration');await action('page:more');await action('intake');
  const originals=require('./partner-fixture.cjs')(true);
  originals[0].cats.expense.push({id:'food',n:'خوراک'});
  originals[0].budgetMonths={'1405_0':{food:500000},'1405_8':{food:1000000}};
  const date={y:1405,m:6,d:1};
  originals[1].state.counts=[{id:'one',cur:'USD',loc:'safe',amt:0,expected:1.55,date}];
  originals[2].state.properties[0].prices=[{date,value:1100000000}];
  const input=originals.map((o,i)=>({name:'source-'+i+'.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(o))}));
  await p.setInputFiles('#auditPick',input);await p.click('#auditRun');
  await p.waitForSelector('#matchPartner');
  const bank='#matchPartner select[name=bank]';
  assert.equal(await p.inputValue(bank),'');
  assert.equal(await p.locator('#openIndependent').count(),0);
  assert.ok(await p.evaluate(()=>document.querySelector('#matchPartner').scrollWidth<=document.querySelector('#matchPartner').clientWidth));
  await p.selectOption(bank,'0');
  await fill({part0:'۱۰۰۰۰۰۰',part1:'۴۰۰۰۰۰'});await submit();
  assert.ok((await p.innerText('#matchIssue')).includes('جمع سهم'));
  await fill({part1:'۵۰۰۰۰۰'});await submit();
  await p.click('#undoMatch');assert.equal(await p.inputValue(bank),'');
  await p.selectOption(bank,'0');await fill({part0:'1000000',part1:'500000'});await submit();
  await p.click('#openIndependent');await closed();
  assert.deepEqual(await p.evaluate(()=>[all.state.partnerDue.p_apt,all.state.partnerDue.p_shop,all.summary.cash]),[4600000,1500000,203100000]);
  await action('page:property');
  for(const [id,amount] of [['p_apt',1000000],['p_shop',500000]]){
   await action('place:'+id);
   const item=p.locator('dialog [data-do="detail:partner_p1"]');
   assert.ok((await item.innerText()).includes(await p.evaluate(n=>money(n),amount)));
   await item.click();assert.equal(await p.locator('dialog [data-do="reverse:partner_p1"]').count(),0);await sub('close');
  }
  await action('place:p_apt');assert.match(await p.locator('dialog[open]').innerText(),/سوابق ارزش کل ملک/);await sub('close');
  await action('page:finance');await action('budget');await p.selectOption('[name=budgetMonth]',String(1405*12));
  assert.ok((await p.locator('dialog[open]').innerText()).includes(await p.evaluate(()=>money(500000))));await sub('close');
  await action('page:exchange');await action('currency:USD');await sub('detail:count_one');
  assert.match(await p.locator('dialog[open]').innerText(),/موجودی دفتر هنگام شمارش/);await sub('close');
  await action('keepPlus');await secure();
  assert.deepEqual(await p.evaluate(()=>sourceIds('partner_p1')),['pay']);
  assert.deepEqual(errors,[]);
  console.log('PASS explicit bank match, amount validation, back, two property ledgers and protected save');
  p=await fresh(320);await action('security');await secure();
  await action('form:newPlace');await fill({name:'ملک مشترک',amount:100000000});
  await p.locator('#setup summary').first().click();await fill({share:60,partner:'آزمایشی'});
  await p.selectOption('#setup [name=collector]','partner');await submit();
  await sub('form:rent');await fill({amount:1000000});
  assert.equal(await p.locator('#entry [name=account]').isVisible(),false);
  await submit();await closed();
  assert.deepEqual(await p.evaluate(()=>[all.state.income,all.summary.receivables,all.summary.cash]),[600000,600000,0]);
  await action('page:exchange');await action('form:buy');
  await sub('form:newAccount');await fill({name:'بانک',amount:5000000});await submit();await sub('close');
  await action('page:exchange');await add('buy',{quantity:10,amount:100000});await action('currency:USD');
  await sub('form:fxCount');await fill({units:'۹٫۵'});await submit();await p.waitForSelector('dialog [data-do^="detail:"]');
  assert.deepEqual(await p.evaluate(()=>[all.state.qty.USD,all.rows.at(-1).amount,all.rows.at(-1).expected,all.rows.at(-1).diff.net]),[1000,950,1000,0]);
  assert.deepEqual(errors,[]);console.log('PASS native partner collections without bank account and FX physical count');
  {
   p=await fresh(320);await action('security');await secure();
   await action('form:newAccount');await fill({name:'رفاه تست',amount:'500000'});await submit();await sub('close');
   const now=await p.evaluate(()=>Object.values(Book.localDay()).join('/'));
   const hdr='###SMS\n'+new Date().toISOString()+'\nREFAH\n';
   const sms1=hdr+'بانک رفاه\nبرداشت 100,000-\nفروشگاه سوپرمارکت بهار\nمانده 4,900,000\n'+now+' 10:00';
   const sms2=hdr+'بانک رفاه\nبرداشت 200,000-\nمانده 4,700,000\n'+now+' 10:05';
   await action('page:finance');await action('sms');
   await p.fill('#pasteText',sms2+'\n'+sms1);await p.click('#messageForm button.primary');
   const inbox=p.locator('#smsList button');await inbox.nth(1).waitFor();
   // Default order must be oldest -> newest.
   assert.match(await inbox.first().innerText(),/10:00/);
   assert.match(await inbox.nth(1).innerText(),/10:05/);
   // Opening the newer SMS must explain that an older SMS for the same account is pending.
   await inbox.nth(1).click();
   assert.match(await p.innerText('#smsEffect'),/قدیمی‌تر/);
   assert.doesNotMatch(await p.innerText('#smsEffect'),/دارای اختلاف/);
   await sub('sms');
   // Opening the oldest SMS must show inline unit toggle, pre-selected expense, auto-category, and universal note.
   await inbox.first().click();
   assert.equal(await p.locator('select[name=unit]').count(),0);
   assert.ok(await p.isVisible('.smsUnitBar'));
   assert.equal(await p.inputValue('[name=purpose]'),'expense');
   assert.equal(await p.inputValue('[name=category]'),'سوپرمارکت و میوه');
   assert.ok(await p.isVisible('#smsNoteBox [name=smsNote]'));
   await p.fill('[name=smsNote]','میوه تازه');
   // Check Jalali calendar picker & zero overflow at 320px.
   assert.equal(await p.evaluate(()=>modal.scrollWidth<=modal.clientWidth),true);
   await p.click('.jCalBtn[data-jcal="when"]');
   await p.waitForSelector('.jCalSheet');
   assert.equal(await p.evaluate(()=>document.querySelector('.jCalSheet').scrollWidth<=document.querySelector('.jCalSheet').clientWidth),true);
   await p.click('.jCalGrid button.isToday, .jCalGrid button.isSelected');
   await p.waitForSelector('.jCalOverlay',{state:'detached'});
   // Verify balance match and primary "ثبت و پیامک بعدی" flow.
   assert.match(await p.innerText('#smsEffect'),/هم‌خوان با بانک/);
   await p.click('#smsNext');
   await p.waitForFunction(()=>document.querySelector('#smsEffect')?.innerText.includes('هم‌خوان با بانک'));
   await p.fill('[name=smsNote]','قبض موبایل');
   await p.click('#smsSave');
   await p.waitForSelector('dialog [data-do^="reverse:"]');
   await sub('close');
   await p.locator('#view [data-do^="detail:"]').filter({hasText:'میوه تازه'}).first().click();
   assert.match(await p.locator('dialog[open]').innerText(),/سوپرمارکت و میوه/);
   assert.deepEqual(errors,[]);
   console.log('PASS 21.5 chronological SMS reconciliation, inline unit toggle, auto-category, Jalali picker and universal notes');
  }
  {
   p=await fresh(320);await action('security');await secure();
   // 1. Bank-first account creation with auto-IR IBAN and card color
   await action('form:newAccount');
   assert.ok(await p.isVisible('#setup select[name=bank]'));
   assert.ok(await p.isVisible('#setup .colorSwatches'));
   await p.selectOption('#setup [name=bank]','meli');
   await fill({name:'جاری ملی',amount:'10000000',card:'6037991122334455',iban:'123456789012345678901234'});
   assert.equal(await p.inputValue('#setup [name=iban]'),'IR123456789012345678901234');
   await submit();
   // Account statement: copy buttons, running balance, and zero overflow at 320px
   await p.waitForSelector('.accHeroHead');
   assert.ok(await p.locator('[data-copy="6037991122334455"]').count()===1);
   assert.ok(await p.locator('[data-copy="IR123456789012345678901234"]').count()===1);
   assert.equal(await p.evaluate(()=>modal.scrollWidth<=modal.clientWidth),true);
   await sub('close');
   // Add tagged expense to test category icon badge, day header, running balance, and #tags report
   await action('page:finance');
   await add('expense',{amount:'250000',category:'سوپرمارکت و میوه',note:'خرید میوه #سفر'});
   assert.ok(await p.locator('#view .catBadge').count()>=1);
   assert.ok(await p.locator('#view .miniTag').filter({hasText:'#سفر'}).count()>=1);
   await p.locator('#view [data-do^="account:"]').first().click();
   await p.waitForSelector('#accLedger');
   assert.ok(await p.locator('#accLedger .dayHdr').count()>=1);
   assert.ok(await p.locator('#accLedger .runBal').count()>=1);
   assert.equal(await p.evaluate(()=>modal.scrollWidth<=modal.clientWidth),true);
   await sub('close');
   await action('tagsReport');
   assert.match(await p.innerText('dialog'),/#سفر/);
   assert.match(await p.innerText('dialog'),/۲۵۰٬۰۰۰/);
   await sub('close');
   // 2. Loan with paidBeforeCount=12 & defaultInterest -> numbered from قسط ۱۳, SVG progress ring, tabbed schedule
   await action('form:loan');
   await fill({name:'وام مسکن',lender:'بانک ملی',amount:'1000000',term:'12',paidBeforeCount:'12'});
   assert.match(await p.innerText('#loanCountHint'),/۲۴/);
   assert.match(await p.innerText('#loanCountHint'),/۱۳/);
   await p.locator('#loanPrincipalBox summary').click();
   await fill({principal:'10000000',defaultInterest:'200000'});
   await submit();
   await p.waitForSelector('.loanRingWrap');
   assert.match(await p.innerText('.loanHero'),/۱۲ از ۲۴ قسط/);
   assert.match(await p.innerText('.loanRingWrap'),/۵۰٪/);
   assert.match(await p.innerText('#loanSchedList'),/قسط ۱۳/);
   assert.equal(await p.evaluate(()=>modal.scrollWidth<=modal.clientWidth),true);
   // Check prior tab
   await p.click('[data-loan-tab="prior"]');
   assert.match(await p.innerText('#loanSchedList'),/قسط ۱۲/);
   // Pay installment -> defaultInterest auto-fills principal split (800k principal / 200k interest)
   await p.click('[data-loan-tab="unpaid"]');
   await sub('form:payment:');
   await p.waitForSelector('.loanSplitBox');
   assert.match(await p.innerText('.loanSplitBox'),/۸۰۰٬۰۰۰/);
   assert.match(await p.innerText('.loanSplitBox'),/۲۰۰٬۰۰۰/);
   await submit();
   await p.waitForSelector('.loanRingWrap');
   assert.match(await p.innerText('.loanHero'),/۱۳ از ۲۴ قسط/);
   // 3. SMS-linked loan payment can be edited and unassigned back to expense
   const now=await p.evaluate(()=>Object.values(Book.localDay()).join('/'));
   await sub('close');await action('sms');
   if(!await p.isVisible('#pasteText'))await p.locator('dialog summary').first().click();
   await p.fill('#pasteText','بانک ملی\nپرداخت قسط 1,000,000 تومان\n'+now+' 12:00');
   await p.click('#messageForm button.primary');
   await p.waitForSelector('[data-purpose="payment"]');
   await p.click('[data-purpose="payment"]');
   await p.selectOption('[name=loan]',await p.evaluate(()=>Object.keys(all.state.loans)[0]));
   await p.click('#smsSave');
   await p.waitForSelector('#pay');
   if(await p.isVisible('#duplicatePayment input'))await p.check('#duplicatePayment input');
   await submit();
   await p.waitForSelector('.loanRingWrap');
   await p.click('[data-loan-tab="paid"]');
   await p.locator('#loanSchedList details.dueReceipts summary').last().click();
   await p.locator('#loanSchedList .dueReceiptRow').last().click();
   assert.ok(await p.locator('[data-do^="form:editPayment:"]').count()===1);
   assert.ok(await p.locator('[data-do^="unpay:"]').count()===1);
   await sub('form:editPayment:');
   await fill({part:'750000',note:'قسط اصلاح‌شده'});
   await submit();
   await p.waitForSelector('.loanRingWrap');
   assert.deepEqual(await p.evaluate(()=>all.state.loans[Object.keys(all.state.loans)[0]].principal),8450000);
   await p.click('[data-loan-tab="paid"]');
   await p.locator('#loanSchedList details.dueReceipts summary').last().click();
   await p.locator('#loanSchedList .dueReceiptRow').last().click();
   await sub('unpay:');await p.click('#yes');
   await p.waitForSelector('[data-do^="reverse:"]');
   assert.deepEqual(await p.evaluate(()=>[all.rows.at(-1).kind,all.receipts.size,all.state.loans[Object.keys(all.state.loans)[0]].principal]),['expense',1,9200000]);
   await sub('close');
   // Verify KPI cards on Property and Exchange tabs at 320px
   for(const pg of ['property','exchange','finance','home']){
    await action('page:'+pg);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow on '+pg);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS 21.6 bank emblems, auto-IR IBAN, copy, running balance, #tags, loan ring/paidBefore/defaultInterest, SMS loan edit & unassign');
  }
  {
   // Synthetic overpayment and universal backup/restore
   p=await fresh(320);await action('security');await secure();
   await action('form:newAccount');await fill({name:'بانک رفاه ۱',amount:'20000000'});await submit();await p.waitForSelector('.accHeroHead');await sub('close');
   await action('page:loans');await action('form:loan');
   await fill({name:'بانک رفاه ۱',amount:'1000000',term:'10'});await submit();await p.waitForSelector('.loanRingWrap');await sub('close');
   const now=await p.evaluate(()=>Object.values(Book.localDay()).join('/'));
   await action('sms');
   if(!await p.isVisible('#pasteText'))await p.locator('dialog summary').first().click();
   await p.fill('#pasteText','بانک رفاه\nبرداشت 5,500,000-\nبابت تسهیلات\n'+now+' 10:00');
   await p.click('#messageForm button.primary');
   await p.waitForSelector('[data-sms-unit="تومان"]');await p.click('[data-sms-unit="تومان"]');
   await p.waitForSelector('[data-purpose="payment"]');await p.click('[data-purpose="payment"]');
   await p.selectOption('[name=loan]',await p.evaluate(()=>Object.keys(all.state.loans)[0]));
   await p.click('#smsSave');await p.waitForSelector('#pay');
   // #excessBox must be visible immediately with zero error blocking submit
   assert.ok(await p.isVisible('#excessBox'));
   assert.equal(await p.evaluate(()=>modal.scrollWidth<=modal.clientWidth),true);
   assert.doesNotMatch(await p.innerText('#effect'),/برای تخصیص مازاد/);
   // Choose "کسر از انتهای وام" (end) -> installment #1 settles and end installments decrease, keeping #2 next!
   await p.click('[data-emode="end"]');
   assert.match(await p.innerText('#effect'),/قسط ۲/);
   assert.match(await p.innerText('#effect'),/کسر از انتهای وام/);
   await submit();await p.waitForSelector('.loanRingWrap');
   const loanAfterEnd=await p.evaluate(()=>{
    const l=Object.values(all.state.loans)[0];
    return {nextIdx:Book.period(l).index,lastPaid:l.schedule.at(-1).paid,paid:l.paid};
   });
   assert.equal(loanAfterEnd.nextIdx,1);
   assert.equal(loanAfterEnd.lastPaid,1000000);
   assert.equal(loanAfterEnd.paid,5500000);
   await sub('close');
   // Test single-installment overpayment even > remaining total
   const leftNow=await p.evaluate(()=>Book.period(Object.values(all.state.loans)[0]).left);
   await action('page:loans');await p.locator('.loanRow [data-do^="form:payment:"]').first().click();
   await p.waitForSelector('#pay');
   await fill({amount:String(leftNow+50000)});
   assert.ok(await p.isVisible('#excessBox'));
   assert.equal(await p.inputValue('[name=excessMode]'),'single');
   assert.equal(await p.isDisabled('[data-emode="next"]'),true);
   assert.equal(await p.isDisabled('[data-emode="end"]'),true);
   await submit();await p.waitForSelector('.loanRingWrap');
   // Export single-book backup and restore directly on a fresh unsecured device (no prior password!)
   await sub('close');await action('page:more');await action('backups');
   await p.click('#makeFile');await p.fill('#currentPass',pw);await p.fill('#passOne',pw);await p.fill('#passTwo',pw);await submit();
   const [singleDl]=await Promise.all([p.waitForEvent('download'),p.click('a[download]')]);
   const singleBuf=fs.readFileSync(await singleDl.path());
   const exportedNet=await p.evaluate(()=>all.summary.net);
   // Export full all-books backup too
   await sub('close');await action('backups');
   await p.click('#makeAll');await p.fill('#currentPass',pw);await submit();
   const [allDl]=await Promise.all([p.waitForEvent('download'),p.click('a[download]')]);
   const allBuf=fs.readFileSync(await allDl.path());
   await p.context().close();
   // Fresh device (unsecured) restores single-book practice backup directly in 1 flow!
   p=await fresh(320);
   await action('page:more');await action('backups');await p.click('#readFile');
   await p.setInputFiles('#fileInput',{name:'studio-practice.json',mimeType:'application/json',buffer:singleBuf});
   await p.fill('#currentPass',pw);await submit();
   await p.waitForSelector('#passOne');await p.fill('#passOne',pw);await p.fill('#passTwo',pw);await submit();
   await closed();
   assert.equal(await p.evaluate(()=>all.summary.net),exportedNet);
   await p.context().close();
   // Fresh device where demo mode was modified (!vault.empty() && !vault.secured()) still shows #restoreAll!
   p=await fresh(320);
   await action('switch');await action('form:expense');await fill({amount:'1000',category:'تست'});await submit();await closed();
   await action('page:more');await action('backups');await p.click('#readFile');
   await p.setInputFiles('#fileInput',{name:'Sarmaye-PLUS-All.json',mimeType:'application/json',buffer:allBuf});
   await p.fill('#currentPass',pw);await submit();
   await p.waitForSelector('#restoreAll');await p.click('#restoreAll');await p.check('#confirmDrafts');await secure();
   await closed();
   assert.equal(await p.evaluate(()=>all.summary.net),exportedNet);
   await p.context().close();
   // Unencrypted legacy Sarmaye-APP JSON with backdated tx before account opening restores with NO password!
   p=await fresh(320);
   const legacyJson=JSON.stringify({
    schemaVersion:2,cats:{income:[],expense:[{id:'f',n:'خوراک'}]},
    accounts:[{id:'b1',name:'رفاه قدیمی',kind:'bank',openTxId:'op1'}],
    tx:[
     {id:'early',accId:'b1',y:1405,m:8,day:1,tp:'expense',a:100000,cat:'f'},
     {id:'op1',accId:'b1',y:1405,m:8,day:10,tp:'income',a:2000000,nature:'opening',isOpening:true}
    ]
   });
   await action('page:more');await action('backups');await p.click('#readFile');
   await p.setInputFiles('#fileInput',{name:'sarmaye_bk.json',mimeType:'application/json',buffer:Buffer.from(legacyJson)});
   await p.waitForFunction(()=>document.querySelector('#detectedBackupInfo')?.textContent.includes('بدون‌رمز'));
   assert.equal(await p.isVisible('#filePassWrap'),false);
   await submit();await p.waitForSelector('#openIndependent');await p.click('#openIndependent');await closed();
   assert.equal(await p.evaluate(()=>all.summary.cash),1900000);
   assert.deepEqual(errors,[]);
   console.log('PASS 21.7 3-mode loan overpayment (end/single), single-book fresh restore, non-empty unsecured full restore & passwordless legacy Sarmaye-APP import');
   await p.context().close();
  }
  {
   // v21.8 E2E: numeric Persian PIN, show/hide eye toggle, multi-reload Face ID (string secret),
   // active tab preservation across lock, close-only lock (-1), authenticated repairBio & legacy needsBioUpgrade prompt.
   p=await fresh(360);await action('security');
   await p.click('[data-secret-kind="pin"]');
   await p.fill('#passOne','۱۲۳۴');await p.fill('#passTwo','۱۲۳۴');
   assert.equal(await p.getAttribute('#passOne','inputmode'),'numeric');
   await p.click('[data-pw-toggle="passOne"]');
   assert.equal(await p.getAttribute('#passOne','type'),'text');
   await p.click('[data-pw-toggle="passOne"]');
   assert.equal(await p.getAttribute('#passOne','type'),'password');
   await submit();await closed();
   await action('page:property');
   await action('form:newPlace');await fill({name:'آپارتمان تست قفل',amount:1000000000});await submit();
   await p.waitForSelector('dialog[open] >> text=ویرایش مشخصات و خرید');await sub('close');
   // Check lock screen remembers PIN numeric mode and unlocks with English digits
   await action('page:more');await action('security');await p.click('#now');
   await p.waitForSelector('#loginPass');
   assert.equal(await p.getAttribute('#loginPass','inputmode'),'numeric');
   assert.equal(await p.evaluate(()=>gate.scrollWidth<=gate.clientWidth),true);
   await p.fill('#loginPass','1234');await p.click('#login button.primary');await p.waitForSelector('#view:visible');
   assert.equal(await p.evaluate(()=>page),'more');
   // Enroll Face ID (PRF) and verify across 2 full page reloads
   await action('security');
   const mockBio=()=>p.evaluate(()=>{
    window.PublicKeyCredential=class{};
    const raw=new Uint8Array([9,8,7,6,5,4,3,2]).buffer;
    const auth=new Uint8Array(37);auth[32]=5;
    window.__bioCalls=(window.__bioCalls||0);
    Object.defineProperty(navigator,'credentials',{configurable:true,value:{
     create:async opts=>{window.__bioCalls++;window.__lastCreateOpts=opts;return {rawId:raw,response:{getTransports:()=>['internal','hybrid'],getAuthenticatorData:()=>auth.buffer},getClientExtensionResults:()=>({prf:{results:{first:new Uint8Array(32).buffer}}})}},
     get:async opts=>{window.__bioCalls++;window.__lastGetOpts=opts;return {rawId:raw,response:{authenticatorData:auth.buffer},getClientExtensionResults:()=>({prf:{results:{first:new Uint8Array(32).buffer}}})}}
    }});
   });
   await mockBio();
   await p.click('#register');await p.fill('#currentPass','1234');await submit();
   await p.waitForSelector('#enrollFaceId');await p.click('#enrollFaceId');
   await p.waitForSelector('#repairBio');
   assert.equal(await p.evaluate(()=>vault.bioMode()==='prf'&&!vault.needsBioUpgrade()),true);
   // Switch to property tab, lock, reload (#1) & unlock with Face ID
   await sub('close');await action('page:property');
   await p.evaluate(()=>lockScreen(false));await p.waitForSelector('#deviceLogin');
   await p.click('#deviceLogin');await p.waitForSelector('#view:visible');
   assert.equal(await p.evaluate(()=>page),'property');
   await p.reload();await p.waitForSelector('#deviceLogin');await mockBio();
   await p.click('#deviceLogin');await p.waitForSelector('#view:visible');
   await p.reload();await p.waitForSelector('#deviceLogin');await mockBio();
   await p.click('#deviceLogin');await p.waitForSelector('#view:visible');
   assert.deepEqual(await p.evaluate(()=>window.__lastGetOpts.publicKey.allowCredentials[0].transports),['internal']);
   // Close-only lock (-1): 1h visibility hidden/visible does NOT lock; pagehide DOES lock
   await action('page:more');await action('security');
   await p.selectOption('#lockDelay','-1');await p.fill('#currentPass','1234');await submit();await p.waitForSelector('#repairBio');
   await sub('close');await action('page:finance');
   await p.evaluate(()=>{
    const now=Date.now;
    try{
     Object.defineProperty(document,'hidden',{configurable:true,value:true});
     document.dispatchEvent(new Event('visibilitychange'));
     Date.now=()=>now()+3600000;
     Object.defineProperty(document,'hidden',{configurable:true,value:false});
     document.dispatchEvent(new Event('visibilitychange'));
    }finally{Date.now=now}
   });
   assert.equal(await p.evaluate(()=>!studioLocked&&page==='finance'),true);
   await p.evaluate(()=>{window.dispatchEvent(new Event('pagehide'));window.dispatchEvent(new Event('pageshow'))});
   await p.waitForSelector('#deviceLogin');
   // Confirm password before starting passkey repair
   await p.click('#deviceLogin');await p.waitForSelector('#view:visible');
   assert.equal(await p.evaluate(()=>page),'finance');
   await action('page:more');await action('security');await mockBio();
   await p.click('#repairBio');await p.fill('#currentPass','1234');await submit();await p.waitForSelector('#enrollFaceId');await p.click('#enrollFaceId');
   await p.waitForSelector('#removeKey');
   // A previous IDB binding is disabled and removed on authenticated entry.
   await p.evaluate(async()=>{
    const env=JSON.parse(device.getItem(vault.vaultKey));
    env.bio.mode='idb';
    env.bio.v=2;
    await device.setItem(vault.vaultKey,JSON.stringify(env));
    lockScreen(false);
   });
   await p.waitForSelector('#loginPass');
   assert.equal(await p.locator('#deviceLogin').count(),0);
   await p.fill('#loginPass','١٢٣٤');await p.click('#login button.primary');
   await p.waitForSelector('#view:visible');
   assert.equal(await p.evaluate(()=>!vault.paired()&&!vault.needsBioUpgrade()),true);
   assert.deepEqual(errors,[]);
   console.log('PASS 21.8 Persian/English PIN, eye toggle, multi-reload PRF Face ID, tab preservation, close-only lock, authenticated repair & legacy upgrade');
   await p.context().close();
  }
  {
   // v21.9 E2E: 3-way installment triad, origin contract date, 0% Qarz-ul-Hasana, defaultAccount,
   // resize loanEdit + bulk update, anytime balanceCheck, non-contiguous dueIndices, coupled part<->interestPart,
   // early payoff (settleEarly) with forgiven interest, and safe loan deletion.
   p=await fresh(320);await action('security');await secure();
   await action('form:newAccount');await fill({name:'بانک اصلی',amount:'200000000'});await submit();await p.waitForSelector('.accHeroHead');await sub('close');
   await action('form:newAccount');await fill({name:'بانک دوم',amount:'50000000'});await submit();await p.waitForSelector('.accHeroHead');await sub('close');
   const acc2=await p.evaluate(()=>Object.keys(accounts)[1]);
   await action('page:loans');await action('form:loan');
   assert.equal(await p.evaluate(()=>modal.scrollWidth<=modal.clientWidth),true);
   await fill({name:'وام ۳۶ ماهه',amount:'1000000',totalCount:'36',paidBeforeCount:'14'});
   assert.equal(await p.inputValue('#setup [name=term]'),'۲۲');
   await p.click('[data-smode="origin"]');
   await p.fill('#setup [name=start]','1404/8/5');
   await p.click('[data-dmode="zero"]');
   assert.equal(await p.inputValue('#setup [name=principal]'),await p.evaluate(()=>fa(22000000)));
   await p.selectOption('#setup [name=defaultAccount]',acc2);
   await submit();await p.waitForSelector('.loanRingWrap');
   assert.match(await p.innerText('.loanHero'),/۱۴ از ۳۶ قسط/);
   // Anytime balanceCheck on already-principaled loan (15M <= 19.2M resized schedule)
   await sub('form:balanceCheck:');
   await p.fill('#checkBalance [name=value]','15000000');
   await submit();await p.waitForSelector('.loanRingWrap');
   assert.match(await p.innerText('.loanHero'),/۱۵٬۰۰۰٬۰۰۰/);
   // Check resize (36 -> 30 total, i.e., 22 -> 16 open) + 1-tap bulk update
   await sub('loanEdit:');
   assert.equal(await p.evaluate(()=>modal.scrollWidth<=modal.clientWidth),true);
   await p.fill('#loanEditForm [name=totalCount]','30');
   assert.equal(await p.inputValue('#loanEditForm [name=openCount]'),'۱۶');
   await p.fill('#loanEditForm [name=bulkAmount]','1200000');
   await p.click('#applyBulkSched');
   await submit();await p.waitForSelector('.loanRingWrap');
   assert.match(await p.innerText('.loanHero'),/۱۴ از ۳۰ قسط/);
   // Verify non-contiguous multi-due payment (#1 and #3 -> index 0 and 2) + defaultAccount preselect + coupled interestPart<->part
   await p.check('[data-loan-due="0"]');
   await p.check('[data-loan-due="2"]');
   await p.click('#paySelectedDues');await p.waitForSelector('#pay');
   assert.equal(await p.inputValue('#pay [name=account]'),acc2);
   assert.equal(await p.evaluate(()=>modal.scrollWidth<=modal.clientWidth),true);
   await p.fill('#pay [name=interestPart]','400000');
   assert.equal(await p.inputValue('#pay [name=part]'),await p.evaluate(()=>fa(2000000)));
   await submit();await p.waitForSelector('.loanRingWrap');
   assert.deepEqual(await p.evaluate(()=>{
    const s=all.state.loans[Object.keys(all.state.loans)[0]].schedule;
    return [s[0].paid,s[1].paid,s[2].paid,all.state.loans[Object.keys(all.state.loans)[0]].principal];
   }),[1200000,0,1200000,13000000]);
   // Early payoff with forgiven bank interest
   await sub('settleLoan:');await p.waitForSelector('#pay');
   await p.fill('#pay [name=amount]','13500000');
   assert.match(await p.innerText('#settleQuickBox'),/بخشش سود/);
   await submit();await p.waitForSelector('.loanRingWrap');
   assert.deepEqual(await p.evaluate(()=>{
    const l=all.state.loans[Object.keys(all.state.loans)[0]];
    return [l.principal,Book.period(l).left,l.settledEarly];
   }),[0,0,true]);
   await sub('close');
   // Create draft loan and delete it cleanly via #delLoanBtn
   await action('form:loan');await fill({name:'وام اشتباهی',amount:'500000',term:'5'});
   await submit();await p.waitForSelector('.loanRingWrap');
   await sub('loanEdit:');await p.click('#delLoanBtn');await p.click('#yes');
   await p.waitForFunction(()=>Object.keys(all.state.loans).length===1);
   assert.deepEqual(errors,[]);
   console.log('PASS 21.9 loan triad, origin date, 0% mode, defaultAccount, resize+bulk edit, anytime balanceCheck, non-contiguous dueIndices, coupled split, settleEarly & delete');
  }
 }catch(e){if(p)console.error((await p.locator('body').innerText()).slice(-450));throw e}
 finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
