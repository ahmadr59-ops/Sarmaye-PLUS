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
 let p;
 async function open(w=390,h=844,mode='normal',theme='light'){
  const ctx=await browser.newContext({colorScheme:theme,viewport:{width:w,height:h},locale:'fa-IR',timezoneId:'Asia/Tehran',hasTouch:w<700,isMobile:w<700});
  await ctx.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3600);
  await p.goto(url);await p.waitForSelector('#bootNotice',{state:'detached'});
  const expanded=JSON.parse(books['studio.practice.2']);
  if(mode==='rates'||mode==='manyRates'){
   const at=Date.UTC(2026,6,17,8);
   expanded.events.push({id:'eurRate',kind:'rate',at,amount:110000,currency:'EUR'});
   for(let i=0;i<(mode==='rates'?3:33);i++){
    const t=at+i*86400000;
    expanded.events.push({id:'rate'+i,kind:'rate',at:t,currency:'USD',amount:95000+i*1000,
     ...(i===1?{}:{observed:t,note:'نرخ خودکار · نمونه'})});
   }
   await p.evaluate(()=>{localStorage.setItem('plus.market.1.refresh','false');
    localStorage.setItem('plus.market.1.prices',JSON.stringify({USD:{amount:99000,at:Date.now()-60000,source:'TGJU'}}))});
   await p.reload();await p.waitForSelector('#bootNotice',{state:'detached'});
  }
  if(mode==='edgeMonth'||mode==='edgeYear'){
   expanded.events=expanded.events.slice(0,4);
   expanded.events[3].start=mode==='edgeYear'?{y:1406,m:1,d:2}:{y:1405,m:5,d:2};
   delete expanded.previous;delete expanded.beforeRestore;
   const at=await p.evaluate(m=>Trial.dateOf({y:1405,m,d:m===3?30:28}),mode==='edgeYear'?11:3);
   await p.clock.setFixedTime(new Date(at));
  }
  if(mode==='many'){
   const at=expanded.events[0].at;
   expanded.events.unshift(...Array.from({length:13},(_,i)=>({id:'extra'+i,kind:'newAccount',amount:0,at,name:'حساب آزمایشی '+i})));
   expanded.events.push({id:'done',kind:'loan',name:'وام بسته',at,account:'A',amount:100000,term:1,principal:100000,start:{y:1405,m:4,d:25}},
    {id:'donePay',kind:'payment',at,account:'A',amount:100000,part:100000,loan:'done',paidBefore:0});
  }
  if(mode!=='new')await p.evaluate(async({data,pw})=>{await vault.install(pw,data);localStorage.setItem(preference,'blank');launch()},{pw,data:['edgeMonth','edgeYear','many','rates','manyRates'].includes(mode)?{...books,'studio.practice.2':JSON.stringify(expanded)}:['big','olderBig'].includes(mode)?{...books,'studio.practice.2':JSON.stringify({events:[{kind:'newAccount',amount:99999999999999.9,at:Date.now()-(mode==='olderBig'?86400000:0),id:'A',name:'آزمون'}]})}:books});
  await p.evaluate(()=>document.fonts.ready)
 }
 const click=s=>p.locator(s).first().click(),act=async k=>{if(['page:finance','page:loans','page:property','page:exchange','page:budgets','page:reports'].includes(k))await act('page:hub');if(await p.isVisible('.dailyHero')&&['report','backups'].includes(k)){
    if(k==='report'){if(!await p.isVisible('.heroInfo'))await p.click('.wealth250 summary');await p.click('.heroInfo')}
    else await act('page:more');
   }
   if(['report','list:home','backups'].includes(k)&&!await p.locator('[data-do="'+k+'"]:visible').count()&&await p.isVisible('.tools243 summary'))await click('.tools243 summary');const target=p.locator('.settings245 details:not([open])').filter({has:p.locator('[data-do="'+k+'"]')});
   if(await target.count())await target.locator('summary').first().click();
   await click('[data-do="'+k+'"]:visible')},text=s=>p.locator(s).first().innerText();
 const snap=async id=>{if(out){await p.waitForTimeout(120);await p.screenshot({path:path.join(out,engine+'-'+id+'.png'),animations:'disabled'})}};
 const check=async(i,fn,w,h,mode,theme)=>{
  try{await open(w,h,mode,theme);await fn();await snap(i);console.log('PASS',i)}
  catch(e){process.exitCode=1;console.log('FAIL',i,e.message.slice(0,100))}
  finally{await p.context().close()}
 };
 const finance=()=>act('page:finance'),net=()=>p.evaluate(()=>Math.round(all.summary.net*10));
 const contrast=async sel=>p.locator(sel).first().evaluate(e=>{
  const lum=s=>s.match(/\d+/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=0.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
  const a=lum(getComputedStyle(e).color);
  while(e&&getComputedStyle(e).backgroundColor==='rgba(0, 0, 0, 0)')e=e.parentElement||e.getRootNode().host;
  const b=lum(getComputedStyle(e).backgroundColor);
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)
 });
 try{
 const snapshot=()=>p.evaluate(()=>JSON.stringify([record.events,all.summary,all.state]));
 for(const mode of ['edgeMonth','edgeYear'])await check(mode+'-244',async()=>{
  const before=await snapshot();
  await p.waitForSelector('.bell244 span:not(:empty)');await act('notifications');
  await p.waitForSelector('.alert244[data-do="form:payment:ln"]');
  assert.doesNotMatch(await text('#alerts244'),/<bdi/);await snap(mode+'-alerts');
  await click('#readAll244');await click('[data-alert-filter=new]');
  assert.equal(await p.locator('.alert244').count(),0);
  await click('[data-alert-filter=read]');assert(await p.isVisible('.alert244'));
  await act('close');await act('page:hub');await act('page:home');await act('notifications');
  await p.waitForSelector('#readAll244:disabled');await act('close');
  assert.equal(await text('.bell244 span'),'');assert(await p.isVisible('[data-do="form:payment:ln"]'));
  assert.equal(await snapshot(),before);
 },390,844,mode);
 await check('preferences-244',async()=>{
  const before=await snapshot();
  assert.doesNotMatch(await text('.figure'),/≈|٫/);assert(!await p.isVisible('.allocation'));
  await act('page:reports');assert.equal(await p.locator('.reportTile244').count(),6);
  await snap('reports244');await act('period244');await act('range:7');
  assert.equal(await text('#trend244 .on'),'۷ روز');await act('close');
  await act('page:more');await act('displayOptions');
  for(const name of ['exact','trend','allocation','large'])await p.check('#display244 [name='+name+']');
  await p.selectOption('#display244 select','5');await click('#display244 button[type=submit]');
  await act('page:home');assert.match(await text('.figure'),/٫/);
  assert(await p.isVisible('.allocation'));assert(await p.isVisible('.periodReview'));assert(await p.isVisible('html.large244'));await act('page:more');await act('displayOptions');assert.equal(await p.inputValue('#display244 select'),'5');await act('close');await act('page:home');
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.equal(await snapshot(),before);
 },320,760,'olderBig');
 await check('payment-breakdown-244',async()=>{
  const before=await snapshot();
  await p.clock.setFixedTime(new Date(Date.UTC(2026,6,20,8)));
  await finance();assert.equal(await p.locator('.cards .kpiSub').count(),0);
  await click('.paid244 summary');assert.match(await text('.paid244'),/اصل ۷٬۰۰۰٬۰۰۰ · سود ۱٬۰۰۰٬۰۰۰/);
  assert.equal(await snapshot(),before);
 });
 await check('sms-244',async()=>{
  const before=await snapshot();await finance();await act('sms');
  await p.fill('#pasteText','برداشت ۱۲۰٬۰۰۰ ریال\nحساب **۱۲۳۴\n۱۴۰۵/۵/۳');
  await click('#messageForm button.primary');await p.waitForSelector('#ignoreSms');await act('close');
  await p.evaluate(async()=>{for(const [a,d] of [['A',0.1],['B',0]])await SmsBox.recordBalance(a,{tomans:Book.cashAdd(all.state.cash[a],d)},Book.localDay());render()});
  assert.equal(await p.locator('.accReconPill.diff').count(),1);assert.equal(await p.locator('.accReconPill.ok').count(),0);
  assert.match(await text('.accReconPill.diff'),/۰٫۱/);await snap('diff244');
  await act('account:A');assert(await p.isVisible('.smsWarn'));await act('close');
  await act('account:B');assert(await p.isVisible('.accReconPill.ok'));await act('close');
  await act('page:hub');assert(!await p.isVisible('#view [data-do=sms]'));await act('page:home');
  assert(!await p.isVisible('.dueFocus .inbox244'));assert.match(await text('.sms249'),/۱/);await act('notifications');await p.waitForSelector('.alert244[data-do=sms]');
  await click('#readAll244');await act('close');assert(await p.isVisible('.sms249'));await snap('homeSms244');
  await act('eye');assert(!await p.isVisible('.inbox244'));assert.equal(await text('.bell244 span'),'');assert.equal(await snapshot(),before);
 });
 await check('transaction-return-243',async()=>{
  const before=await snapshot();
  await act('page:transactions');
  assert.equal(await text('#txRange'),'همهٔ تاریخ‌ها');
  const nav=await p.locator('#nav').boundingBox();
  const third=await p.locator('#txRows button').nth(2).boundingBox();
  assert(third.y+third.height<nav.y);
  await snap('rows243');
  await p.fill('#txQuery','کنترل');await p.getByText('۱ تراکنش',{exact:true}).waitFor();
  await click('#txOptions summary');await p.selectOption('[name=txBank]','A');
  await click('#txOptions summary');await click('#txTotals summary');
  assert.match(await text('#txBreakdown'),/۱۲٫۳/);
  await act('page:hub');assert(!await p.evaluate(()=>JSON.stringify(history.state).includes('کنترل')));
  await p.goBack();await p.waitForSelector('#txQuery');
  assert.equal(await p.inputValue('#txQuery'),'کنترل');assert.equal(await p.inputValue('[name=txBank]'),'A');
  assert.equal(await text('#txCount'),'۱ تراکنش');assert(await p.isVisible('#txExplain'));
  await act('page:home');await act('page:transactions');assert.equal(await p.inputValue('#txQuery'),'کنترل');
  await act('eye');assert.equal(await p.inputValue('#txQuery'),'');await act('eye');
  await p.fill('#txQuery','کنترل');await act('page:more');await act('books251');await act('book252:open:1');await act('page:transactions');
  assert.equal(await p.inputValue('#txQuery'),'');await act('page:more');await act('books251');await act('book252:open:0');
  await act('page:transactions');assert.equal(await p.inputValue('#txQuery'),'');
  assert.equal(await snapshot(),before);
 });
 await check('date-flow-243',async()=>{
  await p.clock.setFixedTime(new Date('2026-07-16T08:00:00Z'));await act('page:transactions');
  await click('#txPeriod summary');await click('[data-span="1"]');
  assert.equal(await text('#txRange'),'۷ روز اخیر');assert(!await p.isVisible('.txPresets'));
  await act('page:hub');await p.goBack();await p.waitForSelector('#txQuery');assert.equal(await text('#txRange'),'۷ روز اخیر');
  await click('#txReset');await p.fill('#txQuery','کنترل');await p.getByText('۱ تراکنش',{exact:true}).waitFor();
  const first=await p.locator('#txRows button').first().boundingBox();assert(first.y+first.height<(await p.locator('#nav').boundingBox()).y);
 },360,740);
 await check('find-243',async()=>{
  const before=await snapshot();await act('page:hub');
  for(const [q,action] of [['آزمایش الف','account:A'],['آزمایش ملک','place:p'],['USD','currency:USD'],['نام دفتر','nameBook'],['بکاپ','backups'],['جابجایی پول','form:transfer'],['مستاجر','tenants'],['اقساط عقب افتاده','lateLoans']]){
   await p.fill('#findArea',q);
   const item='#matches24 [data-do="'+action+'"]';
   assert(await p.isVisible(item),q);
   if(action.includes(':')&&action!=='form:transfer'){
    await click(item);await p.waitForSelector('dialog[open]');await act('close');
    await p.waitForSelector('dialog[open]',{state:'detached'});
   }
  }
  await p.fill('#findArea','آزمایش');await snap('local243');
  await act('eye');await p.fill('#findArea','آزمایش');
  assert.doesNotMatch(await text('#matches24'),/آزمایش الف|آزمایش ملک/);
  assert.equal(await snapshot(),before);
 });
 await check('attention-243',async()=>{
  const before=await snapshot();await act('page:home');
  assert(await p.isVisible('.dueFocus'));assert.doesNotMatch(await text('.dueFocus'),/بدون نرخ/);
  assert(await p.locator('.dueFocus .dueRow:visible').count()<=2);await snap('attention243');
  await click('#tools .bell244');await p.waitForSelector('.alert244');assert.match(await text('dialog'),/بدون نرخ/);await act('close');
  await act('page:exchange');assert.match(await text('.cards'),/ارزش دفتری ارزها/);
  assert.match(await text('.cards'),/ثبت نرخ برای محاسبه/);await snap('cost243');
  await click('.addRate243');await p.waitForSelector('#entry');await act('close');
  assert.equal(await snapshot(),before);
 });
 await check('valuation-243',async()=>{
  const before=await snapshot();await p.clock.setFixedTime(new Date('2026-12-28T08:00:00Z'));
  await act('page:exchange');assert.match(await text('.cards'),/آخرین نرخ دفتر/);
  assert.match(await text('.cards'),/۱۹۴٬۰۰۰/);assert.match(await text('.cards'),/۱۱٬۸۲۰/);
  assert.equal(await snapshot(),before);
 },390,844,'rates');
 await check('loan-review-243',async()=>{
  const before=await snapshot();await act('page:loans');
  const pay=await p.locator('.loanCardFoot button').first().boundingBox();
  assert(pay.y+pay.height<(await p.locator('#nav').boundingBox()).y);await snap('loans243');
  await act('form:payment:ln');await click('#pay button.primary');
  assert.equal(await p.evaluate(()=>document.activeElement.name),'part');
  assert.equal(await p.getAttribute('#pay [name=part]','aria-invalid'),'true');
  await snap('field243');await p.fill('#pay [name=part]','۷۰۰۰۰۰۰');await click('#pay button.primary');
  assert(!await p.isVisible('.earlier243'));await click('#edit23');await p.selectOption('#pay [name=dueIndex]','2');
  await p.fill('#pay [name=part]','۷۰۰۰۰۰۰');await click('#pay button.primary');
  assert.match(await text('.earlier243'),/قسط ۲ همچنان باز/);assert.match(await text('.reviewBook243'),/دفتر شخصی/);
  await p.locator('#accept23').scrollIntoViewIfNeeded();await snap('earlier243');
  await click('#edit23');await act('close');assert.equal(await snapshot(),before);
 });
 await check('alias-menu-243',async()=>{
  await act('page:more');await act('books251');await act('book252:open:1');await act('page:more');await act('books251');await act('nameBook');
  await p.fill('#nameBook242 input','خانواده');await click('#nameBook242 button');
  await act('books251');await act('book252:open:0');await act('page:more');await act('books251');assert.match(await text('#manager252'),/خانواده/);await act('close');
  await act('eye');assert.doesNotMatch(await text('#view'),/خانواده/);await act('eye');
  await act('page:hub');await click('.tools243 summary');assert(await p.isVisible('.tools243 [data-do=backups]'));
  await p.keyboard.press('Escape');assert(!await p.isVisible('.tools243 [data-do=backups]'));
  await act('page:more');await snap('switch243');
 },320,680);
 await check('saved-book-242',async()=>{
  await act('page:more');await act('books251');await act('book252:open:1');
  const before=await snapshot();
  assert.equal(await text('#title'),'دفتر بازیابی‌شده');assert.doesNotMatch(await p.textContent('.asideFoot'),/منتقل/);
  await act('books251');await p.waitForSelector('#manager252');await act('close');await act('page:home');
  for(const name of ['home','transactions','finance','loans','exchange','property','budgets','reports','more','hub']){
   await act('page:'+name);assert.equal(await p.locator('.migrationBar').count(),0);
   if(name!=='home')await click('.tools243 summary');
   assert(await p.isVisible(name==='home'?'#tools .bell244':'#tools [data-do=backups]'));
   if(name!=='home')await p.keyboard.press('Escape');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  assert((await p.locator('.tiles24').boundingBox()).height+(await p.locator('.tiles24').boundingBox()).y<=(await p.locator('#nav').boundingBox()).y);
  assert.equal(await snapshot(),before);
 },320,680);
 await check('book-name-242',async()=>{
  await act('page:more');await act('books251');await act('book252:open:1');const before=await snapshot();
  await act('page:more');await act('books251');await act('nameBook');await p.fill('#nameBook242 input','دفتر خانواده');await snap('rename242');
  await click('#nameBook242 button');await act('page:home');assert.equal(await text('#title'),'دفتر خانواده');
  await act('eye');assert.doesNotMatch(await text('main'),/دفتر خانواده/);await act('eye');
  await act('page:more');await act('books251');await act('book252:open:0');await act('page:home');assert.doesNotMatch(await text('#title'),/دفتر خانواده/);
  await act('page:more');await act('books251');await act('book252:open:1');assert.equal(await text('#title'),'دفتر خانواده');assert.equal(await snapshot(),before);
  await act('page:more');await act('books251');await act('nameBook');await p.fill('#nameBook242 input','');await click('#nameBook242 button');
  await act('page:home');assert.equal(await text('#title'),'دفتر بازیابی‌شده');
 });
 await check('temporary-242',async()=>{
  await act('page:more');await act('intake');await click('#auditAdvanced');await click('#openIndependent');
  await p.waitForSelector('.migrationBar');assert.match(await p.textContent('.asideFoot'),/موقت/);assert.match(await text('.migrationBar'),/تغییرات ذخیره نمی‌شوند/);
  for(const action of ['keepPlus','leaveMigration','migrationReport'])assert(await p.isVisible('.migrationBar [data-do="'+action+'"]'));
 },390,844,'new');
 await check('clean-home-242',async()=>{
  const before=await snapshot();
  assert.equal(await p.locator('.txRecent [data-do^="detail:"]').count(),3);
  assert.match(await text('.txRecent'),/تسویهٔ ارز/);assert.doesNotMatch(await text('.txRecent'),/نرخ دلار/);await snap('recent242');
  await act('page:transactions');assert.match(await text('.txResults'),/۱۲ تراکنش/);
  assert.equal(await p.locator('#txPage [data-do^="detail:rate"]').count(),0);
  assert.match(await text('#txTotals'),/۶۱٬۷۰۸٬۷۰۷٫۸/);
  await act('page:exchange');assert.doesNotMatch(await text('.activities'),/نرخ دلار/);
  await act('currency:USD');assert.equal(await p.locator('dialog [data-do^="detail:rate"]').count(),0);await act('close');
  await act('list:home');assert.equal(await p.locator('#results [data-do^="detail:rate"]').count(),0);await act('close');
  assert.equal(await snapshot(),before);
 },390,844,'rates');
 await check('history-242',async()=>{
  const before=await snapshot();
  await act('page:exchange');await p.locator('#marketBoard').scrollIntoViewIfNeeded();await snap('market242');
  await act('rateHistory');await p.selectOption('#rates242 select','USD');
  assert.equal(await p.locator('.rateRow242').count(),3);
  assert.match(await text('#rateBasis242'),/۹۹٬۰۰۰/);assert.match(await text('#rateBasis242'),/۹۷٬۰۰۰/);
  assert.match(await text('#rateRows242'),/خودکار/);assert.match(await text('#rateRows242'),/دستی/);
  assert.match(await text('#rateRows242'),/۱٫۰۴٪ افزایش/);await snap('rates242');
  await click('.rateRow242');assert.match(await text('dialog'),/۹۷٬۰۰۰/);
  await click('.dialogBody>button.plain');await p.selectOption('#rates242 select','EUR');assert.equal(await p.locator('.rateRow242').count(),1);
  await act('close');await act('page:reports');await act('rateHistory');assert(await p.isVisible('#rates242'));
  assert.equal(await snapshot(),before);
 },390,844,'rates');
 await check('reverse-rate-242',async()=>{
  await act('page:exchange');await act('rateHistory');await p.selectOption('#rates242 select','USD');await click('.rateRow242');
  await click('[data-do="reverse:rate2"]');await click('#yes');
  await p.waitForFunction(()=>all.state.rates.USD===96000);
  await act('rateHistory');await p.selectOption('#rates242 select','USD');
  assert.equal(await p.locator('.rateRow242').count(),2);assert.match(await text('#rateBasis242'),/۹۶٬۰۰۰/);
  await act('close');await act('page:transactions');assert.match(await text('.txResults'),/۱۲ تراکنش/);
 },390,844,'rates');
 await check('rates-dark-242',async()=>{
  await act('page:exchange');await act('rateHistory');
  assert(await p.evaluate(()=>modal.scrollWidth<=modal.clientWidth+1));
  assert.equal(await p.locator('.rateRow242').count(),30);await click('#moreRates242');assert.equal(await p.locator('.rateRow242').count(),33);
  await act('close');await act('eye');assert(!await p.isVisible('.quotePanel'));
 },320,680,'manyRates','dark');
 await check('amounts-241',async()=>{
  const before=await snapshot();
  await act('page:exchange');
  for(const w of [320,360,375,390,412,430]){
   await p.setViewportSize({width:w,height:844});
   const number=p.locator('.cards .balance bdi').first();
   assert.equal(await number.innerText(),'۱۸۲٬۱۸۰');
   assert(await number.evaluate(el=>{
    const range=document.createRange();range.selectNodeContents(el);
    return new Set([...range.getClientRects()].map(r=>r.top)).size===1&&el.scrollWidth<=el.clientWidth+1;
   }),String(w));
  }
  assert.equal(await snapshot(),before);
 });
 await check('wide-241',async()=>{await p.evaluate(()=>{localStorage.setItem(displayKey244,JSON.stringify({exact:true}));render()});
  await finance();
  for(const size of ['100%','200%']){
   await p.evaluate(s=>document.documentElement.style.fontSize=s,size);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
    [...document.querySelectorAll('.wideRow241>.value,.accCard .accAmt')].every(e=>e.scrollWidth<=e.clientWidth+1)));
   for(const selector of ['.cards .balance bdi','.accCard .accAmt b']){
    const el=p.locator(selector).first();
    assert.equal(await el.innerText(),'۹۹٬۹۹۹٬۹۹۹٬۹۹۹٬۹۹۹٫۹');
    assert(await el.evaluate(e=>{
     const range=document.createRange();range.selectNodeContents(e);
     const rect=range.getBoundingClientRect();
     return rect.left>=0&&rect.right<=innerWidth&&rect.height<parseFloat(getComputedStyle(e).fontSize)*2&&e.scrollWidth<=e.clientWidth+1;
    }),selector+' '+size);
   }
  }
 },320,680,'big');
 await check('filters-241',async()=>{
  await p.clock.setFixedTime(new Date('2026-12-28T08:00:00Z'));
  const before=await snapshot();await act('page:loans');
  const summary=await text('.summary24');
  assert.match(summary,/کل وام‌های فعال دفتر/);assert.match(summary,/۵ قسط معوق/);
  assert.deepEqual(await p.locator('[data-filter24] span').allTextContents(),['۲','۱','۱','۱']);
  await click('[data-filter24=closed]');
  assert.equal(await text('.summary24'),summary);assert.match(await text('#loanCount241'),/۱ وام تسویه‌شده/);
  assert.match(await text('.loanRow:visible'),/وام بسته/);await snap('settled241');
  await p.fill('#loanFind241','بسته');assert.equal(await p.locator('.loanCard:visible').count(),1);
  await p.fill('#loanFind241','الف');assert(await p.isVisible('#emptyLoan24'));
  await click('[data-filter24=all]');assert.match(await text('.loanRow:visible'),/وام الف/);
  assert.equal(await snapshot(),before);
 },390,844,'many');
 await check('return-241',async()=>{
  const before=await snapshot();await act('page:hub');await p.fill('#findArea','قسط');
  await click('#matches24 [data-do=lateLoans]');await p.goBack();await p.waitForSelector('#findArea');
  assert.equal(await p.inputValue('#findArea'),'قسط');
  await click('#matches24 [data-do=lateLoans]');await click('.sectionPath button');
  assert.equal(await p.inputValue('#findArea'),'قسط');
  await p.fill('#findArea','وام الف');await snap('find241');await click('#matches24 [data-do="loanDetail:ln"]');
  assert(await p.isVisible('#modal.record24'));
  assert(!await p.evaluate(()=>JSON.stringify(history.state).includes('وام الف')||decodeURI(location.href).includes('وام الف')));
  await p.goBack();await p.waitForSelector('dialog[open]',{state:'detached'});
  assert.equal(await p.inputValue('#findArea'),'وام الف');
  await act('eye');await p.fill('#findArea','وام الف');assert.equal(await p.locator('#matches24 [data-do="loanDetail:ln"]').count(),0);
  assert.equal(await snapshot(),before);
 });
 await check('payment-241',async()=>{
  const before=await snapshot();await act('page:loans');await act('form:payment:ln');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'dialogTitle');
  assert(await p.evaluate(()=>document.querySelector('#pay [name=dueIndex]').getBoundingClientRect().top>=document.querySelector('.dialogHead').getBoundingClientRect().bottom-1));
  assert.match(await text('#paymentContext241'),/قسط ۲ از ۱۰/);await snap('firstPay241');
  await p.selectOption('#pay [name=dueIndex]','2');assert.match(await text('#paymentContext241'),/قسط ۳ از ۱۰/);
  await p.fill('#pay [name=part]','۷۰۰۰۰۰۰');await click('#pay button.primary');
  assert.match(await text('#review23'),/سررسید قسط ۳/);assert.match(await text('#review23'),/۱۴۰۵\/۶\/۲۵/);
  assert.match(await text('#review23'),/۸۱٬۷۴۰٬۸۸۷٫۸/);assert.match(await text('#review23'),/۱٬۰۰۰٬۰۰۰/);
  await snap('review241');await click('.postingDetails241 summary');
  assert.match(await text('.postingDetails241'),/تغییر خالص دارایی/);
  await click('#edit23');assert.equal(await p.inputValue('#pay [name=dueIndex]'),'2');
  await act('close');assert.equal(await snapshot(),before);
 });
 await check('privacy-241',async()=>{
  const before=await snapshot();
  await p.focus('#tools [data-do=eye]');await p.keyboard.press('ArrowDown');await p.waitForSelector('.privacyOptions241');await snap('privacyMenu241');
  await click('[data-do="visibility:mask"]');await p.waitForSelector('.privacyBar241');
  await click('.privacyBar241 button');assert(await p.isVisible('.privacy24'));
  await act('curtain');assert(await p.isVisible('.privacyBar241'));await act('eye');
  await click('.wealth250 summary');assert.match(await text('.wealth250'),/۶۷٬۱۴۰/);
  assert.equal(await snapshot(),before);
 });
 await check('hub-15-accounts',async()=>{
  await p.clock.setFixedTime(new Date('2026-12-28T08:00:00Z'));
  const before=await snapshot();
  await click('#nav [data-do="page:hub"]');
  assert.equal(await p.locator('.tile24').count(),6);
  assert.match(await text('.tile24.finance'),/۱۵ حساب/);
  const a=await p.locator('.tile24.finance').boundingBox(),l=await p.locator('.tile24.loans').boundingBox();
  assert(l.y===a.y&&l.x<a.x&&l.y+l.height<(await p.locator('#nav').boundingBox()).y);
  await click('.tile24.loans');
  assert.match(await text('.dueTotal24'),/۴۸٬۰۰۰٬۰۰۰/);
  assert(!await p.isVisible('.split24'));await click('.loanExtra243 summary');
  assert.match(await text('.split24'),/۴۰٬۰۰۰٬۰۰۰/);
  assert.match(await text('.split24'),/۸٬۰۰۰٬۰۰۰/);
  for(const [key,n] of [['all',2],['active',1],['closed',1],['late',1]]){
   await click('[data-filter24="'+key+'"]');assert.equal(await p.locator('.loanCard:visible').count(),n)
  }
  assert.equal(await snapshot(),before);
 },390,844,'many');
 await check('hub-search',async()=>{
  const before=await snapshot();await act('page:hub');
  await p.fill('#findArea','قسط');assert.match(await text('#matches24'),/جدول و سوابق اقساط/);
  await click('#matches24 [data-do=pickLoan]');await click('dialog [data-do="form:payment:ln"]');
  assert(await p.isVisible('#pay'));await act('close');
  for(const keyword of ['گزارش ملک','گزارش املاک','گزارش ملک‌ها']){
   await p.fill('#findArea',keyword);
   assert(await p.isVisible('#matches24 [data-do=propReport]'));
  }
  await p.fill('#findArea','وام‌ها');assert(await p.isVisible('#matches24 [data-do="page:loans"]'));
  await p.fill('#findArea','غيرموجود');assert.match(await text('#matches24'),/پیدا نشد/);
  await p.fill('#findArea','قسط');assert.equal(await snapshot(),before);
 });
 await check('hub-privacy',async()=>{
  const before=await snapshot();await act('page:more');await act('privacy');await act('curtain');
  for(const key of ['hub','transactions','home']){
   await act('page:'+key);assert(await p.isVisible('.privacy24'));
   assert.doesNotMatch(await text('main'),/وام الف|آزمایش|۶۷٬۱۴۰|۸۹٬۷۴۰/);
  }
  await act('curtain');await click('.wealth250 summary');assert.match(await text('.wealth250'),/۶۷٬۱۴۰/);
  await act('eye');await act('page:hub');assert.doesNotMatch(await text('.tiles24'),/معوق|حساب فعال/);
  assert.equal(await snapshot(),before);
 });
 await check('loan-history',async()=>{
  const before=await snapshot();await act('page:loans');await act('loanDetail:ln');
  assert(await p.isVisible('#modal.record24'));
  await p.focus('[data-loan-tab=unpaid]');await p.keyboard.press('ArrowLeft');
  assert.equal(await p.getAttribute('[data-loan-tab=overdue]','aria-selected'),'true');
  await snap('schedule24');await p.goBack();await p.waitForSelector('dialog[open]',{state:'detached'});
  assert(await p.isVisible('#loans'));await p.goBack();await p.waitForSelector('.tiles24');
  assert.equal(await snapshot(),before);
 });
 await check('loan-shortcut',async()=>{
  const before=await snapshot();
  await p.evaluate(()=>{localStorage.setItem(shortcutKey,JSON.stringify(['loans','payment','transfer','sms']));render()});
  await click('.shortcut[data-do="page:loans"]');assert(await p.isVisible('#loans'));
  await act('page:home');await act('pickLoan');assert.match(await text('dialog'),/وام الف/);
  await act('close');assert.equal(await snapshot(),before);
 });
 await check('hub-dark-zoom',async()=>{
  await p.evaluate(()=>document.documentElement.style.fontSize='200%');
  for(const key of ['hub','loans','reports','budgets']){
   await act('page:'+key);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),key);
  }
  await act('page:hub');
 },320,680,'normal','dark');
 await check('home-status',async()=>{
  const before=await snapshot();
  await p.clock.setFixedTime(new Date('2026-12-28T08:00:00Z'));
  await act('page:home');
  assert.equal(await p.locator('#nav [data-do="add"]:visible').count(),1);
  assert.equal(await p.locator('#month248 .start250:visible').count(),1);
  assert.equal(await p.locator('.dueFocus').count(),1);
  assert((await p.locator('.dueFocus').boundingBox()).y<(await p.locator('.txRecent').boundingBox()).y);
  await click('.wealth250 summary');await act('ledgerStatus');await p.waitForFunction(()=>document.querySelector('#savedTime')?.innerText.includes('آخرین ذخیره'));
  assert.match(await text('dialog'),/آزمایش ملک/);await snap('status');await act('close');
  await act('eye');assert.doesNotMatch(await text('.dailyHome'),/آزمایش الف|وام الف|۶۷٬۱۴۰|۸۹٬۷۴۰/);
  await click('.wealth250 summary');await act('ledgerStatus');assert.doesNotMatch(await text('dialog'),/آزمایش ملک/);await act('close');await act('eye');
  assert.equal(await snapshot(),before);
 });
 await check('source-balance',async()=>{
  const before=await snapshot();
  await act('form:transfer');assert.match(await text('#sourceBalance'),/۸۹٬۷۴۰٬۸۸۷٫۸/);
  await click('#qaSwap');assert.match(await text('#sourceBalance'),/۵٬۳۶۷٬۸۲۰/);
  await p.selectOption('[name=account]','A');await p.selectOption('[name=to]','B');
  assert.match(await text('#sourceBalance'),/۸۹٬۷۴۰٬۸۸۷٫۸/);
  await p.fill('[name=amount]','۱۱۵۰۰۰۰');await p.fill('[name=fee]','۹۲۰۰');
  await click('#entry button.primary');assert.match(await text('#review23'),/ماندهٔ مقصد پس از ثبت/);
  await click('#edit23');assert.match(await text('#sourceBalance'),/۸۹٬۷۴۰٬۸۸۷٫۸/);
  assert.equal(await snapshot(),before);
 });
 await check('date-presets',async()=>{
  const before=await snapshot();
  await p.clock.setFixedTime(new Date('2026-07-16T08:00:00Z'));
  await act('page:transactions');
  const range=async i=>{
   if(!await p.isVisible('.txPresets'))await click('#txPeriod summary');
   await click('[data-span="'+i+'"]');
  };
  await range(0);assert.match(await text('#txCount'),/۱۲ تراکنش/);
  await range(1);assert.equal(await p.inputValue('[name=fromDate]'),'1405/4/19');
  assert.equal(await p.inputValue('[name=toDate]'),'1405/4/25');
  await range(3);assert.equal(await text('#txCount'),'۰ تراکنش');
  await range(2);assert.match(await text('#txCount'),/۱۲ تراکنش/);
  await click('#txOptions summary');await p.selectOption('[name=txBank]','B');await range(1);
  assert.match(await text('#txTotals'),/۲٬۹۶۷٬۸۲۰/);
  await click('#txReset');assert.equal(await p.locator('[data-span][aria-pressed=true]').count(),0);
  assert.equal(await snapshot(),before);
 });
 await check('shortcuts',async()=>{
  const before=await snapshot();assert.equal(await text('.shortcut'),'هزینه');
  await act('page:more');assert.equal(await p.locator('[data-do=shortcutSettings],#homeChoices').count(),0);
  await act('page:hub');await p.fill('#findArea','میان‌برهای خانه');assert.equal(await p.locator('[data-do=shortcutSettings]').count(),0);
  await p.evaluate(()=>localStorage.setItem(shortcutKey,JSON.stringify(['expense','expense','report','add'])));
  await act('page:home');assert.equal(await text('.shortcut'),'هزینه');assert.equal(await snapshot(),before);
 });
 await check('zoom-320',async()=>{
  await p.evaluate(()=>document.documentElement.style.fontSize='200%');
  for(const k of ['transactions','more','home']){
   await act('page:'+k);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#nav button')].every(el=>{
    const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.height>=44&&r.top>=0&&r.bottom<=innerHeight+1&&el.scrollWidth<=el.clientWidth+1;
   })),k);
  }
 },320,680);
 await check('UX01',async()=>{await act('page:loans');const s=await text('.loanRow');assert(!s.includes('<bdi'));assert(s.includes('۱۴۰۵/۵/۲۵'))});
 await check('UX02',async()=>{await p.evaluate(()=>{localStorage.setItem(displayKey244,JSON.stringify({exact:true}));render()});assert(await p.locator('.figure bdi').first().evaluate(e=>{const r=e.getBoundingClientRect();return e.innerText==='۹۹٬۹۹۹٬۹۹۹٬۹۹۹٬۹۹۹٫۹'&&r.height<parseFloat(getComputedStyle(e).fontSize)*2&&r.left>=0&&r.right<=innerWidth}))},320,680,'big');
 await check('UX03',async()=>{await act('form:transfer');assert(await p.isVisible('[name=fee]'));await p.fill('#entry [name=amount]','۱۱۵۰۰۰۰');await p.fill('[name=fee]','۹۲۰۰');await click('#entry button.primary');assert.match(await text('#review23'),/۱٬۱۵۹٬۲۰۰/);assert.equal(await net(),671408878);await click('#accept23');await p.waitForFunction(()=>all.rows.length===13);assert.equal(await net(),671316878)});
 await check('UX04',async()=>{await act('page:reports');await act('allocation244');assert(await contrast('.attention')>=4.5)},390,844,'normal','dark');
 await check('UX05',async()=>{await act('detail:fee');await act('reverse:fee');const s=await text('dialog[open]');assert(s.includes('آزمایش الف')&&s.includes('۱۲٫۳')&&s.includes('۱۴۰۵'));await act('close');assert.equal(await net(),671408878)});
 await check('UX06',async()=>{await act('backups');await p.click('#readFile');const file=(await require('../protection.js').create(pw,books)).text;
 await p.setInputFiles('#fileInput',{name:'demo.json',mimeType:'application/json',buffer:Buffer.from(typeof file==='string'?file:JSON.stringify(file))});await p.fill('#currentPass',pw);await click('#accessForm button[type=submit]');await click('#restoreAll');await click('[name=main252][value="1"]');await click('[data-secret-kind=text]');for(const e of await p.locator('dialog input[type=password]').all())await e.fill(pw);await click('#accessForm button[type=submit]');await p.waitForSelector('.restoreSummary');assert.match(await text('#view'),/دفتر بازیابی‌شده/);await snap('restore');await act('books251');await act('book252:open:0');assert.equal(await net(),671408878)},390,844,'new');
 await check('UX07',async()=>{await click('.wealth250 summary');assert.match(await text('.wealth250'),/۶۵٬۰۰۰٬۰۰۰/);await act('report');const s=await text('.assetBridge');for(const n of ['۱۳۲٬۱۴۰','۶۵٬۰۰۰','۶۷٬۱۴۰'])assert(s.includes(n));await snap('assets');await click('[data-action=mask]');assert(!(await text('.wealth250')).includes('۶۷٬۱۴۰'))});
 await check('UX08',async()=>{
  assert.equal(await p.locator('.quickBalances').count(),0);
  await act('page:more');await act('displayOptions');await p.check('#display244 [name=quick]');
  await click('#display244 button[type=submit]');await act('page:home');
  let a=p.locator('[data-do="account:A"]').first();assert(await a.count());assert((await a.innerText()).includes('۸۹٬۷۴۰٬۸۸۷٫۸'));let r=await a.boundingBox();assert(r.y+r.height<(await p.locator('#nav').boundingBox()).y)});
 await check('UX09',async()=>{let el=p.locator('[data-do="form:payment:ln"]').first();assert((await el.boundingBox()).y<710);await el.click();await p.fill('#pay [name=part]','۷۰۰۰۰۰۰');await click('#pay button.primary');assert.match(await text('#review23'),/۱٬۰۰۰٬۰۰۰/);await snap('payment');await click('#accept23');await p.waitForFunction(()=>all.rows.length===13);assert.equal(await net(),661408878)});
 await check('UX10',async()=>{for(const t of ['home','finance']){await act('page:'+t);const count=await p.evaluate(()=>[...document.querySelectorAll('#view *')].filter(e=>e.getBoundingClientRect().width&&[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&parseFloat(getComputedStyle(e).fontSize)<13).length);assert.equal(count,0)}});
 await check('UX11',async()=>{for(const [page,k] of [['home','expense'],['exchange','buy'],['property','rent']]){await act('page:'+page);await act('form:'+k);assert.equal(await p.locator('#entry button.primary').last().evaluate(e=>getComputedStyle(e).position==='sticky'),false);await act('close')}});
 await check('UX12',async()=>{await act('report');await click('[data-action="tab:performance"]');assert(await contrast('.deep .pair span')>=4.5)});
 await check('UX13',async()=>{await finance();await act('form:newAccount');await click('dialog form button.primary');assert.match(await text('dialog [role=alert]:visible'),/نام/)});
 await check('UX14',async()=>{assert(!await p.isVisible('#tools [data-do=backups]'));await act('backups');assert.match(await text('dialog[open]'),/صندوق پیامک/)});
 await check('UX15',async()=>{await act('page:more');await act('stmtImport');const send=async data=>p.setInputFiles('#stmtFile',{name:'demo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});let rows=Array.from({length:121},(_,i)=>({date:'1405/10/05',amount:i+1}));await send({rows});await p.waitForSelector('#problem:not(:empty)');assert.match(await text('#problem'),/اصلاح/);await send({rows,unit:'toman'});await p.waitForSelector('#stmtCommit');assert.match(await text('#stmtCommit'),/۱۲۱/);await p.uncheck('[data-stmt-i]:checked >> nth=0');assert.match(await text('#stmtCommit'),/۱۲۰/)});
 await check('UX16',async()=>{await act('page:loans');await act('form:loan');assert.match(await text('dialog[open]'),/۱[. ·].*قرارداد/);assert.match(await text('dialog[open]'),/۲[. ·].*اقساط/)});
 await check('UX17',async()=>{await finance();assert(await p.isVisible('[data-do=stmtImport]'));assert(await p.isVisible('[data-do="csvExport:finance"]'))});
 await check('UX18',async()=>{await finance();await act('budget');await p.fill('#budget [name=category]','خانه');await p.fill('#budget [name=amount]','۰');await click('#budget button.primary');assert.match(await text('dialog[open]'),/تأیید حذف/);assert.equal(await p.evaluate(()=>all.rows.length),12)});
 await check('UX19',async()=>{await act('page:exchange');await act('orderDetail:ord');assert.match(await text('dialog[open]'),/پیش‌پرداخت/);assert.match(await text('dialog[open]'),/USD/)});
 await check('UX20',async()=>{await act('page:property');assert((await p.locator('[data-do="place:p"]').boundingBox()).y<(await p.locator('[data-do=propIcs]').boundingBox()).y)});
 await check('money-edit-double',async()=>{
  await act('form:expense');await p.fill('#entry [name=amount]','١٢٥٠٠٠٫٥');
  await p.click('.unitBar button:last-child');assert.equal(await p.inputValue('#entry [name=amount]'),'۱٬۲۵۰٬۰۰۵');
  await p.click('#entry button.primary');assert.match(await text('#review23'),/۱۲۵٬۰۰۰٫۵/);
  await p.click('#edit23');assert.equal(await net(),671408878);
  await p.click('.unitBar button:first-of-type');assert.equal(await p.inputValue('#entry [name=amount]'),'۱۲۵٬۰۰۰٫۵');
  await p.click('#entry button.primary');
  await p.locator('#accept23').evaluate(b=>{b.click();b.click()});
  await p.waitForFunction(()=>all.rows.length===13);assert.equal(await net(),670158873);
  await act('form:expense');await p.fill('#entry [name=amount]','۱۲۵۰۰۰٫۵');await p.click('#entry button.primary');
  assert(await p.isVisible('#repeat'));assert(!await p.isVisible('#accept23'));
  await p.check('#separate');await p.click('#entry button.primary');await p.click('#accept23');
  await p.waitForFunction(()=>all.rows.length===14);assert.equal(await net(),668908868);
 });
 await check('loan-preview',async()=>{
  await act('page:loans');await act('form:loan');
  await p.fill('[name=name]','وام آزمایشی');await p.fill('[name=term]','۳');await p.fill('[name=amount]','۲۰۰۰۰۰');
  assert.match(await text('#plan'),/۶۰۰٬۰۰۰/);assert.match(await text('#plan'),/ماندهٔ اصل/);
 });
 await check('transaction-ledger',async()=>{
  const last=p.locator('.txRecent [data-do]').last();
  assert((await p.locator('#month248').boundingBox()).y<(await p.locator('.txRecent').boundingBox()).y);
  await last.evaluate(e=>e.scrollIntoView({block:'center'}));
  const pos=await last.boundingBox();assert(pos.y+pos.height<(await p.locator('#nav').boundingBox()).y);
  await act('page:transactions');assert.match(await text('#txTotals'),/۶۱٬۷۰۸٬۷۰۷٫۸/);
  await p.fill('#txQuery','١٬١٥٠٬٠٠٠');await p.getByText('۱ تراکنش',{exact:true}).waitFor();
  assert.match(await text('#txTotals'),/۹٬۲۰۰/);await act('detail:t');
  await p.getByText('بازگشت به تراکنش‌ها',{exact:true}).click();
  assert.equal(await p.inputValue('#txQuery'),'١٬١٥٠٬٠٠٠');
  await click('#txOptions summary');await p.selectOption('[name=txBank]','B');
  assert.match(await text('#txRows'),/۳٬۵۵۰٬۰۰۰/);await act('eye');assert(!await p.isVisible('#txCsv'));
  assert.equal(await net(),671408878);
 });
 await check('dark-report',async()=>{await act('report');await p.waitForSelector('.assetBridge');assert.match(await text('.assetBridge'),/۶۷٬۱۴۰/);},390,844,'normal','dark');
 await check('large-text',async()=>{
  await p.evaluate(()=>document.documentElement.style.fontSize='200%');
  assert(await p.locator('.figure bdi').first().evaluate(e=>e.getBoundingClientRect().right<=innerWidth&&e.getBoundingClientRect().left>=0));
 });
 for(const width of [320,390,1440])await check('layout-'+width,async()=>{for(const k of ['home','transactions','hub','loans','finance','exchange','property','budgets','reports','more']){await act('page:'+k);await snap(width+'-'+k);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}},width,width>500?1000:844);
 assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e.message.slice(0,200));process.exitCode=1});
