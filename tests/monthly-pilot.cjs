'use strict';
// Offline, disposable ledger. Set PILOT_OUT outside the repo to save evidence.
const {books}=require('./ux23-fixture.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),out=process.env.PILOT_OUT;
const types={js:'text/javascript',html:'text/html',css:'text/css',woff2:'font/woff2',png:'image/png',webmanifest:'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const name=req.url.split('?')[0].slice(1)||'index.html',type=types[name.split('.').pop()];
 if(!/^[\w.-]+$/.test(name)||!type||!fs.existsSync(path.join(root,name))){res.writeHead(404);return res.end()}
 res.setHeader('content-type',type);res.end(fs.readFileSync(path.join(root,name)));
});
async function run(){
 const engine=process.env.BROWSER||'chromium';
 const browser=await require('playwright')[engine].launch(engine==='chromium'&&process.env.CHROME?{executablePath:process.env.CHROME}:{});
 try{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const url='http://127.0.0.1:'+server.address().port+'/',pw=crypto.randomUUID();
  const p=await browser.newPage({viewport:{width:390,height:844},colorScheme:'light',locale:'fa-IR',timezoneId:'Asia/Tehran',hasTouch:true,isMobile:true,serviceWorkers:'block'});
  const errors=[],evidence={};
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const click=s=>p.locator(s).first().click(),act=a=>click('[data-do="'+a+'"]:visible');
  const amount='#entry [name=amount]',send='#entry button[type=submit]';
  const shot=async name=>{
   await p.evaluate(()=>document.fonts.ready);
   await p.waitForTimeout(170);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' page overflow');
   if(out)await p.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
  };
  const snapshot=async label=>{
   const state=await p.evaluate(()=>({journal:JSON.parse(vault.current(key)),cash:all.state.cash,summary:all.summary,expense:all.state.expense,income:all.state.income,week:Finance.homeLiquidity(all.state,Book.localDay()).week}));
   // Preserve identity and reversal links, ignoring only fresh UUIDs.
   const ids=new Map();
   evidence[label]=JSON.parse(JSON.stringify(state).replace(/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}/gi,id=>{
    if(!ids.has(id))ids.set(id,'uuid-'+ids.size);
    return ids.get(id);
   }));
   return state;
  };
  await p.goto(url);await p.waitForSelector('#bootNotice',{state:'detached'});
  const today=await p.evaluate(()=>Trial.dateOf({y:1405,m:7,d:21}));
  await p.clock.setFixedTime(new Date(today));
  const at=today-20*86400000;
  const events=[
   {kind:'newAccount',id:'A',name:'ملت',at,amount:33510000},
   {kind:'newAccount',id:'B',name:'سامان · حساب پس‌انداز خانواده (VIP)',at,amount:89190000},
   {kind:'loan',id:'ln',name:'وام مسکن',at,amount:6800000,term:10,principal:60000000,account:'A',start:{y:1405,m:8,d:24}},
   {kind:'expense',id:'food',account:'A',at:at+7*86400000,amount:4015000,category:'خوراک'},
   {kind:'expense',id:'rent',account:'B',at:at+11*86400000,amount:7590000,category:'مسکن'},
   {kind:'expense',id:'cafe',account:'A',at:today-2*86400000,amount:185000,category:'خوراک',note:'کافه'},
   {kind:'income',id:'salary',account:'B',at:today-86400000,amount:18400000,category:'حقوق',note:'دریافت حقوق'},
   {kind:'expense',id:'shop',account:'A',at:today,amount:860000,category:'خوراک',note:'خرید سوپرمارکت'}
  ];
  if(out)fs.mkdirSync(out,{recursive:true});
  await p.evaluate(async({books,pw})=>{await vault.install(pw,books);localStorage.setItem(preference,'blank');launch()},{books:{...books,'studio.practice.2':JSON.stringify({events})},pw});
  const start=await snapshot('start');
  assert.deepEqual(start.cash,{A:28450000,B:100000000});
  await shot('home');
  for(const width of [320,430,1024]){
   await p.setViewportSize({width,height:844});await shot('home-'+width);
  }
  await p.setViewportSize({width:390,height:844});
  await p.evaluate(()=>{applyTheme('dark')});await shot('dark');
  await p.evaluate(()=>applyTheme('light'));
  await act('form:expense');await p.fill(amount,'۲۵۰٬۰۰۰');await p.fill('#entry [name=note]','ناهار');
  await p.fill('#entry [name=category]','خوراک');
  await p.evaluate(()=>{modal.scrollTop=0;document.activeElement.blur()});await shot('entry');
  evidence.inputs=await p.evaluate(()=>Object.fromEntries(new FormData(document.querySelector('#entry'))));
  await click(send);await shot('review');
  const originalReview=await p.innerText('#review23');
  for(const expected of ['۲۵۰٬۰۰۰','۲٬۵۰۰٬۰۰۰','ملت','۲۸٬۲۰۰٬۰۰۰'])assert(originalReview.includes(expected));
  await click('#edit23');assert.equal(await p.inputValue('#entry [name=note]'),'ناهار');
  await act('close');assert.deepEqual(await snapshot('cancel'),start);
  await act('form:expense');
  for(const [key,value] of [['zero','۰'],['insufficient','999000000'],['precision','۱۲٫۳۴']]){
   await p.fill(amount,value);await click(send);
   assert.equal(await p.locator('#accept23').count(),0);assert.deepEqual(await snapshot(key),start);
   evidence[key].error=await p.locator('#entry').innerText().then(t=>t.includes('موجودی حساب کافی نیست')?'insufficient':'invalid');
  }
  await p.fill(amount,'250000');await p.fill('#entry [name=note]','ناهار');
  await p.fill('#entry [name=category]','خوراک');
  await click('.unitBar button:last-child');assert.equal(await p.inputValue(amount),'۲٬۵۰۰٬۰۰۰');
  await click(send);
  assert.match(await p.innerText('#review23'),/۲۸٬۲۰۰٬۰۰۰/);
  await p.locator('#accept23').evaluate(b=>{b.click();b.click()});
  await p.waitForSelector('dialog[open]',{state:'hidden'});
  await p.waitForFunction(()=>!writing);
  const posted=await snapshot('post');
  assert.equal(posted.journal.events.length,events.length+1);assert.equal(posted.cash.A,28200000);
  assert.equal(posted.journal.events.at(-1).amount,250000);
  assert.match(await p.innerText('.txRecent'),/۲۵۰٬۰۰۰/);
  await p.reload();await p.fill('#loginPass',pw);await click('#login button.primary');await p.waitForSelector('#view:visible');
  assert.deepEqual(await snapshot('reload'),posted);
  await act('page:transactions');await shot('history');
  await p.fill('#txQuery','ناهار');await p.waitForFunction(()=>document.querySelectorAll('#txRows .txRow').length===1);
  await click('#txOptions summary');await p.selectOption('[name=txBank]','A');await click('#txOptions summary');
  assert.match(await p.innerText('#txRows'),/۲۸٬۲۰۰٬۰۰۰/);
  await click('#txRows .txRow');await act('edit:'+posted.journal.events.at(-1).id);
  await p.fill(amount,'١٢٥٠٠٠٫٥');await p.fill('#entry [name=when]','1405/8/20');await click(send);await click('#accept23');
  await p.waitForSelector('dialog[open]',{state:'hidden'});
  const edited=await snapshot('edit');
  assert.equal(edited.cash.A,28324999.5);
  await act('page:home');await act('form:expense');await p.fill(amount,'۱۲۵۰۰۰٫۵');await p.fill('#entry [name=when]','1405/8/20');await click(send);
  assert(await p.isVisible('#repeat'));assert.deepEqual(await snapshot('duplicate'),edited);await act('close');
  await act('form:transfer');await p.fill(amount,'۱۰۰۰۰۰۰');await p.fill('#entry [name=fee]','1000');
  await click(send);await click('#accept23');await p.waitForSelector('dialog[open]',{state:'hidden'});
  const transfer=await snapshot('transfer');
  assert.deepEqual(transfer.cash,{A:27323999.5,B:101000000});
  // Fail one synthetic write, verifying that no preview is committed.
  await act('form:expense');await p.fill(amount,'۷۰۰۰۰');await click(send);
  await p.evaluate(()=>{const original=device.setItem;device.setItem=async()=>{device.setItem=original;throw Error('آزمون خطای ذخیره')}});
  await click('#accept23');await p.waitForSelector('#entry:visible');
  assert.match(await p.innerText('#effect'),/آزمون خطای ذخیره/);
  assert.deepEqual(await snapshot('failedWrite'),transfer);
  await act('close');await act('eye');
  assert.doesNotMatch(await p.innerText('.dailyHome'),/ملت|ناهار|۲۷٬۳۲۳/);
  assert.deepEqual(await snapshot('hidden'),transfer);
  await act('eye');
  assert.deepEqual(errors,[]);
  if(out)fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(evidence,null,2));
  console.log('PASS pilot balances, cancel, errors, double submit, reload, search, edit, duplicate and transfer');
 }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
