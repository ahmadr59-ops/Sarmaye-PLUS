'use strict';
// Offline, disposable ledger. Set ROLLOUT_OUT outside the repo to save evidence.
// Save the previous revision with BASELINE=1. Set COMPARE to its results.json on the new run.
// Run with the same WIDTH, DARK, LARGE and BROWSER on both revisions.
const {books,expected,summary}=require('./ux23-fixture.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),out=process.env.ROLLOUT_OUT;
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
  const baseline=process.env.BASELINE==='1';
  const compare=process.env.COMPARE&&JSON.parse(fs.readFileSync(process.env.COMPARE,'utf8'));
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const click=s=>p.locator(s).first().click(),act=a=>click('[data-do="'+a+'"]:visible');
  const width=Number(process.env.WIDTH||390);
  const dark=process.env.DARK==='1',large=process.env.LARGE==='1';
  if(out)fs.mkdirSync(out,{recursive:true});
  await p.setViewportSize({width,height:844});
  await p.goto(url);await p.waitForSelector('#bootNotice',{state:'detached'});
  await p.clock.setFixedTime(new Date(Date.UTC(2026,6,16,12)));
  const fixture=structuredClone(books),ledger=JSON.parse(fixture['studio.practice.2']);
  ledger.events[0].name='ملت · حساب جاری خانواده (VIP)';
  ledger.events[1].name='سامان';
  fixture['studio.practice.2']=JSON.stringify(ledger);
  await p.evaluate(async({books,pw,dark})=>{
   await vault.install(pw,books);localStorage.setItem(preference,'blank');launch();
   applyTheme(dark?'dark':'light');
  },{books:fixture,pw,dark});
  const state=()=>p.evaluate(()=>({journal:vault.current(key),state:all.state,summary:all.summary}));
  const original=await state();
  assert.deepEqual(summary(original),expected);
  // Match the on-disk JSON representation. Compare the live state again below.
  if(compare)assert.deepEqual(JSON.parse(JSON.stringify(original)),compare.original);
  const shot=async name=>{
   await p.evaluate(large=>{if(large)document.documentElement.classList.add('large244');return document.fonts.ready},large);
   await p.waitForTimeout(120);
   const result=await p.evaluate(()=>{
    const shadow=document.querySelector('#reportBody')?.shadowRoot;
    const root=shadow||document.querySelector('dialog[open]')||document.getElementById('view');
    const controls=[...root.querySelectorAll('button,a,summary,select,input,textarea')].map(el=>
     [el.tagName,el.dataset.do||el.id||(el.name??null),el.getAttribute('aria-label')||el.textContent.trim(),el.disabled||false,el.value||'',!!el.getClientRects().length]);
    const clips=[...root.querySelectorAll('b,bdi,strong,button,.value,.balance')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2&&getComputedStyle(el).overflowX!=='auto').map(el=>[el.className,el.innerText.slice(0,42)]);
    return {text:(shadow?shadow.querySelector('#app'):root).innerText.trim(),controls,clips,overflow:document.documentElement.scrollWidth-innerWidth};
   });
   assert.equal(result.overflow,0,name);
   if(!baseline)assert.deepEqual(result.clips,[],name);
   if(compare){
    const prior=compare.evidence[name];
    assert.deepEqual(result.controls,prior.controls,name+' controls');
    // Layout line breaks can change without changing the amount or label.
    const compact=t=>t.replace(/\s+/gu,'');
    assert.equal(compact(result.text),compact(prior.text),name+' displayed text');
   }
   evidence[name]=result;
   if(out)await p.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
  };
  await shot('home');
  await act('add');await shot('add');await act('close');
  const groups={finance:['account:A','form:transfer'],loans:['loanDetail:ln'],exchange:['fxReport'],property:['place:p'],budgets:['budget'],reports:['period244','allocation244','liquidity','report']};
  await act('page:hub');await shot('hub');
  await p.focus('#findArea');await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.do),'page:finance');
  assert(await p.evaluate(()=>getComputedStyle(document.activeElement).outlineStyle!=='none'));
  for(const [id,details] of Object.entries(groups)){
   await act('page:'+id);await shot(id);
   for(const action of details){
    await act(action);
    if(action==='report')await p.waitForSelector('#reportBody #exit');
    await shot(action.split(':')[0]);
    if(action==='report')await click('#reportBody #exit');
    else await act('close');
   }
   await act('page:hub');
  }
  await act('page:more');await shot('settings');
  const target=p.locator('.settings245 details:not([open])').filter({has:p.locator('[data-do="displayOptions"]')});
  if(await target.count())await target.locator('summary').first().click();
  await act('displayOptions');await shot('display');await act('close');
  await act('page:home');await act('notifications');await shot('notifications');await act('close');
  await act('form:income');await shot('income');await act('close');
  assert.deepEqual(await state(),original);
  if(compare)assert.deepEqual(Object.keys(evidence),Object.keys(compare.evidence));
  assert.deepEqual(errors,[]);
  if(out)fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({expected,original,evidence},null,2));
  console.log('PASS',engine,width,{dark,large},Object.keys(evidence).length,'views, ledger invariant');
 }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
